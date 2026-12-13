use crate::types::DocumentRecord;
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::fs;
use std::path::Path;

pub const BRAIN_FOLDERS: &[&str] = &["product", "decisions", "experience"];
const EXPERIENCE_MAX_LINES: usize = 15;
const CONSOLIDATE_AT: usize = 30;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrainFinding {
    pub document_id: String,
    pub path: String,
    pub line: usize,
    pub severity: String, // "error" | "warning"
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrainCheckReport {
    pub ok: bool,
    pub errors: usize,
    pub warnings: usize,
    pub checked_documents: usize,
    pub findings: Vec<BrainFinding>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuleMatch {
    pub document_id: String,
    pub version: String,
    pub filename: String,
    pub folder: String,
    pub section: String,
    pub applies_to: Vec<String>,
}

/// Strip fenced code blocks and HTML comments while preserving physical line numbers.
fn visible_text(text: &str) -> String {
    let mut out = Vec::new();
    let mut fence: Option<(char, usize)> = None;
    for line in text.lines() {
        let trimmed = line.trim_start();
        let lead_spaces = line.len() - trimmed.len();
        if lead_spaces <= 3 {
            let mut chars = trimmed.chars();
            if let Some(ch @ ('`' | '~')) = chars.next() {
                let count = 1 + chars.clone().take_while(|&c| c == ch).count();
                if count >= 3 {
                    let rest = &trimmed[count..];
                    if let Some((fch, fcount)) = fence {
                        if ch == fch && count >= fcount && rest.trim().is_empty() {
                            fence = None;
                        }
                    } else {
                        fence = Some((ch, count));
                    }
                    out.push(String::new());
                    continue;
                }
            }
        }
        if fence.is_some() {
            out.push(String::new());
        } else {
            out.push(line.to_string());
        }
    }

    let joined = out.join("\n");
    strip_html_comments(&joined)
}

fn strip_html_comments(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some(start) = rest.find("<!--") {
        out.push_str(&rest[..start]);
        let after = &rest[start + 4..];
        if let Some(end) = after.find("-->") {
            let newlines = after[..end].matches('\n').count();
            for _ in 0..newlines {
                out.push('\n');
            }
            rest = &after[end + 3..];
        } else {
            break;
        }
    }
    out.push_str(rest);
    out
}

fn header_block(vis: &str) -> &str {
    for (idx, line) in vis.split('\n').enumerate() {
        if idx > 0 && line.starts_with("##") && line.trim_start_matches('#').starts_with(' ') {
            let byte_offset: usize = vis
                .split('\n')
                .take(idx)
                .map(|l| l.len() + 1)
                .sum();
            return &vis[..byte_offset.min(vis.len())];
        }
    }
    vis
}

fn find_header_values(text: &str, prefix: &str) -> Vec<(usize, String)> {
    let mut out = Vec::new();
    for (i, line) in text.lines().enumerate() {
        if let Some(rest) = line.strip_prefix(prefix) {
            out.push((i + 1, rest.trim().to_string()));
        }
    }
    out
}

fn parse_status(vis: &str) -> Option<String> {
    let found = find_header_values(vis, "Status:");
    if found.len() != 1 {
        return None;
    }
    let val = found[0]
        .1
        .split_whitespace()
        .next()
        .unwrap_or("")
        .trim_end_matches('.');
    if matches!(val, "Active" | "Superseded" | "Deprecated") {
        Some(val.to_string())
    } else {
        None
    }
}

fn parse_superseded_by(vis: &str) -> Option<String> {
    let found = find_header_values(vis, "Superseded by:");
    let raw = found.first()?.1.as_str();
    // Accept either `file.md` or `[Title](file.md)`
    if let Some(start) = raw.find("](") {
        let after = &raw[start + 2..];
        if let Some(end) = after.find(')') {
            return Some(after[..end].trim().to_string());
        }
    }
    raw.split_whitespace().next().map(|s| s.trim_end_matches('.').to_string())
}

fn parse_index_links(vis: &str) -> Vec<String> {
    let mut links = Vec::new();
    let mut rest = vis;
    while let Some(pos) = rest.find("](") {
        let after = &rest[pos + 2..];
        if let Some(end) = after.find(')') {
            let target = after[..end].split('#').next().unwrap_or("").trim();
            if !target.is_empty() && !target.contains("://") {
                links.push(target.to_string());
            }
            rest = &after[end + 1..];
        } else {
            break;
        }
    }
    links
}

fn section_kind<'a>(doc_folder: &'a str, root_folder: Option<&str>) -> Option<&'static str> {
    let rel = match root_folder.filter(|r| !r.is_empty()) {
        Some(root) => doc_folder
            .strip_prefix(root)
            .and_then(|s| s.strip_prefix(" / "))?,
        None => doc_folder,
    };
    let last = rel.rsplit(" / ").next().unwrap_or(rel);
    BRAIN_FOLDERS.iter().copied().find(|&f| f == last)
}

