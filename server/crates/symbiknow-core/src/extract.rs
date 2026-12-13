use crate::types::PageOffset;
use quick_xml::events::Event;
use quick_xml::Reader;
use std::io::{Cursor, Read};
use std::path::Path;
use zip::ZipArchive;

#[derive(Debug, Clone)]
pub struct ExtractedText {
    pub text: String,
    pub status: &'static str,
    pub page_offsets: Vec<PageOffset>,
}

pub fn is_image(filename: &str, mime_type: &str) -> bool {
    let ext = Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext == "svg" || mime_type == "image/svg+xml" {
        return false;
    }
    mime_type.starts_with("image/")
        || matches!(
            ext.as_str(),
            "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp" | "tif" | "tiff"
        )
}

pub fn guess_mime(filename: &str, provided: Option<&str>) -> String {
    if let Some(m) = provided.filter(|s| !s.trim().is_empty()) {
        return m.split(';').next().unwrap_or(m).trim().to_string();
    }
    let ext = Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    match ext.as_str() {
        "md" | "markdown" => "text/markdown",
        "txt" | "log" | "env" => "text/plain",
        "json" => "application/json",
        "yaml" | "yml" => "application/yaml",
        "toml" => "application/toml",
        "csv" => "text/csv",
        "html" | "htm" => "text/html",
        "svg" => "image/svg+xml",
        "py" => "text/x-python",
        "rs" => "text/x-rust",
        "ts" | "tsx" => "text/typescript",
        "js" | "jsx" => "text/javascript",
        "sh" => "text/x-shellscript",
        "pdf" => "application/pdf",
        "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "bmp" => "image/bmp",
        "tif" | "tiff" => "image/tiff",
        _ => "application/octet-stream",
    }
    .to_string()
}

pub fn extract(
    filename: &str,
    mime_type: &str,
    bytes: &[u8],
    description: Option<&str>,
) -> ExtractedText {
    if is_image(filename, mime_type) {
        let desc = description.unwrap_or("").trim();
        if desc.is_empty() {
            return ExtractedText {
                text: String::new(),
                status: "needs_description",
                page_offsets: Vec::new(),
            };
        }
        return ExtractedText {
            text: format!("{desc}\n"),
            status: "indexed",
            page_offsets: Vec::new(),
        };
    }

    let ext = Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();

    if mime_type == "application/pdf" || ext == "pdf" {
        return extract_pdf(bytes);
    }
    if ext == "docx"
        || mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    {
        return extract_docx(bytes);
    }
    if ext == "xlsx"
        || mime_type == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    {
        return extract_xlsx(bytes);
    }

    // Text-like files or valid UTF-8 without NUL bytes
    let looks_text = mime_type.starts_with("text/")
        || matches!(
            mime_type,
            "application/json"
                | "application/yaml"
                | "application/toml"
                | "application/xml"
                | "application/xhtml+xml"
                | "image/svg+xml"
        )
        || matches!(
            ext.as_str(),
            "txt"
                | "md"
                | "markdown"
                | "csv"
                | "tsv"
                | "json"
                | "yaml"
                | "yml"
                | "toml"
                | "xml"
                | "html"
                | "htm"
                | "svg"
                | "py"
                | "rs"
                | "ts"
                | "tsx"
                | "js"
                | "jsx"
                | "sh"
                | "css"
                | "sql"
                | "go"
                | "java"
                | "c"
                | "h"
                | "cpp"
                | "hpp"
        );

    if looks_text || (!bytes.contains(&0) && std::str::from_utf8(bytes).is_ok()) {
        let text = String::from_utf8_lossy(bytes).into_owned();
        let status = if text.trim().is_empty() {
            "empty"
        } else {
            "indexed"
        };
        return ExtractedText {
            text,
            status,
            page_offsets: Vec::new(),
        };
    }

    ExtractedText {
        text: String::new(),
        status: "unsupported",
        page_offsets: Vec::new(),
    }
}

fn extract_pdf(bytes: &[u8]) -> ExtractedText {
    let Ok(doc) = lopdf::Document::load_mem(bytes) else {
        return ExtractedText {
            text: String::new(),
            status: "failed",
            page_offsets: Vec::new(),
        };
    };
    let pages = doc.get_pages();
    let mut page_nums: Vec<u32> = pages.keys().copied().collect();
    page_nums.sort_unstable();

    let mut out = String::new();
    let mut offsets = Vec::new();
    let mut current_line = 1usize;

    for page_num in page_nums {
        let page_text = doc.extract_text(&[page_num]).unwrap_or_default();
        let cleaned = page_text.replace("\r\n", "\n").replace('\r', "\n");
        let trimmed = cleaned.trim();
        if trimmed.is_empty() {
            continue;
        }
        let header = format!("[Page {page_num}]\n");
        out.push_str(&header);
        let start_line = current_line;
        current_line += 1;
        out.push_str(trimmed);
        out.push('\n');
        let added = trimmed.lines().count().max(1);
        current_line += added;
        offsets.push(PageOffset {
            page: page_num as usize,
            start_line,
            end_line: current_line - 1,
        });
    }

    if out.trim().is_empty() {
        ExtractedText {
            text: String::new(),
            status: "needs_ocr",
            page_offsets: Vec::new(),
        }
    } else {
        ExtractedText {
            text: out,
            status: "indexed",
            page_offsets: offsets,
        }
    }
}

