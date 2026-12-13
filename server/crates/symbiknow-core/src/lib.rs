pub mod auth;
pub mod brain_check;
pub mod db;
pub mod error;
pub mod extract;
pub mod search;
pub mod skills;
pub mod storage;
pub mod types;

use crate::auth::{constant_time_eq, normalize_folder};
use crate::db::MetaDb;
use crate::error::{Error, Result};
use crate::extract::{extract, guess_mime};
use crate::search::grep_documents;
use crate::storage::OcflStorage;
use crate::types::{
    BrainKey, CreatedKey, DocumentRecord, OrgHistoryEntry, Principal, Revisions, SearchOptions,
    SearchResult, VersionInfo,
};
use fs2::FileExt;
use std::collections::BTreeMap;
use std::fs::{self, File, OpenOptions};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use uuid::Uuid;

pub struct Library {
    data_dir: PathBuf,
    text_dir: PathBuf,
    _lock_file: File,
    write_lock: Mutex<()>,
    storage: OcflStorage,
    db: MetaDb,
    brain_mode: bool,
    admin_token: Option<String>,
}

impl Library {
    pub fn open(
        data_dir: &Path,
        brain_mode: bool,
        admin_token: Option<String>,
    ) -> Result<Self> {
        fs::create_dir_all(data_dir)?;
        let data_dir = fs::canonicalize(data_dir)?;
        let lock_path = data_dir.join(".lock");
        let lock_file = OpenOptions::new()
            .create(true)
            .read(true)
            .write(true)
            .open(&lock_path)?;
        lock_file.try_lock_exclusive().map_err(|_| {
            Error::Locked(format!(
                "Another Symbiknow process already owns {}",
                data_dir.display()
            ))
        })?;

        let text_dir = data_dir.join("text");
        fs::create_dir_all(&text_dir)?;

        let storage = OcflStorage::open(&data_dir)?;
        let db = MetaDb::open(&data_dir.join("meta.db"))?;

        Ok(Self {
            data_dir,
            text_dir,
            _lock_file: lock_file,
            write_lock: Mutex::new(()),
            storage,
            db,
            brain_mode,
            admin_token,
        })
    }

    pub fn data_dir(&self) -> &Path {
        &self.data_dir
    }

    pub fn brain_mode(&self) -> bool {
        self.brain_mode
    }

    pub fn resolve_principal(
        &self,
        bearer_token: Option<&str>,
        actor_header: Option<&str>,
    ) -> Result<Option<Principal>> {
        if !self.brain_mode {
            return Ok(Some(Principal::admin(actor_header.map(str::to_string))));
        }
        let Some(token) = bearer_token.map(str::trim).filter(|s| !s.is_empty()) else {
            return Ok(None);
        };
        if let Some(admin_tok) = &self.admin_token {
            if constant_time_eq(token, admin_tok) {
                return Ok(Some(Principal::admin(actor_header.map(str::to_string))));
            }
        }
        if let Some(key) = self.db.lookup_active_key(token)? {
            return Ok(Some(Principal {
                key: key.name,
                admin: false,
                read_folders: key.read_folders,
                write_folders: key.write_folders,
                can_delete: key.can_delete,
                actor: actor_header.map(str::to_string),
            }));
        }
        Ok(None)
    }

    // --- Documents ------------------------------------------------------------------

