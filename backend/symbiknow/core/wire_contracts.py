"""Canonical HTTP/MCP response shapes and generated browser contracts.

Optional keys describe bounded projections; extra provider/domain fields may be
present. These schemas document transport results without making derived records
an authority for original versions. Run scripts/contracts/generate.py after edits.
"""
from typing import Any, Literal, NotRequired, TypedDict, get_type_hints

from symbiknow.core.contracts import DocumentReference

IdentityFields = TypedDict("IdentityFields", get_type_hints(DocumentReference))


class BoundingBox(TypedDict):
    """Docling's box around one item of a PDF passage, in PDF points (the page size comes with each rendered page).
    coord_origin BOTTOMLEFT: t and b are measured up from the page bottom; TOPLEFT: down from the top."""
    l: float  # noqa: E741 - Docling's own key name, kept as stored
    t: float
    r: float
    b: float
    coord_origin: NotRequired[str]


class PageLocation(TypedDict, total=False):
    page_no: int
    bbox: BoundingBox


class Provenance(TypedDict, total=False):
    page: int
    pages: list[PageLocation]
    headings: list[str]


class WrittenBy(TypedDict):
    """Brain mode: who saved a version or note (the API key, and the X-Brain-Actor it reported)."""
    key: str | None
    actor: str | None
    factory: str | None
    job: str | None
    agent: str | None
    person: bool


class Evidence(TypedDict):
    evidence_id: str
    text: str
    basis: str
    provenance: Provenance


class NewerAnswer(TypedDict):
    """Another file that also answers and speaks for a later date than the answer's file."""
    document_id: str
    version: str
    filename: str
    evidence_id: str
    score: float
    date: str


class AnswerPart(TypedDict):
    """One question inside a split Ask and its best passage."""
    question: str
    status: Literal["answered", "not_found", "unavailable"]
    document_id: NotRequired[str]
    version: NotRequired[str]
    evidence_id: NotRequired[str]
    score: NotRequired[float]


class SearchAnswer(TypedDict):
    """Local answer to an evaluated search (Ask). Pointer scored every retrieved passage against the question.

    answered: the best passage overall reached the cut-off; document_id, version, evidence_id and score name it;
    line is its best single line when Pointer read lines (a list or table passage often answers in one line).
    not_found: no passage reached the cut-off (score is the best one seen); nothing is confirmed, read the matches.
    newer: other answering files that speak for a later date; the answer may be an old value they replaced.
    parts: when the question held several ("..., and what ...?"), each part's own best passage and status.
    unavailable: Pointer is off or its weights are missing, so nothing was scored (reason says why).
    not_requested / pending: a plain search / an Ask job still running."""
    status: Literal["answered", "not_found", "unavailable", "not_requested", "pending"]
    document_id: NotRequired[str]
    version: NotRequired[str]
    evidence_id: NotRequired[str]
    score: NotRequired[float]
    reason: NotRequired[str]
    line: NotRequired[str]
    newer: NotRequired[list[NewerAnswer]]
    parts: NotRequired[list[AnswerPart]]


class StoredLink(TypedDict):
    document_id: str
    version: str
    source_version: str
    relation: str
    source_chunk_id: str
    target_chunk_id: str
    reviewed_by: NotRequired[str]
    reviewed_at: NotRequired[str]
    decision_id: NotRequired[str]
    correction_id: NotRequired[str]
    confidence: NotRequired[float]
    reason: NotRequired[str]
    proof: NotRequired[dict[str, Any]]
    additional_evidence: NotRequired[list[dict[str, Any]]]


class Link(StoredLink):
    source_document_id: str
    source_filename: str
    target_filename: str


class ScoredPassage(TypedDict):
    evidence_id: str
    score: float
    line: NotRequired[str]  # the passage's best single line, when Pointer read its lines


class AnswerCheck(TypedDict):
    """One match's best passage for the question: answers (score reached the cut-off) or related (it did not)."""
    status: Literal["answers", "related"]
    score: float
    evidence_id: str
    # Every passage of this match that reached the cut-off, best first (a file can answer in several places).
    answering: NotRequired[list[ScoredPassage]]


