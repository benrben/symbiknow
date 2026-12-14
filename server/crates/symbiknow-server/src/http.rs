use crate::mcp;
use axum::body::Bytes;
use axum::extract::{DefaultBodyLimit, Path, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use symbiknow_core::error::Error;
use symbiknow_core::types::{DocumentRecord, Principal, SearchMatch, SearchOptions, VersionInfo};
use symbiknow_core::Library;
use tower_http::services::ServeDir;

const MAX_FILE_BYTES: u64 = 256 * 1024 * 1024;
const MAX_CHUNK_BYTES: u64 = 256 * 1024;
/// A request body may carry the largest file as base64 inside JSON (4/3 of its size) plus room for the rest.
const MAX_BODY_BYTES: usize = (MAX_FILE_BYTES as usize / 3) * 4 + 1024 * 1024;

#[derive(Clone)]
pub struct AppState {
    pub library: Arc<Library>,
}

pub fn build_router(state: AppState, frontend_dist: Option<PathBuf>) -> Router {
    let mut app = Router::new()
        .route("/health", get(health))
        .route("/brain/keys", post(create_key).get(list_keys))
        .route("/brain/keys/{name}", delete(revoke_key))
        .route("/mcp", post(mcp_http))
        .route("/api/{action}", get(api_get).post(api_post))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
        .with_state(state);

    if let Some(dist) = frontend_dist.filter(|p| p.exists()) {
        app = app.fallback_service(ServeDir::new(dist));
    }
    app
}

/// `inline` or `attachment` with the file's name: an ASCII stand-in in `filename` (every other character, a quote or a
/// backslash becomes `_`) and the real name in `filename*` (RFC 6266 / RFC 5987, UTF-8, percent-encoded), so a name in
/// Hebrew or with a quote still makes a valid header.
fn content_disposition(kind: &str, filename: &str) -> String {
    let plain: String = filename
        .chars()
        .map(|c| if c.is_ascii_graphic() && c != '"' && c != '\\' || c == ' ' { c } else { '_' })
        .collect();
    let mut encoded = String::new();
    for b in filename.bytes() {
        if b.is_ascii_alphanumeric() || b"!#$&+-.^_`|~".contains(&b) {
            encoded.push(b as char);
        } else {
            encoded.push_str(&format!("%{b:02X}"));
        }
    }
    format!("{kind}; filename=\"{plain}\"; filename*=UTF-8''{encoded}")
}

fn bearer_from(headers: &HeaderMap) -> Option<&str> {
    let raw = headers.get(header::AUTHORIZATION)?.to_str().ok()?;
    let (scheme, token) = raw.split_once(' ')?;
    if scheme.eq_ignore_ascii_case("bearer") {
        Some(token.trim())
    } else {
        None
    }
}

fn actor_from(headers: &HeaderMap) -> Option<&str> {
    headers.get("x-brain-actor").and_then(|v| v.to_str().ok())
}

fn resolve_auth(
    lib: &Library,
    headers: &HeaderMap,
    require_admin: bool,
) -> Result<Principal, Response> {
    let principal = lib
        .resolve_principal(bearer_from(headers), actor_from(headers))
        .map_err(err_response)?
        .ok_or_else(|| {
            (
                StatusCode::UNAUTHORIZED,
                [(header::WWW_AUTHENTICATE, "Bearer")],
                Json(json!({ "error": "A valid Authorization: Bearer key is required" })),
            )
                .into_response()
        })?;

    if require_admin && !principal.admin {
        return Err((
            StatusCode::FORBIDDEN,
            Json(json!({ "error": "This route needs the admin token; keys may only use /mcp" })),
        )
            .into_response());
    }
    Ok(principal)
}

fn err_response(err: Error) -> Response {
    let status = match &err {
        Error::NotFound(_) => StatusCode::NOT_FOUND,
        Error::Conflict(_) | Error::AlreadyExists(_) => StatusCode::CONFLICT,
        Error::InvalidInput(_) | Error::Search(_) => StatusCode::BAD_REQUEST,
        Error::Unauthorized(_) => StatusCode::UNAUTHORIZED,
        Error::Forbidden(_) => StatusCode::FORBIDDEN,
        Error::Locked(_) => StatusCode::LOCKED,
        Error::Storage(_) | Error::Db(_) | Error::Io(_) => StatusCode::INTERNAL_SERVER_ERROR,
    };
    (status, Json(json!({ "error": err.to_string() }))).into_response()
}

// --- Frontend wire-contract projections ------------------------------------------

fn doc_to_wire(doc: &DocumentRecord) -> Value {
    let groups: Vec<&str> = if doc.group_name.is_empty() {
        Vec::new()
    } else {
        vec![doc.group_name.as_str()]
    };
    json!({
        "document_id": doc.document_id,
        "version": doc.version,
        "filename": doc.filename,
        "mime_type": doc.mime_type,
        "folder": doc.folder,
        "groups": groups,
        "status": doc.status,
        "organization_status": if doc.folder.is_empty() { "not_evaluated" } else { "manual" },
        "size": doc.size_bytes,
        "size_bytes": doc.size_bytes,
        "created_at": doc.created_at,
        "updated_at": doc.updated_at,
        "description": doc.description,
        "written_by": doc.written_by,
    })
}

fn version_to_wire(v: &VersionInfo) -> Value {
    json!({
        "document_id": v.document_id,
        "version": v.version,
        "filename": v.filename,
        "mime_type": v.mime_type,
        "size": v.size_bytes,
        "sha256": v.sha256,
        "description": v.description,
        "written_by": v.written_by,
        "created_at": v.created_at,
    })
}

fn match_to_wire(m: &SearchMatch) -> Value {
    let groups: Vec<&str> = if m.group_name.is_empty() {
        Vec::new()
    } else {
        vec![m.group_name.as_str()]
    };
    let evidence: Vec<Value> = m
        .evidence
        .iter()
        .map(|ev| {
            let mut prov = json!({ "line": ev.line_number });
            if let Some(p) = ev.page {
                prov["page"] = json!(p);
            }
            json!({
                "evidence_id": ev.evidence_id,
                "text": ev.text,
                "match_text": ev.match_text,
                "line_number": ev.line_number,
                "basis": "grep",
                "provenance": prov,
            })
        })
        .collect();
    json!({
        "document_id": m.document_id,
        "version": m.version,
        "filename": m.filename,
        "mime_type": m.mime_type,
        "folder": m.folder,
        "groups": groups,
        "status": "indexed",
        "written_by": m.written_by,
        "match_count": m.match_count,
        "evidence": evidence,
    })
}

fn text_to_evidence(doc: &DocumentRecord, text: &str) -> Vec<Value> {
    if text.trim().is_empty() {
        return Vec::new();
    }
    let lines: Vec<&str> = text.lines().collect();
    let mut out = Vec::new();
    let chunk_size = 60usize;
    for (idx, chunk) in lines.chunks(chunk_size).enumerate() {
        let start_line = idx * chunk_size + 1;
        let page = doc
            .page_offsets
            .iter()
            .find(|p| start_line >= p.start_line && start_line <= p.end_line)
            .map(|p| p.page);
        let mut prov = json!({ "line": start_line });
        if let Some(p) = page {
            prov["page"] = json!(p);
        }
        out.push(json!({
            "evidence_id": format!("{}:{}:L{}", doc.document_id, doc.version, start_line),
            "text": chunk.join("\n"),
            "basis": "text",
            "provenance": prov,
        }));
    }
    out
}

/// Accept both structured JSON search options and legacy `grep -iFw -e 'pattern'` strings
/// sent by the existing SearchBar UI.
fn parse_search_payload(payload: &Value) -> symbiknow_core::error::Result<SearchOptions> {
    let raw_query = payload
        .get("query")
        .and_then(Value::as_str)
        .ok_or_else(|| Error::InvalidInput("Missing 'query'".into()))?
        .trim();
    if raw_query.is_empty() {
        return Err(Error::InvalidInput("Search query must not be empty".into()));
    }

    let mut opts = SearchOptions {
        query: raw_query.to_string(),
        regex: payload
            .get("regex")
            .and_then(Value::as_bool)
            .unwrap_or(false),
        case_insensitive: payload
            .get("case_insensitive")
            .and_then(Value::as_bool)
            .unwrap_or(true),
        word_regexp: payload
            .get("word_regexp")
            .and_then(Value::as_bool)
            .unwrap_or(false),
        context_lines: payload
            .get("context_lines")
            .and_then(Value::as_u64)
            .unwrap_or(2) as usize,
        limit: payload.get("limit").and_then(Value::as_u64).unwrap_or(40) as usize,
        max_per_file: payload
            .get("max_per_file")
            .and_then(Value::as_u64)
            .unwrap_or(8) as usize,
        folder: payload
            .get("folder")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
            .map(str::to_string),
        group: payload
            .get("group")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
            .map(str::to_string),
    };

    if let Some(rest) = raw_query.strip_prefix("grep ") {
        apply_grep_command(&mut opts, rest);
    } else if payload.get("mode").and_then(Value::as_str) == Some("regex") {
        opts.regex = true;
    }

    Ok(opts)
}

fn apply_grep_command(opts: &mut SearchOptions, rest: &str) {
    let tokens = split_shell_words(rest);
    let mut i = 0;
    let mut patterns = Vec::new();
    let mut case_insensitive = false;
    let mut fixed = false;
    let mut word = false;
    let mut positional = false;

    while i < tokens.len() {
        let tok = &tokens[i];
        if !positional && tok == "--" {
            positional = true;
        } else if !positional && tok == "-e" && i + 1 < tokens.len() {
            i += 1;
            patterns.push(tokens[i].clone());
        } else if !positional && tok.starts_with('-') && tok.len() > 1 {
            for c in tok[1..].chars() {
                match c {
                    'i' => case_insensitive = true,
                    'F' => fixed = true,
                    'E' => fixed = false,
                    'w' => word = true,
                    _ => {}
                }
            }
        } else {
            patterns.push(tok.clone());
            positional = true;
        }
        i += 1;
    }
    if !patterns.is_empty() {
        opts.case_insensitive = case_insensitive;
        opts.word_regexp = word;
        if patterns.len() == 1 {
            opts.regex = !fixed;
            opts.query = patterns.remove(0);
        } else {
            opts.regex = true;
            opts.query = patterns.join("|");
        }
    }
}

fn split_shell_words(input: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut in_single = false;
    let mut in_double = false;
    let mut chars = input.chars().peekable();
    while let Some(c) = chars.next() {
        if in_single {
            if c == '\'' {
                in_single = false;
            } else {
                cur.push(c);
            }
        } else if in_double {
            if c == '"' {
                in_double = false;
            } else if c == '\\' {
                if let Some(next) = chars.next() {
                    cur.push(next);
                }
            } else {
                cur.push(c);
            }
        } else {
            match c {
                '\'' => in_single = true,
                '"' => in_double = true,
                '\\' => {
                    if let Some(next) = chars.next() {
                        cur.push(next);
                    }
                }
                c if c.is_whitespace() => {
                    if !cur.is_empty() {
                        out.push(std::mem::take(&mut cur));
                    }
                }
                _ => cur.push(c),
            }
        }
    }
    if !cur.is_empty() {
        out.push(cur);
    }
    out
}

// --- /health ---------------------------------------------------------------------

async fn health() -> impl IntoResponse {
    Json(json!({
        "status": "ready",
        "version": env!("CARGO_PKG_VERSION")
    }))
}

// --- /brain/keys -----------------------------------------------------------------

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct CreateKeyBody {
    name: String,
    read_folders: Option<Vec<String>>,
    write_folders: Option<Vec<String>>,
    #[serde(default)]
    can_delete: bool,
}

async fn create_key(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if !state.library.brain_mode() {
        return (StatusCode::NOT_FOUND, Json(json!({ "error": "Not found" }))).into_response();
    }
    if let Err(resp) = resolve_auth(&state.library, &headers, true) {
        return resp;
    }
    let parsed: CreateKeyBody = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(e) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "error": format!("Invalid JSON body: {e}") })),
            )
                .into_response();
        }
    };
    match state.library.create_key(
        &parsed.name,
        parsed.read_folders,
        parsed.write_folders,
        parsed.can_delete,
    ) {
        Ok(created) => (
            StatusCode::CREATED,
            [(header::CACHE_CONTROL, "no-store")],
            Json(created),
        )
            .into_response(),
        Err(e) => err_response(e),
    }
}