    #[allow(clippy::too_many_arguments)]
    pub fn upload(
        &self,
        principal: &Principal,
        document_id: Option<&str>,
        filename: &str,
        bytes: &[u8],
        mime_type: Option<&str>,
        folder: Option<&str>,
        group_name: Option<&str>,
        description: Option<String>,
        expected_version: Option<&str>,
    ) -> Result<DocumentRecord> {
        let _guard = self.write_lock.lock().unwrap();

        let existing = match document_id {
            Some(id) => self.db.get_document(id)?,
            None => None,
        };

        let target_folder = match (folder, &existing) {
            (Some(f), _) => normalize_folder(f)?,
            (None, Some(doc)) => doc.folder.clone(),
            (None, None) => String::new(),
        };
        let target_group = match (group_name, &existing) {
            (Some(g), _) => g.trim().to_string(),
            (None, Some(doc)) => doc.group_name.clone(),
            (None, None) => String::new(),
        };

        if !principal.can_write_folder(&target_folder) {
            if existing.is_none() && target_folder.is_empty() {
                return Err(Error::Forbidden(
                    "New files must be uploaded into a writable folder".into(),
                ));
            }
            return Err(Error::Forbidden(format!(
                "Key '{}' cannot write to folder '{}'",
                principal.key, target_folder
            )));
        }
        if let Some(prev) = &existing {
            if !principal.can_write_folder(&prev.folder) {
                return Err(Error::NotFound(format!(
                    "Document not found: {}",
                    prev.document_id
                )));
            }
        }

        let doc_id = document_id
            .map(str::to_string)
            .unwrap_or_else(|| Uuid::new_v4().to_string());
        let mime = guess_mime(filename, mime_type);
        let written_by = if self.brain_mode {
            Some(principal.written_by())
        } else {
            None
        };

        let meta = self.storage.commit_version(
            &doc_id,
            filename,
            &mime,
            bytes,
            description.clone(),
            written_by.clone(),
            expected_version,
        )?;

        let extracted = extract(&meta.filename, &meta.mime_type, bytes, description.as_deref());
        self.write_text_mirror(&doc_id, &extracted.text)?;

        let created_at = existing
            .as_ref()
            .map(|d| d.created_at.clone())
            .unwrap_or_else(|| meta.created_at.clone());

        let record = DocumentRecord {
            document_id: doc_id,
            version: meta.version,
            filename: meta.filename,
            mime_type: meta.mime_type,
            size_bytes: meta.size_bytes,
            sha256: meta.sha256,
            status: extracted.status.to_string(),
            description,
            folder: target_folder,
            group_name: target_group,
            written_by,
            created_at,
            updated_at: meta.created_at,
            page_offsets: extracted.page_offsets,
        };
        self.db.upsert_document(&record)?;
        Ok(record)
    }

    pub fn edit_text(
        &self,
        principal: &Principal,
        document_id: &str,
        content: &str,
        expected_version: &str,
    ) -> Result<DocumentRecord> {
        let doc = self.require_readable_doc(principal, document_id)?;
        if !principal.can_write_folder(&doc.folder) {
            return Err(Error::Forbidden(format!(
                "Key '{}' cannot write to folder '{}'",
                principal.key, doc.folder
            )));
        }
        self.upload(
            principal,
            Some(document_id),
            &doc.filename,
            content.as_bytes(),
            Some(&doc.mime_type),
            Some(&doc.folder),
            Some(&doc.group_name),
            doc.description,
            Some(expected_version),
        )
    }

    pub fn describe(
        &self,
        principal: &Principal,
        document_id: &str,
        description: &str,
        expected_version: Option<&str>,
    ) -> Result<DocumentRecord> {
        let doc = self.require_readable_doc(principal, document_id)?;
        if !principal.can_write_folder(&doc.folder) {
            return Err(Error::Forbidden(format!(
                "Key '{}' cannot write to folder '{}'",
                principal.key, doc.folder
            )));
        }
        let (_, bytes) = self.storage.read_original_bytes(document_id, None)?;
        let exp = expected_version.unwrap_or(&doc.version);
        self.upload(
            principal,
            Some(document_id),
            &doc.filename,
            &bytes,
            Some(&doc.mime_type),
            Some(&doc.folder),
            Some(&doc.group_name),
            Some(description.trim().to_string()),
            Some(exp),
        )
    }

    pub fn remove_file(
        &self,
        principal: &Principal,
        document_id: &str,
        expected_version: &str,
    ) -> Result<()> {
        let _guard = self.write_lock.lock().unwrap();
        let doc = self.require_readable_doc(principal, document_id)?;
        if !principal.admin && (!principal.can_delete || !principal.can_write_folder(&doc.folder)) {
            return Err(Error::Forbidden(format!(
                "Key '{}' is not permitted to delete documents",
                principal.key
            )));
        }
        self.storage.purge_document(document_id, expected_version)?;
        let _ = fs::remove_file(self.text_dir.join(format!("{document_id}.txt")));
        self.db.delete_document(document_id)?;
        Ok(())
    }

