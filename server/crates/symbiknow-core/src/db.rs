use crate::auth::{clean_scope_folders, generate_secret, sha256_hex, validate_key_name, SECRET_PREFIX};
use crate::error::{Error, Result};
use crate::types::{
    BrainKey, CreatedKey, DocumentRecord, OrgHistoryEntry, PageOffset, Principal, Revisions,
    WrittenBy,
};
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use uuid::Uuid;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
    document_id TEXT PRIMARY KEY,
    version TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    sha256 TEXT NOT NULL,
    status TEXT NOT NULL,
    description TEXT,
    folder TEXT NOT NULL DEFAULT '',
    group_name TEXT NOT NULL DEFAULT '',
    written_by_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    page_offsets_json TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_documents_folder ON documents(folder);
CREATE INDEX IF NOT EXISTS idx_documents_group ON documents(group_name);
CREATE INDEX IF NOT EXISTS idx_documents_sha256 ON documents(sha256);

CREATE TABLE IF NOT EXISTS organization_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id TEXT NOT NULL,
    old_folder TEXT NOT NULL,
    new_folder TEXT NOT NULL,
    old_group TEXT NOT NULL,
    new_group TEXT NOT NULL,
    written_by_json TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_org_history_doc ON organization_history(document_id, id DESC);

CREATE TABLE IF NOT EXISTS brain_keys (
    name TEXT PRIMARY KEY,
    hash TEXT NOT NULL UNIQUE,
    read_folders TEXT NOT NULL,
    write_folders TEXT NOT NULL,
    can_delete INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    revoked_at TEXT
);
"#;

pub struct MetaDb {
    path: PathBuf,
    conn: Mutex<Connection>,
}

