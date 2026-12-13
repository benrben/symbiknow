use std::io::Write;
use symbiknow_core::auth::{covers, normalize_folder, parse_actor};
use symbiknow_core::error::Error;
use symbiknow_core::extract::extract;
use symbiknow_core::types::{Principal, SearchOptions};
use symbiknow_core::Library;
use tempfile::tempdir;

fn zip_with(entries: &[(&str, &str)]) -> Vec<u8> {
    let mut buf = std::io::Cursor::new(Vec::new());
    {
        let mut zw = zip::ZipWriter::new(&mut buf);
        let opts: zip::write::SimpleFileOptions = Default::default();
        for (name, body) in entries {
            zw.start_file(*name, opts).unwrap();
            zw.write_all(body.as_bytes()).unwrap();
        }
        zw.finish().unwrap();
    }
    buf.into_inner()
}

#[test]
fn scope_matching_uses_whole_segments() {
    let roots = vec!["Factories / A".to_string()];
    assert!(covers(&roots, "Factories / A"));
    assert!(covers(&roots, "Factories / A / x"));
    assert!(!covers(&roots, "Factories / AB"));
    assert!(!covers(&roots, "Factories"));
    assert!(!covers(&roots, "")); // Unfiled is admin-only
}

#[test]
fn folder_normalization() {
    assert_eq!(normalize_folder("  Factories/ A //x ").unwrap(), "Factories / A / x");
    assert_eq!(normalize_folder("").unwrap(), "");
    assert!(normalize_folder("a / .. / b").is_err());
}

#[test]
fn actor_header_parsing() {
    let wb = parse_actor(Some("factory=F1; job=J9; agent=writer"));
    assert_eq!(wb.factory.as_deref(), Some("F1"));
    assert_eq!(wb.job.as_deref(), Some("J9"));
    assert_eq!(wb.agent.as_deref(), Some("writer"));
    assert!(!wb.person);
    assert!(parse_actor(Some("person")).person);
}

#[test]
fn docx_and_xlsx_extract_without_ml() {
    let docx = zip_with(&[(
        "word/document.xml",
        r#"<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>Hello</w:t></w:r></w:p><w:p><w:r><w:t>שלום world</w:t></w:r></w:p></w:body></w:document>"#,
    )]);
    let out = extract("a.docx", "", &docx, None);
    assert_eq!(out.status, "indexed");
    assert_eq!(out.text, "Hello\nשלום world\n");

    let xlsx = zip_with(&[
        (
            "xl/sharedStrings.xml",
            r#"<sst><si><t>Name</t></si><si><t>Price</t></si></sst>"#,
        ),
        (
            "xl/worksheets/sheet1.xml",
            r#"<worksheet><sheetData><row><c t="s"><v>0</v></c><c t="s"><v>1</v></c></row><row><c><v>42</v></c></row></sheetData></worksheet>"#,
        ),
    ]);
    let out = extract("b.xlsx", "", &xlsx, None);
    assert_eq!(out.status, "indexed");
    assert_eq!(out.text, "Name\tPrice\n42\n");
}

#[test]
fn images_need_a_description_to_be_searchable() {
    assert_eq!(extract("x.png", "image/png", b"\x89PNG", None).status, "needs_description");
    let described = extract("x.png", "image/png", b"\x89PNG", Some("Architecture diagram"));
    assert_eq!(described.status, "indexed");
    assert!(described.text.contains("Architecture diagram"));
}