pub fn check_brain(
    text_dir: &Path,
    docs: &[DocumentRecord],
    root_folder: Option<&str>,
    today: NaiveDate,
) -> BrainCheckReport {
    let mut findings: Vec<BrainFinding> = Vec::new();
    let mut by_folder: BTreeMap<String, Vec<(&DocumentRecord, String, String)>> = BTreeMap::new();
    let mut checked_documents = 0usize;

    for doc in docs {
        if !doc.filename.ends_with(".md") {
            continue;
        }
        let Some(kind) = section_kind(&doc.folder, root_folder) else {
            continue;
        };
        let path = text_dir.join(format!("{}.txt", doc.document_id));
        let raw = fs::read_to_string(&path).unwrap_or_default();
        let vis = visible_text(&raw);
        checked_documents += 1;
        by_folder
            .entry(format!("{}::{}", doc.folder, kind))
            .or_default()
            .push((doc, raw, vis));
    }

    let mut total_experience = 0usize;

    for (key, entries) in &by_folder {
        let (folder, kind) = key.split_once("::").unwrap_or((key, ""));
        let mut index_doc: Option<(&DocumentRecord, &str)> = None;
        let mut records: HashMap<&str, (&DocumentRecord, &str, &str)> = HashMap::new();

        for (doc, raw, vis) in entries {
            if doc.filename == "INDEX.md" {
                index_doc = Some((doc, vis.as_str()));
            } else {
                records.insert(doc.filename.as_str(), (*doc, raw.as_str(), vis.as_str()));
            }
        }

        // 1. Check INDEX.md completeness
        if let Some((idx_doc, idx_vis)) = index_doc {
            let linked: BTreeSet<String> = parse_index_links(idx_vis).into_iter().collect();
            for fname in records.keys() {
                if !linked.contains(*fname) {
                    findings.push(BrainFinding {
                        document_id: idx_doc.document_id.clone(),
                        path: format!("{folder}/INDEX.md"),
                        line: 1,
                        severity: "error".into(),
                        message: format!("'{fname}' is missing from INDEX.md"),
                    });
                }
            }
            for target in &linked {
                if !records.contains_key(target.as_str()) {
                    findings.push(BrainFinding {
                        document_id: idx_doc.document_id.clone(),
                        path: format!("{folder}/INDEX.md"),
                        line: 1,
                        severity: "error".into(),
                        message: format!("INDEX.md links to missing file '{target}'"),
                    });
                }
            }
        } else if !records.is_empty() {
            findings.push(BrainFinding {
                document_id: String::new(),
                path: format!("{folder}/INDEX.md"),
                line: 1,
                severity: "error".into(),
                message: "Missing INDEX.md in brain folder".into(),
            });
        }

        // 2. Per-record checks
        for (fname, (doc, raw, vis)) in &records {
            let display_path = format!("{folder}/{fname}");
            let header = header_block(vis);

            // Duplicate Applies to:
            let applies = find_header_values(header, "Applies to:");
            if applies.len() > 1 {
                findings.push(BrainFinding {
                    document_id: doc.document_id.clone(),
                    path: display_path.clone(),
                    line: applies[1].0,
                    severity: "error".into(),
                    message: "Duplicate 'Applies to:' header; combine into one comma-separated line".into(),
                });
            }

            // Status line
            let status = parse_status(vis);
            match status.as_deref() {
                None => {
                    findings.push(BrainFinding {
                        document_id: doc.document_id.clone(),
                        path: display_path.clone(),
                        line: 1,
                        severity: "error".into(),
                        message: "Missing or invalid 'Status: Active | Superseded | Deprecated' line".into(),
                    });
                }
                Some("Superseded") => {
                    match parse_superseded_by(vis) {
                        None => findings.push(BrainFinding {
                            document_id: doc.document_id.clone(),
                            path: display_path.clone(),
                            line: 1,
                            severity: "error".into(),
                            message: "Status is Superseded but 'Superseded by:' is missing".into(),
                        }),
                        Some(target) => {
                            // Follow chain to Active, detect cycles/missing/deprecated
                            let mut seen = BTreeSet::new();
                            seen.insert((*fname).to_string());
                            let mut cur = target;
                            loop {
                                if !seen.insert(cur.clone()) {
                                    findings.push(BrainFinding {
                                        document_id: doc.document_id.clone(),
                                        path: display_path.clone(),
                                        line: 1,
                                        severity: "error".into(),
                                        message: format!("Superseded by chain loops at '{cur}'"),
                                    });
                                    break;
                                }
                                let Some((_, _, next_vis)) = records.get(cur.as_str()) else {
                                    findings.push(BrainFinding {
                                        document_id: doc.document_id.clone(),
                                        path: display_path.clone(),
                                        line: 1,
                                        severity: "error".into(),
                                        message: format!("Superseded by missing file '{cur}'"),
                                    });
                                    break;
                                };
                                match parse_status(next_vis).as_deref() {
                                    Some("Active") => break,
                                    Some("Superseded") => {
                                        if let Some(next_target) = parse_superseded_by(next_vis) {
                                            cur = next_target;
                                        } else {
                                            findings.push(BrainFinding {
                                                document_id: doc.document_id.clone(),
                                                path: display_path.clone(),
                                                line: 1,
                                                severity: "error".into(),
                                                message: format!("Superseded chain breaks at '{cur}'"),
                                            });
                                            break;
                                        }
                                    }
                                    other => {
                                        findings.push(BrainFinding {
                                            document_id: doc.document_id.clone(),
                                            path: display_path.clone(),
                                            line: 1,
                                            severity: "error".into(),
                                            message: format!(
                                                "Superseded chain ends at '{}' with status {:?}",
                                                cur, other
                                            ),
                                        });
                                        break;
                                    }
                                }
                            }
                        }
                    }
                }
                Some("Deprecated") if kind == "experience" => {
                    findings.push(BrainFinding {
                        document_id: doc.document_id.clone(),
                        path: display_path.clone(),
                        line: 1,
                        severity: "warning".into(),
                        message: "Deprecated experience entry: delete at next consolidation".into(),
                    });
                }
                _ => {}
            }

            // Folder-specific rules
            match kind {
                "decisions" => {
                    if !has_nonempty_section(vis, "## Rejected Alternatives") {
                        findings.push(BrainFinding {
                            document_id: doc.document_id.clone(),
                            path: display_path.clone(),
                            line: 1,
                            severity: "error".into(),
                            message: "Missing or empty '## Rejected Alternatives' section".into(),
                        });
                    }
                }
                "experience" => {
                    total_experience += 1;
                    let line_count = raw.lines().count();
                    if line_count > EXPERIENCE_MAX_LINES {
                        findings.push(BrainFinding {
                            document_id: doc.document_id.clone(),
                            path: display_path.clone(),
                            line: line_count,
                            severity: "error".into(),
                            message: format!(
                                "Experience entry has {line_count} lines (maximum {EXPERIENCE_MAX_LINES})"
                            ),
                        });
                    }
                    for label in ["**Trigger:**", "**What Broke:**", "**Rule:**"] {
                        if !has_nonempty_label(vis, label) {
                            findings.push(BrainFinding {
                                document_id: doc.document_id.clone(),
                                path: display_path.clone(),
                                line: 1,
                                severity: "error".into(),
                                message: format!("Missing or empty {label} field"),
                            });
                        }
                    }
                }
                "product" if status.as_deref() == Some("Active") => {
                    let sources = find_header_values(header, "Source:");
                    if sources.is_empty() || sources[0].1.is_empty() {
                        findings.push(BrainFinding {
                            document_id: doc.document_id.clone(),
                            path: display_path.clone(),
                            line: 1,
                            severity: "error".into(),
                            message: "Active product file requires a 'Source:' header".into(),
                        });
                    }
                    for (ln, val) in find_header_values(header, "Review by:") {
                        match NaiveDate::parse_from_str(&val, "%Y-%m-%d") {
                            Ok(d) if d < today => findings.push(BrainFinding {
                                document_id: doc.document_id.clone(),
                                path: display_path.clone(),
                                line: ln,
                                severity: "warning".into(),
                                message: format!("Review date {val} is overdue; verify against source"),
                            }),
                            Err(_) => findings.push(BrainFinding {
                                document_id: doc.document_id.clone(),
                                path: display_path.clone(),
                                line: ln,
                                severity: "warning".into(),
                                message: format!("Malformed 'Review by:' date '{val}' (use YYYY-MM-DD)"),
                            }),
                            Ok(_) => {}
                        }
                    }
                }
                _ => {}
            }
        }
    }

    if total_experience > CONSOLIDATE_AT {
        findings.push(BrainFinding {
            document_id: String::new(),
            path: "experience/".into(),
            line: 1,
            severity: "warning".into(),
            message: format!(
                "{total_experience} experience entries (threshold {CONSOLIDATE_AT}): consolidate and prune"
            ),
        });
    }

    let errors = findings.iter().filter(|f| f.severity == "error").count();
    let warnings = findings.iter().filter(|f| f.severity == "warning").count();

    BrainCheckReport {
        ok: errors == 0,
        errors,
        warnings,
        checked_documents,
        findings,
    }
}

