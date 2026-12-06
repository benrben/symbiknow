"""Convert committed bytes with Docling, chunk, embed and replace derived index rows."""

from __future__ import annotations

import hashlib
import json
import os
from io import BytesIO
import tempfile
from pathlib import Path

from symbiknow.embeddings.runtime import get_embedder
from symbiknow.search import lines
from symbiknow.search.index import INDEX_LOCK, mark_pending, put_chunks, set_document_status
from symbiknow.ingestion.source_text import LITERAL_MIMES, LITERAL_SUFFIXES, OFFICE_MIMES
from symbiknow.library.storage import clean_description


def supported(metadata):
    mime = metadata.get("mime_type", "").split(";", 1)[0]
    return mime in LITERAL_MIMES | set(OFFICE_MIMES) | {
        "image/svg+xml",
        "text/csv",
        "text/plain",
        "text/markdown",
        "text/x-markdown",
        "text/html",
        "application/xhtml+xml",
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
    } or (
        Path(metadata["filename"]).suffix.lower()
        in {
            ".txt",
            ".py",
            ".sh",
            ".svg",
            ".docx",
            ".xlsx",
            ".csv",
            ".md",
            ".markdown",
            ".html",
            ".htm",
            ".pdf",
            ".png",
            ".jpg",
            ".jpeg",
            ".webp",
            ".gif",
            ".bmp",
            ".tif",
            ".tiff",
        }
    )


def _converter():
    from docling.datamodel.accelerator_options import AcceleratorOptions
    from docling.datamodel.base_models import InputFormat
    from docling.datamodel.pipeline_options import PdfPipelineOptions
    from docling.datamodel.backend_options import MsExcelBackendOptions, MsWordBackendOptions
    from docling.document_converter import (
        DocumentConverter, ExcelFormatOption, ImageFormatOption, PdfFormatOption, WordFormatOption,
    )
    from symbiknow.ingestion.office import TextExcelBackend, TextWordBackend

    from docling.datamodel.object_detection_engine_options import OnnxRuntimeObjectDetectionEngineOptions
    from docling.datamodel.pipeline_options import LayoutObjectDetectionOptions, OcrMode

    options = PdfPipelineOptions()
    options.generate_page_images = False
    options.images_scale = 1.0
    # Text-layer PDF regions are not sent to OCR. Scans still are. Layout is the same Heron
    # model, on ONNX Runtime, so upload does not keep a second PyTorch copy of it.
    options.ocr_options.mode = OcrMode.PDF_AWARE_LAYOUT_REGIONS
    options.layout_options = LayoutObjectDetectionOptions.from_preset(
        "layout_heron_default",
        engine_options=OnnxRuntimeObjectDetectionEngineOptions(),
    )
    options.ocr_batch_size = options.layout_batch_size = options.table_batch_size = 1
    options.queue_max_size = 4
    # On MPS each conversion claims a 1 GiB allocator heap; CPU costs about a second per file.
    options.accelerator_options = AcceleratorOptions(device=os.getenv("SYMBIKNOW_CONVERSION_DEVICE", "cpu"))
    options.document_timeout = float(os.getenv("SYMBIKNOW_CONVERSION_TIMEOUT", "300"))
    return DocumentConverter(
        allowed_formats=[InputFormat.MD, InputFormat.HTML, InputFormat.PDF, InputFormat.IMAGE,
                         InputFormat.DOCX, InputFormat.XLSX, InputFormat.CSV],
        format_options={
            InputFormat.PDF: PdfFormatOption(pipeline_options=options),
            InputFormat.IMAGE: ImageFormatOption(pipeline_options=options),
            InputFormat.DOCX: WordFormatOption(
                backend=TextWordBackend, backend_options=MsWordBackendOptions(render_chart_images=False),
            ),
            InputFormat.XLSX: ExcelFormatOption(
                backend=TextExcelBackend, backend_options=MsExcelBackendOptions(render_chart_images=False),
            ),
        },
    )


IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"}