    pub fn remove_folder(&self, principal: &Principal, folder: &str) -> Result<usize> {
        let norm = normalize_folder(folder)?;
        if norm.is_empty() {
            return Err(Error::InvalidInput("Specify a folder path to delete".into()));
        }
        if !principal.admin && (!principal.can_delete || !principal.can_write_folder(&norm)) {
            return Err(Error::Forbidden(format!(
                "Key '{}' is not permitted to delete folder '{}'",
                principal.key, norm
            )));
        }
        let _guard = self.write_lock.lock().unwrap();
        let docs = self.db.list_documents(principal, Some(&norm), None)?;
        let mut removed = 0usize;
        for doc in docs {
            self.storage.purge_document(&doc.document_id, &doc.version)?;
            let _ = fs::remove_file(self.text_dir.join(format!("{}.txt", doc.document_id)));
            self.db.delete_document(&doc.document_id)?;
            removed += 1;
        }
        Ok(removed)
    }

    pub fn get_document(
        &self,
        principal: &Principal,
        document_id: &str,
    ) -> Result<DocumentRecord> {
        self.require_readable_doc(principal, document_id)
    }

    pub fn read_text(
        &self,
        principal: &Principal,
        document_id: &str,
        start_line: Option<usize>,
        end_line: Option<usize>,
    ) -> Result<(DocumentRecord, String, usize)> {
        let doc = self.require_readable_doc(principal, document_id)?;
        let path = self.text_dir.join(format!("{document_id}.txt"));
        let full = if path.exists() {
            fs::read_to_string(&path)?
        } else {
            String::new()
        };
        let all_lines: Vec<&str> = full.lines().collect();
        let total_lines = all_lines.len();
        let start = start_line.unwrap_or(1).max(1);
        let end = end_line.unwrap_or(total_lines).min(total_lines);
        let slice = if start > total_lines || total_lines == 0 {
            String::new()
        } else {
            all_lines[start - 1..end].join("\n")
        };
        Ok((doc, slice, total_lines))
    }

    pub fn download(
        &self,
        principal: &Principal,
        document_id: &str,
        version: Option<&str>,
    ) -> Result<(DocumentRecord, Vec<u8>)> {
        let doc = self.require_readable_doc(principal, document_id)?;
        let (meta, bytes) = self.storage.read_original_bytes(document_id, version)?;
        let mut out_doc = doc;
        out_doc.version = meta.version;
        out_doc.filename = meta.filename;
        out_doc.mime_type = meta.mime_type;
        out_doc.size_bytes = meta.size_bytes;
        out_doc.sha256 = meta.sha256;
        out_doc.written_by = meta.written_by;
        Ok((out_doc, bytes))
    }

    pub fn version_history(
        &self,
        principal: &Principal,
        document_id: &str,
    ) -> Result<Vec<VersionInfo>> {
        let _ = self.require_readable_doc(principal, document_id)?;
        self.storage.version_history(document_id)
    }

    pub fn list_documents(
        &self,
        principal: &Principal,
        folder: Option<&str>,
        group: Option<&str>,
    ) -> Result<Vec<DocumentRecord>> {
        let norm_folder = match folder {
            Some(f) if !f.trim().is_empty() => Some(normalize_folder(f)?),
            _ => None,
        };
        self.db
            .list_documents(principal, norm_folder.as_deref(), group)
    }

    pub fn organize(
        &self,
        principal: &Principal,
        document_id: &str,
        folder: Option<&str>,
        group: Option<&str>,
    ) -> Result<DocumentRecord> {
        let _guard = self.write_lock.lock().unwrap();
        let doc = self.require_readable_doc(principal, document_id)?;
        let new_folder = match folder {
            Some(f) => normalize_folder(f)?,
            None => doc.folder.clone(),
        };
        let new_group = match group {
            Some(g) => g.trim().to_string(),
            None => doc.group_name.clone(),
        };
        if !principal.can_write_folder(&doc.folder) || !principal.can_write_folder(&new_folder) {
            return Err(Error::Forbidden(format!(
                "Key '{}' cannot move documents between '{}' and '{}'",
                principal.key, doc.folder, new_folder
            )));
        }
        let wb = if self.brain_mode {
            Some(principal.written_by())
        } else {
            None
        };
        self.db
            .update_organization(document_id, &new_folder, &new_group, wb.as_ref())
    }