class LineNote(TypedDict):
    """A note pinned to one exact line (the brain's memory); files are never changed by notes."""
    id: str
    document_id: str
    version: str
    line: str
    line_number: int
    kind: Literal["may_be_outdated", "agent"]
    status: Literal["open", "applied", "rejected", "orphan"]
    author: str
    message: str
    supporters: int
    details: list[str]
    proof: dict[str, Any]
    similarity: NotRequired[float | None]
    resolved_by: NotRequired[str]
    resolved_version: NotRequired[str]
    reason: NotRequired[str]
    filename: NotRequired[str]
    mime_type: NotRequired[str]
    written_by: NotRequired[WrittenBy]  # brain mode only: who left the note
    resolved_written_by: NotRequired[WrittenBy]  # brain mode only: who checked it


class NotesPage(TypedDict):
    notes: list[LineNote]
    count: int


class FactChangeCounts(TypedDict):
    changed: int
    same_fact: int
    added: int
    removed: int
    unjudged: int


class FactChange(TypedDict):
    kind: Literal["changed", "same_fact", "added", "removed", "unjudged"]
    old: NotRequired[str]
    new: NotRequired[str]
    score: NotRequired[float]


class FactChanges(TypedDict):
    """What changed since the previous indexed version, judged line by line by the local change sense."""
    document_id: str
    version: str | None
    previous: NotRequired[str]
    filename: NotRequired[str]
    counts: NotRequired[FactChangeCounts]
    items: list[FactChange]
    status: NotRequired[Literal["not_recorded"]]


class Dated(TypedDict):
    """The date a document speaks for (search/dates.py): its Updated line, title, filename, or upload date."""
    date: str
    source: Literal["updated", "title", "filename", "saved"]


class Doc(IdentityFields):
    evidence_revision: NotRequired[str]
    filename: str
    mime_type: str
    folder: NotRequired[str]
    groups: NotRequired[list[str]]
    status: NotRequired[str]
    organization_status: NotRequired[str]
    size: NotRequired[int]
    created_at: NotRequired[str]
    dated: NotRequired[Dated]
    index_error: NotRequired[str]
    evidence: NotRequired[list[Evidence]]
    excerpt: NotRequired[str]
    links: NotRequired[list[StoredLink]]
    answer_check: NotRequired[AnswerCheck]
    fact_changes: NotRequired[FactChangeCounts]
    description: NotRequired[str]  # images only: what it shows and what it is for (its only searchable text)
    written_by: NotRequired[WrittenBy]  # brain mode only


RenamedPaths = TypedDict("RenamedPaths", {"from": str, "to": str})


class OrganizationChange(TypedDict):
    all_documents: NotRequired[bool]
    kind: str
    paths: NotRequired[RenamedPaths | None]
    document_ids: list[str]


class Library(TypedDict):
    next_cursor: NotRequired[str | None]
    taxonomy_has_more: NotRequired[bool]
    taxonomy_next_after: NotRequired[str | None]
    manual_revision: NotRequired[str]
    library_id: NotRequired[str]
    library_total: NotRequired[int]
    unfiled_review_count: NotRequired[int]
    processing_states: NotRequired[dict[str, int]]
    organization_change: NotRequired[OrganizationChange | None]
    organization_revision: NotRequired[str]
    index_revision: NotRequired[str]
    documents: list[Doc]
    total: int
    has_more: bool
    folders: dict[str, int]
    scoped_folders: NotRequired[dict[str, int]]
    groups: list[str]
    processing: bool
    max_file_bytes: int
    max_chunk_bytes: int
    offset: NotRequired[int]
    revision: NotRequired[list[str]]


class HistoryWindow(TypedDict):
    total: int
    head: str
    offset: int
    has_more: bool


class VersionsPage(HistoryWindow):
    versions: list[Doc]


class Detail(TypedDict):
    indexing_error: NotRequired[str]
    organization_review: NotRequired[dict[str, Any] | None]
    document: Doc
    current_version: str
    organization: Doc | None
    evidence: list[Evidence]
    connections: list[Link]
    versions: list[Doc]
    versions_page: NotRequired[HistoryWindow | None]