fn extract_docx(bytes: &[u8]) -> ExtractedText {
    let Ok(mut archive) = ZipArchive::new(Cursor::new(bytes)) else {
        return ExtractedText {
            text: String::new(),
            status: "failed",
            page_offsets: Vec::new(),
        };
    };
    let Ok(mut xml_file) = archive.by_name("word/document.xml") else {
        return ExtractedText {
            text: String::new(),
            status: "failed",
            page_offsets: Vec::new(),
        };
    };
    let mut xml = String::new();
    if xml_file.read_to_string(&mut xml).is_err() {
        return ExtractedText {
            text: String::new(),
            status: "failed",
            page_offsets: Vec::new(),
        };
    }

    let mut reader = Reader::from_str(&xml);
    let mut out = String::new();
    let mut in_text = false;
    loop {
        match reader.read_event() {
            Ok(Event::Start(e)) => {
                if e.local_name().as_ref() == b"t" {
                    in_text = true;
                }
            }
            Ok(Event::Text(e)) if in_text => {
                if let Ok(t) = e.unescape() {
                    out.push_str(&t);
                }
            }
            Ok(Event::End(e)) => {
                let name = e.local_name();
                if name.as_ref() == b"t" {
                    in_text = false;
                } else if name.as_ref() == b"p" {
                    out.push('\n');
                } else if name.as_ref() == b"tc" {
                    out.push('\t');
                }
            }
            Ok(Event::Empty(e)) => {
                let name = e.local_name();
                if name.as_ref() == b"tab" {
                    out.push('\t');
                } else if name.as_ref() == b"br" {
                    out.push('\n');
                }
            }
            Ok(Event::Eof) | Err(_) => break,
            _ => {}
        }
    }

    let status = if out.trim().is_empty() {
        "empty"
    } else {
        "indexed"
    };
    ExtractedText {
        text: out,
        status,
        page_offsets: Vec::new(),
    }
}

fn extract_xlsx(bytes: &[u8]) -> ExtractedText {
    let Ok(mut archive) = ZipArchive::new(Cursor::new(bytes)) else {
        return ExtractedText {
            text: String::new(),
            status: "failed",
            page_offsets: Vec::new(),
        };
    };

    // 1. Read shared strings if present
    let mut shared_strings = Vec::new();
    if let Ok(mut ss) = archive.by_name("xl/sharedStrings.xml") {
        let mut xml = String::new();
        if ss.read_to_string(&mut xml).is_ok() {
            let mut reader = Reader::from_str(&xml);
            let mut in_si = false;
            let mut in_t = false;
            let mut cur = String::new();
            loop {
                match reader.read_event() {
                    Ok(Event::Start(e)) => match e.local_name().as_ref() {
                        b"si" => {
                            in_si = true;
                            cur.clear();
                        }
                        b"t" if in_si => in_t = true,
                        _ => {}
                    },
                    Ok(Event::Text(e)) if in_t => {
                        if let Ok(t) = e.unescape() {
                            cur.push_str(&t);
                        }
                    }
                    Ok(Event::End(e)) => match e.local_name().as_ref() {
                        b"t" => in_t = false,
                        b"si" => {
                            in_si = false;
                            shared_strings.push(cur.clone());
                        }
                        _ => {}
                    },
                    Ok(Event::Eof) | Err(_) => break,
                    _ => {}
                }
            }
        }
    }

    // 2. Collect sheet names
    let mut sheet_names: Vec<String> = (0..archive.len())
        .filter_map(|i| archive.by_index(i).ok().map(|f| f.name().to_string()))
        .filter(|n| n.starts_with("xl/worksheets/sheet") && n.ends_with(".xml"))
        .collect();
    sheet_names.sort();

    let mut out = String::new();
    for sheet in sheet_names {
        let Ok(mut file) = archive.by_name(&sheet) else {
            continue;
        };
        let mut xml = String::new();
        if file.read_to_string(&mut xml).is_err() {
            continue;
        }
        let mut reader = Reader::from_str(&xml);
        let mut cell_is_shared = false;
        let mut in_val = false;
        let mut row_cells: Vec<String> = Vec::new();
        let mut cur_val = String::new();
        loop {
            match reader.read_event() {
                Ok(Event::Start(e)) => match e.local_name().as_ref() {
                    b"row" => row_cells.clear(),
                    b"c" => {
                        cell_is_shared = e.attributes().flatten().any(|a| {
                            a.key.as_ref() == b"t" && a.value.as_ref() == b"s"
                        });
                    }
                    b"v" | b"t" => {
                        in_val = true;
                        cur_val.clear();
                    }
                    _ => {}
                },
                Ok(Event::Text(e)) if in_val => {
                    if let Ok(t) = e.unescape() {
                        cur_val.push_str(&t);
                    }
                }
                Ok(Event::End(e)) => match e.local_name().as_ref() {
                    b"v" | b"t" => {
                        in_val = false;
                        if cell_is_shared {
                            if let Ok(idx) = cur_val.trim().parse::<usize>() {
                                if let Some(s) = shared_strings.get(idx) {
                                    row_cells.push(s.clone());
                                }
                            }
                        } else if !cur_val.is_empty() {
                            row_cells.push(cur_val.clone());
                        }
                    }
                    b"row" => {
                        if !row_cells.is_empty() {
                            out.push_str(&row_cells.join("\t"));
                            out.push('\n');
                        }
                    }
                    _ => {}
                },
                Ok(Event::Eof) | Err(_) => break,
                _ => {}
            }
        }
    }

    let status = if out.trim().is_empty() {
        "empty"
    } else {
        "indexed"
    };
    ExtractedText {
        text: out,
        status,
        page_offsets: Vec::new(),
    }
}