async fn list_keys(State(state): State<AppState>, headers: HeaderMap) -> Response {
    if !state.library.brain_mode() {
        return (StatusCode::NOT_FOUND, Json(json!({ "error": "Not found" }))).into_response();
    }
    if let Err(resp) = resolve_auth(&state.library, &headers, true) {
        return resp;
    }
    match state.library.list_keys() {
        Ok(keys) => Json(json!({ "keys": keys })).into_response(),
        Err(e) => err_response(e),
    }
}

async fn revoke_key(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(name): Path<String>,
) -> Response {
    if !state.library.brain_mode() {
        return (StatusCode::NOT_FOUND, Json(json!({ "error": "Not found" }))).into_response();
    }
    if let Err(resp) = resolve_auth(&state.library, &headers, true) {
        return resp;
    }
    match state.library.revoke_key(&name) {
        Ok(k) => Json(k).into_response(),
        Err(e) => err_response(e),
    }
}

// --- /mcp (Streamable HTTP JSON-RPC 2.0) -----------------------------------------

async fn mcp_http(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let principal = match resolve_auth(&state.library, &headers, false) {
        Ok(p) => p,
        Err(resp) => return resp,
    };
    let req: Value = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(e) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "jsonrpc": "2.0",
                    "id": null,
                    "error": { "code": -32700, "message": format!("Parse error: {e}") }
                })),
            )
                .into_response();
        }
    };

    let lib = state.library.clone();
    let res = tokio::task::spawn_blocking(move || mcp::handle_rpc(&lib, &principal, &req))
        .await
        .unwrap_or(None);

    match res {
        Some(payload) => Json(payload).into_response(),
        None => StatusCode::ACCEPTED.into_response(),
    }
}