class CardPreview(TypedDict):
    evidence: list[Evidence]
    table: NotRequired[list[list[str]]]


class IndexingProgress(TypedDict):
    processing: bool
    queued_uploads: int
    retry_documents: int


class SearchResponse(TypedDict):
    matches: list[Doc]
    status: NotRequired[str]
    answer: NotRequired[SearchAnswer]
    continue_search: NotRequired[str | None]
    indexing: NotRequired[IndexingProgress]


class LinkEvidence(TypedDict):
    source: list[Evidence]
    target: list[Evidence]
    link: NotRequired[Link]


class AgentProvider(TypedDict):
    id: str
    name: str
    installed: bool
    available: bool
    version: str
    reason: str
    untested: bool


class AgentModel(TypedDict):
    id: str
    name: str
    description: str
    default: bool
    efforts: list[str]
    default_effort: str


class AgentSession(TypedDict):
    session_id: str
    token: str
    provider: str
    model: str
    model_name: str
    effort: str


class AgentEvent(TypedDict):
    type: str
    session_id: str
    run_id: str
    seq: int
    timestamp: NotRequired[int]
    automatic: NotRequired[bool]
    model: NotRequired[str]
    id: NotRequired[str]
    name: NotRequired[str]
    kind: NotRequired[str]
    text: NotRequired[str]
    message: NotRequired[str]
    status: NotRequired[str]
    args: NotRequired[dict[str, Any]]
    preview: NotRequired[dict[str, Any]]
    result: NotRequired[Any]
    ok: NotRequired[bool]
    expires_at: NotRequired[int]


class JobResponse(TypedDict):
    job_id: str
    status: Literal["queued", "running", "completed", "failed"]
    result: NotRequired[dict[str, Any] | None]
    error: NotRequired[str | None]
    next_cursor: NotRequired[str | None]


class InventoryProject(TypedDict):
    id: str
    name: str


class InventoryDocument(TypedDict):
    document_id: str
    version: str
    filename: str
    mime_type: str
    size: int
    sha256: str
    created_at: str
    source_filename: str
    stored: bool
    storage_status: str
    indexing_status: str
    searchable: bool
    searchable_text: bool
    searchable_visual: bool
    indexing_error: str
    project: InventoryProject | None
    folder: str
    topics: list[str]
    groups: list[str]
    organization_status: str
    evidence_revision: str
    folder_origin: str


class InventoryPage(TypedDict):
    documents: list[InventoryDocument]
    count: int
    total_originals: NotRequired[int]  # absent for a brain-mode key: it never learns the library-wide count
    total: NotRequired[int]
    revision: str
    has_more: bool
    next_cursor: str | None
    filters: dict[str, str | None]
    scope: str


class TaxonomyFacet(TypedDict):
    dimension: Literal["projects", "folders", "topics", "statuses"]
    id: str
    name: str
    count: int
    definition: str | None


class TaxonomyPage(TypedDict):
    items: list[TaxonomyFacet]
    revision: str
    has_more: bool
    next_cursor: str | None
    semantics: dict[str, str]


class OrganizationHistoryEntry(TypedDict):
    id: str
    kind: str
    action: str
    actor: str | None
    timestamp: str | None
    reason: str | None
    version: str | None
    document_id: str
    evidence_revision: NotRequired[str | None]
    value: NotRequired[Any]
    effective_owner: NotRequired[InventoryProject | None]
    automatic_owner_suggestion: NotRequired[InventoryProject | None]
    target_document_id: NotRequired[str]
    target_version: NotRequired[str]
    written_by: NotRequired[WrittenBy]  # brain mode only


class OrganizationHistoryPage(TypedDict):
    document_id: str
    current: dict[str, Any]
    entries: list[OrganizationHistoryEntry]
    revision: str
    has_more: bool
    next_cursor: str | None
    limitations: list[str]


class RecoverableJob(TypedDict):
    job_id: str
    status: str
    created_at: str
    kind: str
    error: str | None


class RecoverableJobPage(TypedDict):
    jobs: list[RecoverableJob]
    revision: str
    has_more: bool
    next_cursor: str | None
    scope: str
