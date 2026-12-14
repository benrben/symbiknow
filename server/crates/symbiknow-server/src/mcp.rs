use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use symbiknow_core::error::Error;
use symbiknow_core::skills;
use symbiknow_core::types::{Principal, SearchOptions};
use symbiknow_core::Library;

const PROTOCOL_VERSION: &str = "2025-03-26";

pub fn handle_rpc(lib: &Library, principal: &Principal, req: &Value) -> Option<Value> {
    let id = req.get("id").cloned();
    let method = req.get("method").and_then(Value::as_str).unwrap_or("");
    let params = req.get("params").cloned().unwrap_or_else(|| json!({}));

    // Notifications (no id) get no JSON-RPC response
    let is_notification = id.is_none() || method.starts_with("notifications/");

    let result = match method {
        "initialize" => Ok(json!({
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": {
                "tools": { "listChanged": false }
            },
            "serverInfo": {
                "name": "symbiknow",
                "version": env!("CARGO_PKG_VERSION")
            },
            "instructions": if lib.brain_mode() {
                "Brain memory server v0.2.1 (zero-ML, ripgrep + project-brain). Call read_skill(name='factory-brain') and read_skill(name='project-brain') first."
            } else {
                "Symbiknow local document library v0.2.1 (OCFL + ripgrep + project-brain). Call read_skill(name='project-brain') first."
            }
        })),
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({ "tools": tool_definitions() })),
        "tools/call" => {
            let name = params.get("name").and_then(Value::as_str).unwrap_or("");
            let args = params
                .get("arguments")
                .cloned()
                .unwrap_or_else(|| json!({}));
            match call_tool(lib, principal, name, &args) {
                Ok(payload) => Ok(json!({
                    "content": [{ "type": "text", "text": serde_json::to_string_pretty(&payload).unwrap_or_default() }],
                    "structuredContent": payload,
                    "isError": false
                })),
                Err(err) => Ok(json!({
                    "content": [{ "type": "text", "text": err.to_string() }],
                    "isError": true
                })),
            }
        }
        _ if is_notification => return None,
        _ => Err((-32601, format!("Method not found: {method}"))),
    };

    if is_notification {
        return None;
    }

    let id = id.unwrap_or(Value::Null);
    Some(match result {
        Ok(res) => json!({ "jsonrpc": "2.0", "id": id, "result": res }),
        Err((code, msg)) => json!({
            "jsonrpc": "2.0",
            "id": id,
            "error": { "code": code, "message": msg }
        }),
    })
}