def is_image(metadata):
    """Raster images: stored and downloadable, searchable only through the description saved with them."""
    mime = (metadata.get("mime_type") or "").split(";", 1)[0]
    suffix = Path(metadata.get("filename") or "").suffix.lower()
    if suffix == ".svg" or mime == "image/svg+xml":
        return False  # SVG is text and is read as text
    return mime.startswith("image/") or suffix in IMAGE_SUFFIXES


def extract_units(metadata, content, embedder, *, isolated=False, artifact_store=None, source_digest=None):
    """(text units, warnings). Text uses the embedder's own tokenizer. An image's only text is its description."""
    from docling.datamodel.base_models import ConversionStatus, DocumentStream
    from docling_core.transforms.chunker.hybrid_chunker import HybridChunker
    from docling_core.transforms.chunker.tokenizer.huggingface import HuggingFaceTokenizer
    from docling_core.types.doc import DocItemLabel, DoclingDocument

    filename = metadata["filename"]
    suffix = Path(filename).suffix.lower()
    mime = metadata.get("mime_type", "").split(";", 1)[0]
    svg = suffix == ".svg" or mime == "image/svg+xml"
    if is_image(metadata):
        description = clean_description(metadata.get("description"))
        units = [{"text": description, "basis": "description", "provenance": {"pages": [], "headings": []}}]
        return (units if description else []), []
    heavy = mime == "application/pdf" or suffix == ".pdf"

    def convert_document():
        from symbiknow.ingestion.source_text import literal_text, svg_text, validate_office

        warnings = []
        office = suffix in {".docx", ".xlsx"} or mime in OFFICE_MIMES
        if office:
            validate_office(content)
        if svg or (not office and (mime in LITERAL_MIMES or suffix in LITERAL_SUFFIXES)):
            text = svg_text(content) if svg else literal_text(content)
            doc = DoclingDocument(name=filename)
            # Source files are literal UTF-8; their code is never evaluated.
            doc.add_text(label=DocItemLabel.PARAGRAPH, text=text)
            return doc, warnings
        if isolated:
            from symbiknow.ingestion.conversion.manager import get_conversion_manager
            from symbiknow.senses.runtime import unload, uses_child_worker

            if heavy:
                boundary = getattr(embedder, "conversion_boundary", None)
                if boundary is not None:
                    boundary()
            # Process-worker mode: drop the sense child before Docling's child starts (both are ~1.5 GB).
            if uses_child_worker():
                unload()
            with tempfile.TemporaryDirectory(prefix="symbiknow-convert-") as directory:
                root = Path(directory)
                # User filenames can never alias worker outputs or overwrite a lease.
                source = root / ("input" + (OFFICE_MIMES.get(mime, suffix) if office else suffix))
                if isinstance(content, Path):
                    source.symlink_to(content.resolve())
                else:
                    source.write_bytes(content)
                result = get_conversion_manager().convert(source, root, filename, heavy=heavy)
                doc = DoclingDocument.load_from_json(root / "document.json")
                if result["partial"]:
                    warnings.append("Docling reported partial conversion")
                if uses_child_worker():
                    get_conversion_manager().drop()
        else:
            conversion = _converter().convert(
                content if isinstance(content, Path)
                else DocumentStream(name=Path(filename).name, stream=BytesIO(content)),
                max_num_pages=int(os.getenv("SYMBIKNOW_MAX_PAGES", "1000")),
            )
            if conversion.status not in {ConversionStatus.SUCCESS, ConversionStatus.PARTIAL_SUCCESS}:
                raise ValueError(f"Docling conversion status: {conversion.status}")
            if conversion.status == ConversionStatus.PARTIAL_SUCCESS:
                warnings.append("Docling reported partial conversion")
            doc = conversion.document
        return doc, warnings

    if artifact_store is not None:
        from symbiknow.library.storage import _digest_path

        digest = source_digest or (_digest_path(content) if isinstance(content, Path) else hashlib.sha256(content).hexdigest())
        doc, warnings = artifact_store.document(metadata, digest, convert_document)
    else:
        doc, warnings = convert_document()
    tokenizer = getattr(embedder, "chunk_tokenizer", None)
    if tokenizer is None:
        tokenizer = HuggingFaceTokenizer(tokenizer=embedder.tokenizer, max_tokens=512)
    chunking = {}
    structured_table = suffix in {".docx", ".xlsx", ".csv"} or mime in set(OFFICE_MIMES) | {"text/csv"}
    if mime == "application/pdf" or suffix == ".pdf" or structured_table:
        from docling_core.transforms.chunker.hierarchical_chunker import (
            ChunkingDocSerializer,
            ChunkingSerializerProvider,
        )
        from docling_core.types.doc import ContentLayer

        class EvidenceSerializerProvider(ChunkingSerializerProvider):
            def get_serializer(self, doc):
                serializer = ChunkingDocSerializer(doc=doc)
                # Diagram text can live inside pictures, and its project name can
                # be a page header. Keep Docling's extracted text and provenance.
                serializer.params = serializer.params.model_copy(
                    update={"traverse_pictures": True, "layers": set(ContentLayer)}
                )
                if structured_table:
                    from docling_core.transforms.serializer.markdown import MarkdownTableSerializer

                    # Preserve corner header cells too: the default triplet
                    # serializer omits them when the first column is a row header.
                    serializer.table_serializer = MarkdownTableSerializer()
                return serializer

        chunking = {
            "serializer_provider": EvidenceSerializerProvider(),
            "always_emit_headings": True,
        }
    chunker = HybridChunker(tokenizer=tokenizer, **chunking)
    text_units = []
    for chunk in chunker.chunk(dl_doc=doc):
        text = chunker.contextualize(chunk=chunk)
        if not text.strip():
            continue
        provenance = []
        for item in chunk.meta.doc_items:
            for prov in item.prov:
                provenance.append(prov.model_dump(mode="json"))
        text_units.append(
            {
                "text": text,
                "basis": "text",
                "provenance": {"pages": provenance, "headings": chunk.meta.headings or []},
            }
        )
    return text_units, warnings