#[test]
fn versions_rename_history_regex_and_delete() {
    let dir = tempdir().unwrap();
    let lib = Library::open(dir.path(), false, None).unwrap();
    let admin = Principal::admin(None);

    let v1 = lib
        .upload(&admin, None, "plan.md", b"deploy timed out\n", None, Some("Ops"), None, None, None)
        .unwrap();
    assert_eq!(v1.version, "v1");

    // Rename while updating: the old original must not survive into v2.
    let v2 = lib
        .upload(
            &admin,
            Some(&v1.document_id),
            "plan-v2.md",
            b"deployment timeout raised to 60s\n",
            None,
            None,
            None,
            None,
            Some("v1"),
        )
        .unwrap();
    assert_eq!(v2.version, "v2");
    assert_eq!(v2.filename, "plan-v2.md");
    assert_eq!(v2.folder, "Ops"); // folder is kept when not supplied

    let history = lib.version_history(&admin, &v1.document_id).unwrap();
    let versions: Vec<_> = history.iter().map(|v| v.version.as_str()).collect();
    assert_eq!(versions, vec!["v2", "v1"]);

    // Exact historical bytes are retrievable.
    let (_, old) = lib.download(&admin, &v1.document_id, Some("v1")).unwrap();
    assert_eq!(old, b"deploy timed out\n");

    // Regex alternation finds word-form variants without any model.
    let res = lib
        .search(
            &admin,
            &SearchOptions {
                query: r"deploy(ment)?\s+time(d)?\s*out".into(),
                regex: true,
                ..Default::default()
            },
        )
        .unwrap();
    assert_eq!(res.matches.len(), 1);
    assert_eq!(res.matches[0].version, "v2");

    // Delete needs the current version.
    let stale = lib.remove_file(&admin, &v1.document_id, "v1").unwrap_err();
    assert!(matches!(stale, Error::Conflict(_)));
    lib.remove_file(&admin, &v1.document_id, "v2").unwrap();
    assert!(matches!(
        lib.get_document(&admin, &v1.document_id).unwrap_err(),
        Error::NotFound(_)
    ));
    let res = lib
        .search(&admin, &SearchOptions { query: "timeout".into(), ..Default::default() })
        .unwrap();
    assert!(res.matches.is_empty());
}

#[test]
fn reopening_a_library_keeps_documents() {
    let dir = tempdir().unwrap();
    let id = {
        let lib = Library::open(dir.path(), false, None).unwrap();
        let admin = Principal::admin(None);
        lib.upload(&admin, None, "a.txt", b"persist me\n", None, None, None, None, None)
            .unwrap()
            .document_id
    };
    let lib = Library::open(dir.path(), false, None).unwrap();
    let admin = Principal::admin(None);
    let (doc, text, _) = lib.read_text(&admin, &id, None, None).unwrap();
    assert_eq!(doc.version, "v1");
    assert_eq!(text, "persist me");
}

#[test]
fn project_brain_check_and_lookup_rules() {
    let dir = tempdir().unwrap();
    let lib = Library::open(dir.path(), false, None).unwrap();
    let admin = Principal::admin(None);

    // Valid ADR + INDEX.md
    let adr = "# 0001. Ripgrep only\n\nStatus: Active\nApplies to: server/crates/symbiknow-core/\n\n## Decision\nUse ripgrep.\n\n## Rejected Alternatives\n- **Vectors.** Too much RAM.\n";
    let idx = "# Decisions\n\n- [0001 Ripgrep only](0001-ripgrep.md) — zero-ML search\n";
    lib.upload(&admin, None, "0001-ripgrep.md", adr.as_bytes(), None, Some("Factories / A / decisions"), None, None, None).unwrap();
    lib.upload(&admin, None, "INDEX.md", idx.as_bytes(), None, Some("Factories / A / decisions"), None, None, None).unwrap();

    // Valid experience entry
    let exp = "# Lock order\n\nStatus: Active\nApplies to: server/crates/symbiknow-core/src/*.rs\n\n**Trigger:** Concurrent saves.\n\n**What Broke:** Deadlock.\n\n**Rule:** Always acquire write_lock first.\n";
    let exp_idx = "# Experience\n\n- [Lock order](lock-order.md) — avoid deadlocks\n";
    lib.upload(&admin, None, "lock-order.md", exp.as_bytes(), None, Some("Factories / A / experience"), None, None, None).unwrap();
    lib.upload(&admin, None, "INDEX.md", exp_idx.as_bytes(), None, Some("Factories / A / experience"), None, None, None).unwrap();

    let clean = lib.check_brain(&admin, Some("Factories / A")).unwrap();
    assert!(clean.ok, "unexpected findings: {:?}", clean.findings);
    assert_eq!(clean.errors, 0);

    // lookup_rules matches both ADR (directory prefix) and experience (glob)
    let rules = lib
        .lookup_rules(&admin, "server/crates/symbiknow-core/src/lib.rs", Some("Factories / A"))
        .unwrap();
    assert_eq!(rules.len(), 2);

    // Invalid ADR missing Rejected Alternatives triggers an error
    let bad_adr = "# 0002. Bad ADR\n\nStatus: Active\n\n## Decision\nOops.\n";
    lib.upload(&admin, None, "0002-bad.md", bad_adr.as_bytes(), None, Some("Factories / A / decisions"), None, None, None).unwrap();
    let broken = lib.check_brain(&admin, Some("Factories / A")).unwrap();
    assert!(!broken.ok);
    assert!(broken.errors >= 2); // missing from INDEX.md + missing Rejected Alternatives
}