pub fn lookup_rules(
    text_dir: &Path,
    docs: &[DocumentRecord],
    target_path: &str,
    root_folder: Option<&str>,
) -> Vec<RuleMatch> {
    let target = target_path.trim().trim_start_matches("./");
    let mut matches = Vec::new();
    for doc in docs {
        if !doc.filename.ends_with(".md") || doc.filename == "INDEX.md" {
            continue;
        }
        let Some(kind) = section_kind(&doc.folder, root_folder) else {
            continue;
        };
        let path = text_dir.join(format!("{}.txt", doc.document_id));
        let Ok(raw) = fs::read_to_string(&path) else {
            continue;
        };
        let vis = visible_text(&raw);
        if parse_status(&vis).as_deref() != Some("Active") {
            continue;
        }
        let header = header_block(&vis);
        let applies = find_header_values(header, "Applies to:");
        if applies.len() != 1 {
            continue;
        }
        let patterns: Vec<String> = applies[0]
            .1
            .split(',')
            .map(|p| p.trim().to_string())
            .filter(|p| !p.is_empty())
            .collect();
        if patterns.iter().any(|pat| matches_scope_pattern(pat, target)) {
            matches.push(RuleMatch {
                document_id: doc.document_id.clone(),
                version: doc.version.clone(),
                filename: doc.filename.clone(),
                folder: doc.folder.clone(),
                section: kind.to_string(),
                applies_to: patterns,
            });
        }
    }
    matches
}