impl MetaDb {
    pub fn open(path: &Path) -> Result<Self> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let conn = Connection::open(path)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "synchronous", "NORMAL")?;
        conn.pragma_update(None, "busy_timeout", 15000)?;
        conn.execute_batch(SCHEMA)?;

        // Ensure library_id and revision counters exist
        let lib_id: Option<String> = conn
            .query_row(
                "SELECT value FROM meta WHERE key = 'library_id'",
                [],
                |r| r.get(0),
            )
            .optional()?;
        if lib_id.is_none() {
            conn.execute(
                "INSERT INTO meta(key, value) VALUES ('library_id', ?1)",
                params![Uuid::new_v4().to_string()],
            )?;
        }
        for key in ["index_revision", "organization_revision", "manual_revision"] {
            conn.execute(
                "INSERT OR IGNORE INTO meta(key, value) VALUES (?1, '0')",
                params![key],
            )?;
        }

        Ok(Self {
            path: path.to_path_buf(),
            conn: Mutex::new(conn),
        })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    fn bump_revision_locked(conn: &Connection, key: &str) -> Result<i64> {
        conn.execute(
            "UPDATE meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = ?1",
            params![key],
        )?;
        let val: String = conn.query_row(
            "SELECT value FROM meta WHERE key = ?1",
            params![key],
            |r| r.get(0),
        )?;
        Ok(val.parse().unwrap_or(0))
    }

    pub fn revisions(&self) -> Result<Revisions> {
        let conn = self.conn.lock().unwrap();
        let get = |k: &str| -> Result<String> {
            Ok(conn.query_row("SELECT value FROM meta WHERE key = ?1", params![k], |r| {
                r.get(0)
            })?)
        };
        Ok(Revisions {
            library_id: get("library_id")?,
            index_revision: get("index_revision")?.parse().unwrap_or(0),
            organization_revision: get("organization_revision")?.parse().unwrap_or(0),
            manual_revision: get("manual_revision")?.parse().unwrap_or(0),
        })
    }

    pub fn upsert_document(&self, doc: &DocumentRecord) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        let wb_json = doc
            .written_by
            .as_ref()
            .map(serde_json::to_string)
            .transpose()
            .map_err(|e| Error::Storage(e.to_string()))?;
        let pages_json = serde_json::to_string(&doc.page_offsets)
            .map_err(|e| Error::Storage(e.to_string()))?;
        conn.execute(
            "INSERT INTO documents (
                document_id, version, filename, mime_type, size_bytes, sha256,
                status, description, folder, group_name, written_by_json,
                created_at, updated_at, page_offsets_json
             ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
             ON CONFLICT(document_id) DO UPDATE SET
                version = excluded.version,
                filename = excluded.filename,
                mime_type = excluded.mime_type,
                size_bytes = excluded.size_bytes,
                sha256 = excluded.sha256,
                status = excluded.status,
                description = excluded.description,
                folder = excluded.folder,
                group_name = excluded.group_name,
                written_by_json = excluded.written_by_json,
                updated_at = excluded.updated_at,
                page_offsets_json = excluded.page_offsets_json",
            params![
                doc.document_id,
                doc.version,
                doc.filename,
                doc.mime_type,
                doc.size_bytes as i64,
                doc.sha256,
                doc.status,
                doc.description,
                doc.folder,
                doc.group_name,
                wb_json,
                doc.created_at,
                doc.updated_at,
                pages_json,
            ],
        )?;
        Self::bump_revision_locked(&conn, "index_revision")?;
        Ok(())
    }

    pub fn get_document(&self, document_id: &str) -> Result<Option<DocumentRecord>> {
        let conn = self.conn.lock().unwrap();
        conn.query_row(
            "SELECT document_id, version, filename, mime_type, size_bytes, sha256,
                    status, description, folder, group_name, written_by_json,
                    created_at, updated_at, page_offsets_json
             FROM documents WHERE document_id = ?1",
            params![document_id],
            row_to_doc,
        )
        .optional()
        .map_err(Error::from)
    }

    pub fn delete_document(&self, document_id: &str) -> Result<bool> {
        let conn = self.conn.lock().unwrap();
        let n = conn.execute(
            "DELETE FROM documents WHERE document_id = ?1",
            params![document_id],
        )?;
        if n > 0 {
            Self::bump_revision_locked(&conn, "index_revision")?;
            Self::bump_revision_locked(&conn, "organization_revision")?;
        }
        Ok(n > 0)
    }

    pub fn list_documents(
        &self,
        principal: &Principal,
        folder: Option<&str>,
        group: Option<&str>,
    ) -> Result<Vec<DocumentRecord>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT document_id, version, filename, mime_type, size_bytes, sha256,
                    status, description, folder, group_name, written_by_json,
                    created_at, updated_at, page_offsets_json
             FROM documents
             ORDER BY updated_at DESC, document_id ASC",
        )?;
        let rows = stmt.query_map([], row_to_doc)?;
        let mut out = Vec::new();
        for row in rows {
            let doc = row?;
            if !principal.can_read_folder(&doc.folder) {
                continue;
            }
            if let Some(f) = folder {
                if !f.is_empty()
                    && doc.folder != f
                    && !doc.folder.starts_with(&format!("{f} / "))
                {
                    continue;
                }
            }
            if let Some(g) = group {
                if !g.is_empty() && doc.group_name != g {
                    continue;
                }
            }
            out.push(doc);
        }
        Ok(out)
    }

    pub fn update_organization(
        &self,
        document_id: &str,
        new_folder: &str,
        new_group: &str,
        written_by: Option<&WrittenBy>,
    ) -> Result<DocumentRecord> {
        let conn = self.conn.lock().unwrap();
        let mut doc = conn
            .query_row(
                "SELECT document_id, version, filename, mime_type, size_bytes, sha256,
                        status, description, folder, group_name, written_by_json,
                        created_at, updated_at, page_offsets_json
                 FROM documents WHERE document_id = ?1",
                params![document_id],
                row_to_doc,
            )
            .optional()?
            .ok_or_else(|| Error::NotFound(format!("Document not found: {document_id}")))?;

        let now = Utc::now().to_rfc3339();
        let wb_json = written_by
            .map(serde_json::to_string)
            .transpose()
            .map_err(|e| Error::Storage(e.to_string()))?;

        conn.execute(
            "INSERT INTO organization_history(
                document_id, old_folder, new_folder, old_group, new_group, written_by_json, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                document_id,
                doc.folder,
                new_folder,
                doc.group_name,
                new_group,
                wb_json,
                now,
            ],
        )?;
        conn.execute(
            "UPDATE documents SET folder = ?1, group_name = ?2, updated_at = ?3 WHERE document_id = ?4",
            params![new_folder, new_group, now, document_id],
        )?;
        Self::bump_revision_locked(&conn, "organization_revision")?;
        Self::bump_revision_locked(&conn, "manual_revision")?;

        doc.folder = new_folder.to_string();
        doc.group_name = new_group.to_string();
        doc.updated_at = now;
        Ok(doc)
    }

    pub fn organization_history(
        &self,
        document_id: &str,
        limit: usize,
    ) -> Result<Vec<OrgHistoryEntry>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, document_id, old_folder, new_folder, old_group, new_group, written_by_json, created_at
             FROM organization_history
             WHERE document_id = ?1
             ORDER BY id DESC
             LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![document_id, limit as i64], |r| {
            let wb_str: Option<String> = r.get(6)?;
            let written_by = wb_str
                .as_deref()
                .and_then(|s| serde_json::from_str::<WrittenBy>(s).ok());
            Ok(OrgHistoryEntry {
                id: r.get(0)?,
                document_id: r.get(1)?,
                old_folder: r.get(2)?,
                new_folder: r.get(3)?,
                old_group: r.get(4)?,
                new_group: r.get(5)?,
                written_by,
                created_at: r.get(7)?,
            })
        })?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row?);
        }
        Ok(out)
    }

    pub fn taxonomy(
        &self,
        principal: &Principal,
    ) -> Result<(BTreeMap<String, usize>, BTreeMap<String, usize>)> {
        let docs = self.list_documents(principal, None, None)?;
        let mut folders: BTreeMap<String, usize> = BTreeMap::new();
        let mut groups: BTreeMap<String, usize> = BTreeMap::new();
        for d in docs {
            if !d.folder.is_empty() {
                *folders.entry(d.folder).or_insert(0) += 1;
            }
            if !d.group_name.is_empty() {
                *groups.entry(d.group_name).or_insert(0) += 1;
            }
        }
        Ok((folders, groups))
    }

    // --- Brain keys ------------------------------------------------------------------

    pub fn create_key(
        &self,
        name: &str,
        read_folders: Option<Vec<String>>,
        write_folders: Option<Vec<String>>,
        can_delete: bool,
    ) -> Result<CreatedKey> {
        validate_key_name(name)?;
        let reads = clean_scope_folders(read_folders, "read_folders")?;
        let writes = clean_scope_folders(write_folders, "write_folders")?;
        let secret = generate_secret(SECRET_PREFIX);
        let hash = sha256_hex(&secret);
        let created_at = Utc::now().to_rfc3339();

        let conn = self.conn.lock().unwrap();
        let res = conn.execute(
            "INSERT INTO brain_keys(name, hash, read_folders, write_folders, can_delete, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                name,
                hash,
                serde_json::to_string(&reads).unwrap(),
                serde_json::to_string(&writes).unwrap(),
                if can_delete { 1i64 } else { 0i64 },
                created_at,
            ],
        );
        match res {
            Ok(_) => Ok(CreatedKey {
                name: name.to_string(),
                key: secret,
                read_folders: reads,
                write_folders: writes,
                can_delete,
                created_at,
            }),
            Err(rusqlite::Error::SqliteFailure(err, _))
                if err.extended_code == rusqlite::ffi::SQLITE_CONSTRAINT_PRIMARYKEY
                    || err.extended_code == rusqlite::ffi::SQLITE_CONSTRAINT_UNIQUE =>
            {
                Err(Error::AlreadyExists(format!(
                    "A key named '{name}' already exists (revoked names stay reserved)"
                )))
            }
            Err(e) => Err(Error::Db(e)),
        }
    }

    pub fn list_keys(&self) -> Result<Vec<BrainKey>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT name, read_folders, write_folders, can_delete, created_at, revoked_at
             FROM brain_keys ORDER BY created_at DESC, name ASC",
        )?;
        let rows = stmt.query_map([], row_to_key)?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn revoke_key(&self, name: &str) -> Result<BrainKey> {
        let conn = self.conn.lock().unwrap();
        let existing: Option<BrainKey> = conn
            .query_row(
                "SELECT name, read_folders, write_folders, can_delete, created_at, revoked_at
                 FROM brain_keys WHERE name = ?1",
                params![name],
                row_to_key,
            )
            .optional()?;
        let Some(mut key) = existing else {
            return Err(Error::NotFound(format!("No key named '{name}'")));
        };
        if key.revoked_at.is_none() {
            let now = Utc::now().to_rfc3339();
            conn.execute(
                "UPDATE brain_keys SET revoked_at = ?1 WHERE name = ?2",
                params![now, name],
            )?;
            key.revoked_at = Some(now);
        }
        Ok(key)
    }

    pub fn lookup_active_key(&self, secret: &str) -> Result<Option<BrainKey>> {
        let hash = sha256_hex(secret);
        let conn = self.conn.lock().unwrap();
        conn.query_row(
            "SELECT name, read_folders, write_folders, can_delete, created_at, revoked_at
             FROM brain_keys WHERE hash = ?1 AND revoked_at IS NULL",
            params![hash],
            row_to_key,
        )
        .optional()
        .map_err(Error::from)
    }
}