class ChunkSpool:
    """Small Arrow batches in an unpublished temporary stream; no document-sized float lists."""

    def __init__(self):
        self.file = tempfile.TemporaryFile()
        self.writer = None
        self.pending = []
        self.count = 0

    def __len__(self):
        return self.count

    def append(self, row):
        self.pending.append(row)
        self.count += 1
        if len(self.pending) >= 4:
            self.flush()

    def flush(self):
        if not self.pending:
            return
        import pyarrow as pa
        from symbiknow.search.index import chunk_schema

        schema = chunk_schema(len(self.pending[0]["vector"]))
        schema = pa.schema(
            [schema.field(k) for k in ("chunk_id", "text", "basis", "provenance_json", "vector", "line_vectors")]
        )
        table = pa.Table.from_pylist(self.pending, schema=schema)
        if self.writer is None:
            self.writer = pa.ipc.new_stream(self.file, schema)
        self.writer.write_table(table)
        self.pending.clear()

    def reader(self):
        import pyarrow as pa

        self.flush()
        self.writer.close()
        self.file.seek(0)
        return pa.ipc.open_stream(self.file)

    def close(self):
        if self.writer:
            self.writer.close()
        self.file.close()


LINE_GROUP = 32  # passages whose lines go to Eyes together (a multiple of the 4-passage batch)


