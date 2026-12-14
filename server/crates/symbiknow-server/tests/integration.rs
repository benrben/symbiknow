use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use serde_json::{json, Value};
use std::sync::Arc;
use symbiknow_core::error::Error;
use symbiknow_core::Library;
use symbiknow_server::http::{build_router, AppState};
use tempfile::tempdir;
use tower::ServiceExt;

async fn send_json(
    app: &axum::Router,
    method: &str,
    uri: &str,
    token: Option<&str>,
    actor: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(tok) = token {
        builder = builder.header(header::AUTHORIZATION, format!("Bearer {tok}"));
    }
    if let Some(act) = actor {
        builder = builder.header("x-brain-actor", act);
    }
    let req = if let Some(b) = body {
        builder
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(serde_json::to_vec(&b).unwrap()))
            .unwrap()
    } else {
        builder.body(Body::empty()).unwrap()
    };
    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let bytes = axum::body::to_bytes(resp.into_body(), 4 * 1024 * 1024)
        .await
        .unwrap();
    let val: Value = if bytes.is_empty() {
        json!({})
    } else {
        serde_json::from_slice(&bytes).unwrap_or_else(|_| json!({ "raw": String::from_utf8_lossy(&bytes) }))
    };
    (status, val)
}

#[test]
fn single_owner_lock_rejects_second_open() {
    let dir = tempdir().unwrap();
    let _lib1 = Library::open(dir.path(), false, None).unwrap();
    let err = Library::open(dir.path(), false, None).err().unwrap();
    assert!(matches!(err, Error::Locked(_)));
}