fn call_tool(
    lib: &Library,
    principal: &Principal,
    name: &str,
    args: &Value,
) -> symbiknow_core::error::Result<Value> {
    match name {
        "search" => {
            let query = req_str(args, "query")?;
            let opts = SearchOptions {
                query: query.to_string(),
                regex: args.get("regex").and_then(Value::as_bool).unwrap_or(false),
                case_insensitive: args
                    .get("case_insensitive")
                    .and_then(Value::as_bool)
                    .unwrap_or(true),
                word_regexp: args
                    .get("word_regexp")
                    .and_then(Value::as_bool)
                    .unwrap_or(false),
                context_lines: args
                    .get("context_lines")
                    .and_then(Value::as_u64)
                    .unwrap_or(2) as usize,
                limit: args.get("limit").and_then(Value::as_u64).unwrap_or(20) as usize,
                max_per_file: args
                    .get("max_per_file")
                    .and_then(Value::as_u64)
                    .unwrap_or(8) as usize,
                folder: opt_str(args, "folder"),
                group: opt_str(args, "group"),
            };
            let res = lib.search(principal, &opts)?;
            Ok(serde_json::to_value(res).unwrap())
        }
        "list_documents" => {
            let folder = opt_str(args, "folder");
            let group = opt_str(args, "group");
            let limit = args.get("limit").and_then(Value::as_u64).unwrap_or(100) as usize;
            let docs = lib.list_documents(principal, folder.as_deref(), group.as_deref())?;
            let total = docs.len();
            let items: Vec<_> = docs.into_iter().take(limit.clamp(1, 500)).collect();
            Ok(json!({ "total": total, "documents": items }))
        }
        "read_text" => {
            let doc_id = req_str(args, "document_id")?;
            let start = args
                .get("start_line")
                .and_then(Value::as_u64)
                .map(|v| v as usize);
            let end = args
                .get("end_line")
                .and_then(Value::as_u64)
                .map(|v| v as usize);
            let (doc, text, total_lines) = lib.read_text(principal, doc_id, start, end)?;
            Ok(json!({
                "document_id": doc.document_id,
                "version": doc.version,
                "filename": doc.filename,
                "folder": doc.folder,
                "group": doc.group_name,
                "status": doc.status,
                "written_by": doc.written_by,
                "total_lines": total_lines,
                "text": text
            }))
        }
        "download" => {
            let doc_id = req_str(args, "document_id")?;
            let version = opt_str(args, "version");
            let (doc, bytes) = lib.download(principal, doc_id, version.as_deref())?;
            Ok(json!({
                "document_id": doc.document_id,
                "version": doc.version,
                "filename": doc.filename,
                "mime_type": doc.mime_type,
                "size_bytes": doc.size_bytes,
                "sha256": doc.sha256,
                "written_by": doc.written_by,
                "content_base64": STANDARD.encode(&bytes)
            }))
        }
        "upload" => {
            let filename = req_str(args, "filename")?;
            let bytes = if let Some(b64) = args.get("content_base64").and_then(Value::as_str) {
                STANDARD
                    .decode(b64)
                    .map_err(|e| Error::InvalidInput(format!("Invalid content_base64: {e}")))?
            } else if let Some(text) = args.get("content").and_then(Value::as_str) {
                text.as_bytes().to_vec()
            } else {
                return Err(Error::InvalidInput(
                    "Provide either 'content' (UTF-8 text) or 'content_base64'".into(),
                ));
            };
            let doc_id = opt_str(args, "document_id");
            let mime = opt_str(args, "mime_type");
            let folder = opt_str(args, "folder");
            let group = opt_str(args, "group");
            let description = opt_str(args, "description");
            let expected_version = opt_str(args, "expected_version");
            let doc = lib.upload(
                principal,
                doc_id.as_deref(),
                filename,
                &bytes,
                mime.as_deref(),
                folder.as_deref(),
                group.as_deref(),
                description,
                expected_version.as_deref(),
            )?;
            Ok(serde_json::to_value(doc).unwrap())
        }
        "edit_text" => {
            let doc_id = req_str(args, "document_id")?;
            let content = req_str(args, "content")?;
            let expected_version = req_str(args, "expected_version")?;
            let doc = lib.edit_text(principal, doc_id, content, expected_version)?;
            Ok(serde_json::to_value(doc).unwrap())
        }
        "describe" => {
            let doc_id = req_str(args, "document_id")?;
            let description = req_str(args, "description")?;
            let expected_version = opt_str(args, "expected_version");
            let doc = lib.describe(principal, doc_id, description, expected_version.as_deref())?;
            Ok(serde_json::to_value(doc).unwrap())
        }
        "organize" => {
            let doc_id = req_str(args, "document_id")?;
            let folder = opt_str(args, "folder");
            let group = opt_str(args, "group");
            let doc = lib.organize(principal, doc_id, folder.as_deref(), group.as_deref())?;
            Ok(serde_json::to_value(doc).unwrap())
        }
        "remove_file" => {
            let doc_id = req_str(args, "document_id")?;
            let expected_version = req_str(args, "expected_version")?;
            lib.remove_file(principal, doc_id, expected_version)?;
            Ok(json!({ "deleted": true, "document_id": doc_id }))
        }
        "get_taxonomy" => {
            let (folders, groups) = lib.taxonomy(principal)?;
            Ok(json!({ "folders": folders, "groups": groups }))
        }
        "get_organization_history" => {
            let doc_id = req_str(args, "document_id")?;
            let limit = args.get("limit").and_then(Value::as_u64).unwrap_or(50) as usize;
            let entries = lib.organization_history(principal, doc_id, limit)?;
            Ok(json!({ "document_id": doc_id, "history": entries }))
        }
        "list_skills" => Ok(json!({ "skills": skills::list_skills() })),
        "read_skill" => {
            let skill_name = req_str(args, "name")?;
            let doc = skills::read_skill(skill_name)
                .ok_or_else(|| Error::NotFound(format!("Unknown skill: {skill_name}")))?;
            Ok(serde_json::to_value(doc).unwrap())
        }
        "check_brain" => {
            let folder = opt_str(args, "folder");
            let report = lib.check_brain(principal, folder.as_deref())?;
            Ok(serde_json::to_value(report).unwrap())
        }
        "lookup_rules" => {
            let path = req_str(args, "path")?;
            let folder = opt_str(args, "folder");
            let matches = lib.lookup_rules(principal, path, folder.as_deref())?;
            Ok(json!({ "path": path, "matches": matches }))
        }
        _ => Err(Error::InvalidInput(format!("Unknown tool: {name}"))),
    }
}

fn req_str<'a>(args: &'a Value, field: &str) -> symbiknow_core::error::Result<&'a str> {
    args.get(field)
        .and_then(Value::as_str)
        .ok_or_else(|| Error::InvalidInput(format!("Missing required string parameter '{field}'")))
}

fn opt_str(args: &Value, field: &str) -> Option<String> {
    args.get(field).and_then(Value::as_str).map(str::to_string)
}