    pub fn organization_history(
        &self,
        principal: &Principal,
        document_id: &str,
        limit: usize,
    ) -> Result<Vec<OrgHistoryEntry>> {
        let _ = self.require_readable_doc(principal, document_id)?;
        self.db.organization_history(document_id, limit.clamp(1, 200))
    }

    pub fn taxonomy(
        &self,
        principal: &Principal,
    ) -> Result<(BTreeMap<String, usize>, BTreeMap<String, usize>)> {
        self.db.taxonomy(principal)
    }

    pub fn search(
        &self,
        principal: &Principal,
        options: &SearchOptions,
    ) -> Result<SearchResult> {
        let norm_folder = match options.folder.as_deref() {
            Some(f) if !f.trim().is_empty() => Some(normalize_folder(f)?),
            _ => None,
        };
        let docs =
            self.db
                .list_documents(principal, norm_folder.as_deref(), options.group.as_deref())?;
        grep_documents(&self.text_dir, &docs, options)
    }

    pub fn check_brain(
        &self,
        principal: &Principal,
        root_folder: Option<&str>,
    ) -> Result<brain_check::BrainCheckReport> {
        let norm_root = match root_folder {
            Some(f) if !f.trim().is_empty() => Some(normalize_folder(f)?),
            _ => None,
        };
        let docs = self.db.list_documents(principal, norm_root.as_deref(), None)?;
        let today = chrono::Utc::now().date_naive();
        Ok(brain_check::check_brain(
            &self.text_dir,
            &docs,
            norm_root.as_deref(),
            today,
        ))
    }

    pub fn lookup_rules(
        &self,
        principal: &Principal,
        target_path: &str,
        root_folder: Option<&str>,
    ) -> Result<Vec<brain_check::RuleMatch>> {
        let norm_root = match root_folder {
            Some(f) if !f.trim().is_empty() => Some(normalize_folder(f)?),
            _ => None,
        };
        let docs = self.db.list_documents(principal, norm_root.as_deref(), None)?;
        Ok(brain_check::lookup_rules(
            &self.text_dir,
            &docs,
            target_path,
            norm_root.as_deref(),
        ))
    }

    pub fn revisions(&self) -> Result<Revisions> {
        self.db.revisions()
    }

    // --- Brain keys (admin only) ----------------------------------------------------

    pub fn create_key(
        &self,
        name: &str,
        read_folders: Option<Vec<String>>,
        write_folders: Option<Vec<String>>,
        can_delete: bool,
    ) -> Result<CreatedKey> {
        self.db
            .create_key(name, read_folders, write_folders, can_delete)
    }

    pub fn list_keys(&self) -> Result<Vec<BrainKey>> {
        self.db.list_keys()
    }

    pub fn revoke_key(&self, name: &str) -> Result<BrainKey> {
        self.db.revoke_key(name)
    }

    // --- Helpers --------------------------------------------------------------------

    fn require_readable_doc(
        &self,
        principal: &Principal,
        document_id: &str,
    ) -> Result<DocumentRecord> {
        let doc = self
            .db
            .get_document(document_id)?
            .ok_or_else(|| Error::NotFound(format!("Document not found: {document_id}")))?;
        if !principal.can_read_folder(&doc.folder) {
            return Err(Error::NotFound(format!(
                "Document not found: {document_id}"
            )));
        }
        Ok(doc)
    }

    fn write_text_mirror(&self, document_id: &str, text: &str) -> Result<()> {
        let target = self.text_dir.join(format!("{document_id}.txt"));
        let tmp = self.text_dir.join(format!(".{document_id}.{}.tmp", Uuid::new_v4()));
        fs::write(&tmp, text)?;
        fs::rename(&tmp, &target)?;
        Ok(())
    }
}