#[tokio::test]
async fn brain_mode_end_to_end_ocfl_grep_hebrew_and_isolation() {
    let dir = tempdir().unwrap();
    let admin_token = "sbk_admin_test_token";
    let lib = Arc::new(Library::open(dir.path(), true, Some(admin_token.into())).unwrap());
    let app = build_router(AppState { library: lib }, None);

    // 1. /health is open and immediately ready
    let (status, body) = send_json(&app, "GET", "/health", None, None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["status"], "ready");

    // 2. Unauthenticated /brain/keys and /mcp return 401
    let (status, _) = send_json(&app, "GET", "/brain/keys", None, None, None).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let (status, _) = send_json(&app, "POST", "/mcp", None, None, Some(json!({"jsonrpc":"2.0","id":1,"method":"ping"}))).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    // 3. Admin creates two scoped Factory keys: A and AB
    let (status, key_a) = send_json(
        &app,
        "POST",
        "/brain/keys",
        Some(admin_token),
        Some("person"),
        Some(json!({
            "name": "factory-a",
            "read_folders": ["Shared"],
            "write_folders": ["Factories / A"],
            "can_delete": false
        })),
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);
    let secret_a = key_a["key"].as_str().unwrap().to_string();

    let (status, key_ab) = send_json(
        &app,
        "POST",
        "/brain/keys",
        Some(admin_token),
        Some("person"),
        Some(json!({
            "name": "factory-ab",
            "write_folders": ["Factories / AB"],
            "can_delete": true
        })),
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);
    let secret_ab = key_ab["key"].as_str().unwrap().to_string();

    // 4. Factory key cannot access /brain/keys or /api/library (403)
    let (status, _) = send_json(&app, "GET", "/brain/keys", Some(&secret_a), None, None).await;
    assert_eq!(status, StatusCode::FORBIDDEN);
    let (status, _) = send_json(&app, "GET", "/api/library", Some(&secret_a), None, None).await;
    assert_eq!(status, StatusCode::FORBIDDEN);

    // 5. Factory A uploads a note with English + Hebrew via MCP
    let (status, up_a) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        Some("factory=A; job=j1; agent=builder"),
        Some(json!({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {
                "name": "upload",
                "arguments": {
                    "filename": "notes.md",
                    "folder": "Factories / A / sub",
                    "content": "Deployment timed out after 30s.\nבדיקת חיפוש בעברית עובדת מיידית.\n"
                }
            }
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let doc_a = &up_a["result"]["structuredContent"];
    let doc_a_id = doc_a["document_id"].as_str().unwrap().to_string();
    assert_eq!(doc_a["version"], "v1");
    assert_eq!(doc_a["written_by"]["factory"], "A");
    assert_eq!(doc_a["written_by"]["agent"], "builder");

    // 6. Factory AB uploads a secret doc in Factories / AB
    let (status, up_ab) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_ab),
        Some("factory=AB; job=j2; agent=scout"),
        Some(json!({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {
                "name": "upload",
                "arguments": {
                    "filename": "secret.txt",
                    "folder": "Factories / AB",
                    "content": "Top secret AB token: SECRET_AB_999\n"
                }
            }
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let doc_ab_id = up_ab["result"]["structuredContent"]["document_id"]
        .as_str()
        .unwrap()
        .to_string();

    // 7. Factory A searches with regex & Hebrew: finds own doc, NEVER sees Factories / AB
    let (_, search_hebrew) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
                "name": "search",
                "arguments": { "query": "בעברית" }
            }
        })),
    )
    .await;
    let matches = search_hebrew["result"]["structuredContent"]["matches"]
        .as_array()
        .unwrap();
    assert_eq!(matches.len(), 1);
    assert_eq!(matches[0]["document_id"], doc_a_id);

    let (_, search_leak) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": {
                "name": "search",
                "arguments": { "query": "SECRET_AB_999" }
            }
        })),
    )
    .await;
    assert_eq!(
        search_leak["result"]["structuredContent"]["matches"]
            .as_array()
            .unwrap()
            .len(),
        0
    );

    // 8. Factory A trying to read AB's doc by ID gets "not found"
    let (_, read_ab) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({
            "jsonrpc": "2.0",
            "id": 5,
            "method": "tools/call",
            "params": {
                "name": "read_text",
                "arguments": { "document_id": doc_ab_id }
            }
        })),
    )
    .await;
    assert_eq!(read_ab["result"]["isError"], true);
    assert!(read_ab["result"]["content"][0]["text"]
        .as_str()
        .unwrap()
        .contains("not found"));

    // 9. Optimistic version locking on edit_text
    let (_, edit_ok) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({
            "jsonrpc": "2.0",
            "id": 6,
            "method": "tools/call",
            "params": {
                "name": "edit_text",
                "arguments": {
                    "document_id": doc_a_id,
                    "content": "Updated to v2 with timeout=60s\n",
                    "expected_version": "v1"
                }
            }
        })),
    )
    .await;
    assert_eq!(edit_ok["result"]["structuredContent"]["version"], "v2");

    // Stale v1 edit fails cleanly
    let (_, edit_conflict) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({
            "jsonrpc": "2.0",
            "id": 7,
            "method": "tools/call",
            "params": {
                "name": "edit_text",
                "arguments": {
                    "document_id": doc_a_id,
                    "content": "Stale write",
                    "expected_version": "v1"
                }
            }
        })),
    )
    .await;
    assert_eq!(edit_conflict["result"]["isError"], true);
    assert!(edit_conflict["result"]["content"][0]["text"]
        .as_str()
        .unwrap()
        .contains("Expected v1, found v2"));

    // 10. Revoking key A immediately blocks it (401)
    let (status, _) = send_json(
        &app,
        "DELETE",
        "/brain/keys/factory-a",
        Some(admin_token),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, _) = send_json(
        &app,
        "POST",
        "/mcp",
        Some(&secret_a),
        None,
        Some(json!({"jsonrpc":"2.0","id":8,"method":"ping"})),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn frontend_http_wire_contracts_and_grep_command_parsing() {
    let dir = tempdir().unwrap();
    let lib = Arc::new(Library::open(dir.path(), false, None).unwrap());
    let app = build_router(AppState { library: lib }, None);

    // Upload via /api/upload
    let (status, doc) = send_json(
        &app,
        "POST",
        "/api/upload",
        None,
        None,
        Some(json!({
            "filename": "guide.md",
            "folder": "Docs / Rust",
            "group": "architecture",
            "content": "Line one: Ripgrep engine\nLine two: exact match here\n"
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let doc_id = doc["document_id"].as_str().unwrap().to_string();
    assert_eq!(doc["groups"], json!(["architecture"]));

    // /api/library matches frontend Library contract
    let (status, library) = send_json(&app, "GET", "/api/library", None, None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(library["total"], 1);
    assert_eq!(library["has_more"], false);
    assert_eq!(library["processing"], false);
    assert_eq!(library["groups"], json!(["architecture"]));
    assert_eq!(library["folders"]["Docs / Rust"], 1);

    // /api/document matches frontend Detail contract
    let (status, detail) = send_json(
        &app,
        "GET",
        &format!("/api/document?id={doc_id}"),
        None,
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(detail["current_version"], "v1");
    assert_eq!(detail["evidence"].as_array().unwrap().len(), 1);
    assert_eq!(detail["versions"].as_array().unwrap().len(), 1);

    // /api/search handles legacy SearchBar `grep -Fiw -e '...'` command syntax
    let (status, search) = send_json(
        &app,
        "POST",
        "/api/search",
        None,
        None,
        Some(json!({ "query": "grep -Fiw -e 'ripgrep'", "mode": "grep" })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(search["status"], "ok");
    let matches = search["matches"].as_array().unwrap();
    assert_eq!(matches.len(), 1);
    assert_eq!(matches[0]["document_id"], doc_id);
    assert_eq!(matches[0]["evidence"][0]["basis"], "grep");

    // /api/delete-folder removes all docs in the folder
    let (status, del) = send_json(
        &app,
        "POST",
        "/api/delete-folder",
        None,
        None,
        Some(json!({ "folder": "Docs / Rust" })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(del["removed_documents"], 1);
}


#[tokio::test]
async fn original_of_a_hebrew_name_and_an_upload_over_two_mebibytes() {
    let dir = tempdir().unwrap();
    let admin_token = "sbk_admin_test_token";
    let lib = Arc::new(Library::open(dir.path(), true, Some(admin_token.into())).unwrap());
    let app = build_router(AppState { library: lib }, None);

    // A Hebrew file name makes a valid Content-Disposition header; a quote in a name is stored as `_`.
    let (status, doc) = send_json(
        &app,
        "POST",
        "/api/upload",
        Some(admin_token),
        Some("person"),
        Some(json!({"filename": "הערות \"x\".md", "folder": "F", "content": "# הערות\n- שורה\n"})),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{doc}");
    let id = doc["document_id"].as_str().unwrap().to_string();
    assert_eq!(doc["filename"], "הערות _x_.md");
    for action in ["original", "download"] {
        let req = Request::builder()
            .uri(format!("/api/{action}?id={id}&version=v1"))
            .header(header::AUTHORIZATION, format!("Bearer {admin_token}"))
            .body(Body::empty())
            .unwrap();
        let resp = app.clone().oneshot(req).await.unwrap();
        assert_eq!(resp.status(), StatusCode::OK);
        let disp = resp.headers()[header::CONTENT_DISPOSITION].to_str().unwrap().to_string();
        assert!(disp.contains("filename=\"_____ _x_.md\""), "{disp}");
        assert!(disp.contains("filename*=UTF-8''%D7%94%D7%A2%D7%A8%D7%95%D7%AA%20_x_.md"), "{disp}");
        let bytes = axum::body::to_bytes(resp.into_body(), 1024).await.unwrap();
        assert_eq!(std::str::from_utf8(&bytes).unwrap(), "# הערות\n- שורה\n");
    }

    // A 3 MiB file as base64 in JSON (about 4 MiB of body) is taken, not refused with 413.
    let big = "a".repeat(3 * 1024 * 1024);
    use base64::Engine;
    let (status, body) = send_json(
        &app,
        "POST",
        "/api/upload",
        Some(admin_token),
        Some("person"),
        Some(json!({"filename": "big.txt", "folder": "F", "content_base64": base64::engine::general_purpose::STANDARD.encode(&big)})),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
}