// --- /api/{action} ---------------------------------------------------------------

async fn api_get(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(action): Path<String>,
    Query(params): Query<HashMap<String, String>>,
) -> Response {
    let principal = match resolve_auth(&state.library, &headers, true) {
        Ok(p) => p,
        Err(resp) => return resp,
    };
    let lib = state.library.clone();
    let res = tokio::task::spawn_blocking(move || handle_api_get(&lib, &principal, &action, &params))
        .await
        .unwrap_or_else(|e| Err(Error::Storage(e.to_string())));

    match res {
        Ok(resp) => resp,
        Err(e) => err_response(e),
    }
}

fn handle_api_get(
    lib: &Library,
    principal: &Principal,
    action: &str,
    params: &HashMap<String, String>,
) -> symbiknow_core::error::Result<Response> {
    match action {
        "runtime" => Ok(Json(json!({
            "engine": "symbiknow-rs",
            "version": env!("CARGO_PKG_VERSION"),
            "search": "ripgrep",
            "ml_enabled": false,
            "brain_mode": lib.brain_mode()
        }))
        .into_response()),
        "progress" => Ok(Json(json!({
            "processing": false,
            "queued_uploads": 0,
            "retry_documents": 0
        }))
        .into_response()),
        "library" | "catalog" => {
            let folder = params.get("folder").map(String::as_str);
            let group = params.get("group").map(String::as_str);
            let docs = lib.list_documents(principal, folder, group)?;
            let all_docs = if folder.is_some() || group.is_some() {
                lib.list_documents(principal, None, None)?
            } else {
                docs.clone()
            };
            let (folders, groups_map) = lib.taxonomy(principal)?;
            let groups: Vec<String> = groups_map.keys().cloned().collect();
            let rev = lib.revisions()?;
            let wire_docs: Vec<Value> = docs.iter().map(doc_to_wire).collect();
            Ok(Json(json!({
                "library_id": rev.library_id,
                "index_revision": rev.index_revision.to_string(),
                "organization_revision": rev.organization_revision.to_string(),
                "manual_revision": rev.manual_revision.to_string(),
                "total": wire_docs.len(),
                "library_total": all_docs.len(),
                "has_more": false,
                "next_cursor": null,
                "documents": wire_docs,
                "folders": folders,
                "groups": groups,
                "processing": false,
                "max_file_bytes": MAX_FILE_BYTES,
                "max_chunk_bytes": MAX_CHUNK_BYTES
            }))
            .into_response())
        }
        "taxonomy" => {
            let (folders, groups) = lib.taxonomy(principal)?;
            Ok(Json(json!({ "folders": folders, "groups": groups })).into_response())
        }
        "document" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let (doc, text, total_lines) = lib.read_text(principal, id, None, None)?;
            let versions = lib.version_history(principal, id)?;
            let wire_doc = doc_to_wire(&doc);
            let wire_versions: Vec<Value> = versions.iter().map(version_to_wire).collect();
            let evidence = text_to_evidence(&doc, &text);
            Ok(Json(json!({
                "document": wire_doc,
                "current_version": doc.version,
                "organization": wire_doc,
                "evidence": evidence,
                "connections": [],
                "versions": wire_versions,
                "versions_page": {
                    "total": wire_versions.len(),
                    "head": doc.version,
                    "offset": 0,
                    "has_more": false
                },
                "text": text,
                "total_lines": total_lines
            }))
            .into_response())
        }
        "card" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let (doc, text, _) = lib.read_text(principal, id, Some(1), Some(30))?;
            Ok(Json(json!({
                "evidence": text_to_evidence(&doc, &text)
            }))
            .into_response())
        }
        "original-ready" | "preview-ready" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let doc = lib.get_document(principal, id)?;
            Ok(Json(json!({
                "ready": true,
                "document_id": doc.document_id,
                "version": doc.version
            }))
            .into_response())
        }
        "history" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let versions = lib.version_history(principal, id)?;
            let head = versions
                .first()
                .map(|v| v.version.clone())
                .unwrap_or_default();
            let wire_versions: Vec<Value> = versions.iter().map(version_to_wire).collect();
            Ok(Json(json!({
                "document_id": id,
                "total": wire_versions.len(),
                "head": head,
                "offset": 0,
                "has_more": false,
                "versions": wire_versions
            }))
            .into_response())
        }
        "organization-history" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let limit = params
                .get("limit")
                .and_then(|v| v.parse::<usize>().ok())
                .unwrap_or(50);
            let history = lib.organization_history(principal, id, limit)?;
            Ok(Json(json!({ "document_id": id, "history": history })).into_response())
        }
        "original" | "download" => {
            let id = params
                .get("id")
                .ok_or_else(|| Error::InvalidInput("Missing 'id' query parameter".into()))?;
            let version = params.get("version").map(String::as_str);
            let (doc, bytes) = lib.download(principal, id, version)?;
            let disp = content_disposition(
                if action == "download" { "attachment" } else { "inline" },
                &doc.filename,
            );
            Ok((
                [
                    (header::CONTENT_TYPE, doc.mime_type),
                    (header::CONTENT_DISPOSITION, disp),
                ],
                bytes,
            )
                .into_response())
        }
        "statuses" => {
            let docs = lib.list_documents(principal, None, None)?;
            let map: HashMap<String, String> = docs
                .into_iter()
                .map(|d| (d.document_id, d.status))
                .collect();
            Ok(Json(json!({ "statuses": map })).into_response())
        }
        "brain-check" => {
            let folder = params.get("folder").map(String::as_str);
            let report = lib.check_brain(principal, folder)?;
            Ok(Json(report).into_response())
        }
        "lookup-rules" => {
            let path = params
                .get("path")
                .ok_or_else(|| Error::InvalidInput("Missing 'path' query parameter".into()))?;
            let folder = params.get("folder").map(String::as_str);
            let matches = lib.lookup_rules(principal, path, folder)?;
            Ok(Json(json!({ "path": path, "matches": matches })).into_response())
        }
        _ => Err(Error::NotFound(format!("Unknown GET action: {action}"))),
    }
}