def index_document(data_dir, metadata, content: bytes | Path, embedder=None, *, on_invalidate=None):
    """Only derived data is changed here. The caller must first commit originals via storage.save."""
    from symbiknow.library.storage import current_version

    with INDEX_LOCK:
        if current_version(data_dir, metadata["document_id"]) != str(metadata["version"]):
            return {**metadata, "status": "superseded", "indexed_version": ""}
        mark_pending(data_dir, metadata, on_invalidate=on_invalidate)
        if not supported(metadata):
            return set_document_status(
                data_dir,
                metadata,
                status="unsupported",
                index_error="Original stored; format is not supported for indexing",
            )
        if is_image(metadata) and not clean_description(metadata.get("description")):
            return set_document_status(
                data_dir,
                metadata,
                status="needs_description",
                index_error="Image stored; add a description of what it shows and what it is for to make it searchable",
            )
    rows = None
    try:
        from symbiknow.library.storage import _digest_path

        digest = (
            _digest_path(content)
            if isinstance(content, Path)
            else hashlib.sha256(content).hexdigest()
        )
        if metadata.get("sha256") and digest != metadata["sha256"]:
            raise ValueError("Indexing bytes do not match committed original SHA-256")
        isolated = embedder is None
        embedder = embedder or get_embedder()
        if isolated:
            from symbiknow.embeddings.runtime import validate_index

            validate_index(data_dir)
        from symbiknow.ingestion.artifacts import ExtractionArtifacts

        text_units, warnings = extract_units(
            metadata, content, embedder, isolated=isolated,
            artifact_store=ExtractionArtifacts(data_dir), source_digest=digest,
        )
        rows = ChunkSpool()
        # Small batches bound model input and memory; vector rows stay derived and replaceable.
        line_vectors = []
        for start in range(0, len(text_units), 4):
            units = text_units[start : start + 4]
            vectors = embedder.embed_documents([u["text"] for u in units], metadata["filename"])
            if start % LINE_GROUP == 0:
                # Lines are short: one Eyes call for the lines of 32 passages (about 300 lines) runs about 3x faster
                # than one per 4 passages (measured 2026-12-06: 157 against 470 lines a second).
                line_vectors = lines.embed(
                    embedder, [u["text"] for u in text_units[start : start + LINE_GROUP]], metadata["filename"]
                )
            offset = start % LINE_GROUP
            for unit, vector, unit_lines in zip(
                units, vectors, line_vectors[offset : offset + len(units)], strict=True
            ):
                rows.append(
                    {
                        "chunk_id": f"{metadata['document_id']}:{metadata['version']}:t{len(rows)}",
                        "text": unit["text"],
                        "basis": unit["basis"],
                        "provenance_json": json.dumps(unit["provenance"]),
                        "vector": vector,
                        "line_vectors": unit_lines,
                    }
                )
        with INDEX_LOCK:
            if current_version(data_dir, metadata["document_id"]) != str(metadata["version"]):
                return {**metadata, "status": "superseded", "indexed_version": ""}
            if not rows:
                return set_document_status(
                    data_dir,
                    metadata,
                    status="empty",
                    index_error="No text extracted",
                )
            put_chunks(data_dir, metadata, rows.reader(), embedder.model_id, on_invalidate=on_invalidate)
            from symbiknow.core.retry import clear

            clear(data_dir, metadata["document_id"])
            result = set_document_status(
                data_dir,
                metadata,
                status="indexed",
                indexed_version=str(metadata["version"]),
                chunk_count=len(rows),
                searchable_text=bool(text_units),
                searchable_visual=False,
                index_error="; ".join(warnings),
            )
        # Derived and outside INDEX_LOCK: what changed since the previous version (never fails indexing).
        from symbiknow.senses.changes import record_version

        record_version(data_dir, metadata, [unit["text"] for unit in text_units])
        return result
    except Exception as exc:  # noqa: BLE001 - failed indexing must preserve a durable retryable state
        with INDEX_LOCK:
            if current_version(data_dir, metadata["document_id"]) != str(metadata["version"]):
                return {**metadata, "status": "superseded", "indexed_version": ""}
            from symbiknow.core.retry import failed
            from symbiknow.embeddings.runtime import EmbeddingUnavailable

            failed(
                data_dir,
                metadata,
                exc,
                permanent=isinstance(exc, (ValueError, UnicodeError, EmbeddingUnavailable)),
            )
            return set_document_status(
                data_dir, metadata, status="failed", index_error=f"{type(exc).__name__}: {exc}"
            )

    finally:
        if rows is not None:
            rows.close()
        if embedder is not None and hasattr(embedder, "job_boundary"):
            embedder.job_boundary()