fn row_to_doc(r: &rusqlite::Row<'_>) -> rusqlite::Result<DocumentRecord> {
    let wb_str: Option<String> = r.get(10)?;
    let written_by = wb_str
        .as_deref()
        .and_then(|s| serde_json::from_str::<WrittenBy>(s).ok());
    let pages_str: String = r.get(13)?;
    let page_offsets: Vec<PageOffset> = serde_json::from_str(&pages_str).unwrap_or_default();
    Ok(DocumentRecord {
        document_id: r.get(0)?,
        version: r.get(1)?,
        filename: r.get(2)?,
        mime_type: r.get(3)?,
        size_bytes: r.get::<_, i64>(4)? as u64,
        sha256: r.get(5)?,
        status: r.get(6)?,
        description: r.get(7)?,
        folder: r.get(8)?,
        group_name: r.get(9)?,
        written_by,
        created_at: r.get(11)?,
        updated_at: r.get(12)?,
        page_offsets,
    })
}

fn row_to_key(r: &rusqlite::Row<'_>) -> rusqlite::Result<BrainKey> {
    let rf: String = r.get(1)?;
    let wf: String = r.get(2)?;
    Ok(BrainKey {
        name: r.get(0)?,
        read_folders: serde_json::from_str(&rf).unwrap_or_default(),
        write_folders: serde_json::from_str(&wf).unwrap_or_default(),
        can_delete: r.get::<_, i64>(3)? != 0,
        created_at: r.get(4)?,
        revoked_at: r.get(5)?,
    })
}