async fn api_post(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(action): Path<String>,
    body: Bytes,
) -> Response {
    let principal = match resolve_auth(&state.library, &headers, true) {
        Ok(p) => p,
        Err(resp) => return resp,
    };
    let payload: Value = if body.is_empty() {
        json!({})
    } else {
        match serde_json::from_slice(&body) {
            Ok(v) => v,
            Err(e) => {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({ "error": format!("Invalid JSON: {e}") })),
                )
                    .into_response();
            }
        }
    };

    let lib = state.library.clone();
    let res = tokio::task::spawn_blocking(move || handle_api_post(&lib, &principal, &action, &payload))
        .await
        .unwrap_or_else(|e| Err(Error::Storage(e.to_string())));

    match res {
        Ok(val) => Json(val).into_response(),
        Err(e) => err_response(e),
    }
}

fn handle_api_post(
    lib: &Library,
    principal: &Principal,
    action: &str,
    payload: &Value,
) -> symbiknow_core::error::Result<Value> {
    match action {
        "search" => {
            let opts = parse_search_payload(payload)?;
            let res = lib.search(principal, &opts)?;
            let matches: Vec<Value> = res.matches.iter().map(match_to_wire).collect();
            Ok(json!({
                "query": res.query,
                "mode": res.mode,
                "status": "ok",
                "total_matches": res.total_matches,
                "truncated": res.truncated,
                "elapsed_ms": res.elapsed_ms,
                "matches": matches,
                "indexing": {
                    "processing": false,
                    "queued_uploads": 0,
                    "retry_documents": 0
                }
            }))
        }
        "upload" => {
            let filename = payload
                .get("filename")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'filename'".into()))?;
            let bytes = if let Some(b64) = payload.get("content_base64").and_then(Value::as_str) {
                STANDARD
                    .decode(b64)
                    .map_err(|e| Error::InvalidInput(format!("Invalid content_base64: {e}")))?
            } else if let Some(text) = payload.get("content").and_then(Value::as_str) {
                text.as_bytes().to_vec()
            } else {
                return Err(Error::InvalidInput(
                    "Provide 'content' or 'content_base64'".into(),
                ));
            };
            let doc = lib.upload(
                principal,
                payload.get("document_id").and_then(Value::as_str),
                filename,
                &bytes,
                payload.get("mime_type").and_then(Value::as_str),
                payload.get("folder").and_then(Value::as_str),
                payload.get("group").and_then(Value::as_str),
                payload
                    .get("description")
                    .and_then(Value::as_str)
                    .map(str::to_string),
                payload.get("expected_version").and_then(Value::as_str),
            )?;
            Ok(doc_to_wire(&doc))
        }
        "describe" => {
            let id = payload
                .get("document_id")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'document_id'".into()))?;
            let desc = payload
                .get("description")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'description'".into()))?;
            let exp = payload.get("expected_version").and_then(Value::as_str);
            let doc = lib.describe(principal, id, desc, exp)?;
            Ok(doc_to_wire(&doc))
        }
        "organization-correction" => {
            let id = payload
                .get("document_id")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'document_id'".into()))?;
            let folder = payload.get("folder").and_then(Value::as_str);
            let group = payload.get("group").and_then(Value::as_str);
            let doc = lib.organize(principal, id, folder, group)?;
            Ok(doc_to_wire(&doc))
        }
        "delete-document" => {
            let id = payload
                .get("document_id")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'document_id'".into()))?;
            let exp = payload
                .get("expected_version")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'expected_version'".into()))?;
            lib.remove_file(principal, id, exp)?;
            Ok(json!({ "deleted": true, "document_id": id }))
        }
        "delete-folder" => {
            let folder = payload
                .get("folder")
                .and_then(Value::as_str)
                .ok_or_else(|| Error::InvalidInput("Missing 'folder'".into()))?;
            let removed = lib.remove_folder(principal, folder)?;
            Ok(json!({ "deleted": true, "folder": folder, "removed_documents": removed }))
        }
        _ => Err(Error::NotFound(format!("Unknown POST action: {action}"))),
    }
}