fn tool_definitions() -> Value {
    json!([
        {
            "name": "search",
            "description": "Search extracted document text synchronously using ripgrep (literal or regex, UTF-8 / English / Hebrew / code).",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["query"],
                "properties": {
                    "query": { "type": "string", "description": "Literal text or regular expression to search for" },
                    "regex": { "type": "boolean", "default": false },
                    "case_insensitive": { "type": "boolean", "default": true },
                    "word_regexp": { "type": "boolean", "default": false },
                    "context_lines": { "type": "integer", "default": 2, "minimum": 0, "maximum": 10 },
                    "limit": { "type": "integer", "default": 20, "minimum": 1, "maximum": 100 },
                    "max_per_file": { "type": "integer", "default": 8, "minimum": 1, "maximum": 50 },
                    "folder": { "type": "string" },
                    "group": { "type": "string" }
                }
            }
        },
        {
            "name": "list_documents",
            "description": "List documents visible to this caller, optionally filtered by folder or group.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "properties": {
                    "folder": { "type": "string" },
                    "group": { "type": "string" },
                    "limit": { "type": "integer", "default": 100 }
                }
            }
        },
        {
            "name": "read_text",
            "description": "Read extracted UTF-8 text of a document (optionally a line range) along with its current version.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["document_id"],
                "properties": {
                    "document_id": { "type": "string" },
                    "start_line": { "type": "integer", "minimum": 1 },
                    "end_line": { "type": "integer", "minimum": 1 }
                }
            }
        },
        {
            "name": "download",
            "description": "Download exact original bytes (base64) of a document or specific version.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["document_id"],
                "properties": {
                    "document_id": { "type": "string" },
                    "version": { "type": "string" }
                }
            }
        },
        {
            "name": "upload",
            "description": "Upload a new document or update an existing one (pass expected_version when updating).",
            "annotations": { "readOnlyHint": false },
            "inputSchema": {
                "type": "object",
                "required": ["filename"],
                "properties": {
                    "document_id": { "type": "string" },
                    "filename": { "type": "string" },
                    "content": { "type": "string", "description": "UTF-8 text content" },
                    "content_base64": { "type": "string", "description": "Base64-encoded binary content" },
                    "mime_type": { "type": "string" },
                    "folder": { "type": "string" },
                    "group": { "type": "string" },
                    "description": { "type": "string" },
                    "expected_version": { "type": "string" }
                }
            }
        },
        {
            "name": "edit_text",
            "description": "Save a new version of a text document with optimistic expected_version locking.",
            "annotations": { "readOnlyHint": false },
            "inputSchema": {
                "type": "object",
                "required": ["document_id", "content", "expected_version"],
                "properties": {
                    "document_id": { "type": "string" },
                    "content": { "type": "string" },
                    "expected_version": { "type": "string" }
                }
            }
        },
        {
            "name": "describe",
            "description": "Set or update a document/image text description so it is searchable via grep.",
            "annotations": { "readOnlyHint": false },
            "inputSchema": {
                "type": "object",
                "required": ["document_id", "description"],
                "properties": {
                    "document_id": { "type": "string" },
                    "description": { "type": "string" },
                    "expected_version": { "type": "string" }
                }
            }
        },
        {
            "name": "organize",
            "description": "Manually move a document to a folder and/or group (recorded in organization history).",
            "annotations": { "readOnlyHint": false },
            "inputSchema": {
                "type": "object",
                "required": ["document_id"],
                "properties": {
                    "document_id": { "type": "string" },
                    "folder": { "type": "string" },
                    "group": { "type": "string" }
                }
            }
        },
        {
            "name": "remove_file",
            "description": "Permanently remove a document (requires expected_version and can_delete permission).",
            "annotations": { "readOnlyHint": false, "destructiveHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["document_id", "expected_version"],
                "properties": {
                    "document_id": { "type": "string" },
                    "expected_version": { "type": "string" }
                }
            }
        },
        {
            "name": "get_taxonomy",
            "description": "List visible folders and groups with document counts.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": { "type": "object", "properties": {} }
        },
        {
            "name": "get_organization_history",
            "description": "Read manual folder/group change history for a document.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["document_id"],
                "properties": {
                    "document_id": { "type": "string" },
                    "limit": { "type": "integer", "default": 50 }
                }
            }
        },
        {
            "name": "list_skills",
            "description": "List bundled agent guidance skills.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": { "type": "object", "properties": {} }
        },
        {
            "name": "read_skill",
            "description": "Read a bundled agent skill by name.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["name"],
                "properties": { "name": { "type": "string" } }
            }
        },
        {
            "name": "check_brain",
            "description": "Validate project-brain folders (product, decisions, experience): INDEX.md sync, Status/Superseded chains, Rejected Alternatives, 15-line experience guardrails, and Review by dates.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "properties": {
                    "folder": { "type": "string", "description": "Optional root folder scope (e.g. 'Factories / A')" }
                }
            }
        },
        {
            "name": "lookup_rules",
            "description": "Find Active project-brain records whose 'Applies to:' header matches a target file path before editing it.",
            "annotations": { "readOnlyHint": true },
            "inputSchema": {
                "type": "object",
                "required": ["path"],
                "properties": {
                    "path": { "type": "string", "description": "Repository-relative file path to check" },
                    "folder": { "type": "string", "description": "Optional root folder scope" }
                }
            }
        }
    ])
}