fn has_nonempty_section(vis: &str, heading: &str) -> bool {
    let mut in_section = false;
    for line in vis.lines() {
        let trimmed = line.trim();
        if trimmed == heading {
            in_section = true;
            continue;
        }
        if in_section {
            if trimmed.starts_with("## ") || trimmed.starts_with("# ") {
                return false;
            }
            if !trimmed.is_empty() && trimmed != "-" && trimmed != "*" {
                return true;
            }
        }
    }
    false
}

fn has_nonempty_label(vis: &str, label: &str) -> bool {
    for line in vis.lines() {
        if let Some(rest) = line.trim().strip_prefix(label) {
            if !rest.trim().is_empty() {
                return true;
            }
        }
    }
    false
}

fn matches_scope_pattern(pattern: &str, target: &str) -> bool {
    let pat = pattern.trim().trim_start_matches("./");
    if pat.is_empty() {
        return false;
    }
    if let Some(dir) = pat.strip_suffix('/') {
        return target == dir || target.starts_with(&format!("{dir}/"));
    }
    if pat.contains('*') || pat.contains('?') {
        return wildcard_match(pat, target);
    }
    target == pat || target.starts_with(&format!("{pat}/"))
}

fn wildcard_match(pat: &str, text: &str) -> bool {
    let p: Vec<char> = pat.chars().collect();
    let t: Vec<char> = text.chars().collect();
    let (mut pi, mut ti) = (0usize, 0usize);
    let (mut star_pi, mut star_ti) = (None, 0usize);

    while ti < t.len() {
        if pi < p.len() && (p[pi] == '?' || p[pi] == t[ti]) {
            pi += 1;
            ti += 1;
        } else if pi < p.len() && p[pi] == '*' {
            star_pi = Some(pi);
            pi += 1;
            star_ti = ti;
        } else if let Some(sp) = star_pi {
            pi = sp + 1;
            star_ti += 1;
            ti = star_ti;
        } else {
            return false;
        }
    }
    while pi < p.len() && p[pi] == '*' {
        pi += 1;
    }
    pi == p.len()
}
