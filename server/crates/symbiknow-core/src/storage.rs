use crate::error::{Error, Result};
use crate::types::{VersionInfo, WrittenBy};
use chrono::Utc;
use rocfl::ocfl::{
    CommitMeta, DigestAlgorithm, LayoutExtensionName, LogicalPath, OcflRepo, RocflError,
    SpecVersion, StorageLayout, VersionRef,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OcflMetadata {
    pub document_id: String,
    pub version: String,
    pub filename: String,
    pub original_path: String,
    pub mime_type: String,
    pub size_bytes: u64,
    pub sha256: String,
    pub description: Option<String>,
    pub written_by: Option<WrittenBy>,
    pub created_at: String,
}

pub struct OcflStorage {
    files_root: PathBuf,
    staging_root: PathBuf,
}

impl OcflStorage {
    pub fn open(data_dir: &Path) -> Result<Self> {
        let files_root = data_dir.join("files");
        let staging_root = data_dir.join("staging");
        fs::create_dir_all(&staging_root)?;

        if !files_root.join("0=ocfl_1.1").exists() && !files_root.join("0=ocfl_1.0").exists() {
            fs::create_dir_all(&files_root)?;
            let layout = StorageLayout::new(LayoutExtensionName::HashedNTupleLayout, None)
                .map_err(|e| Error::Storage(format!("OCFL layout failed: {e}")))?;
            OcflRepo::init_fs_repo(
                &files_root,
                Some(&staging_root),
                SpecVersion::Ocfl1_1,
                Some(layout),
            )
            .map_err(|e| Error::Storage(format!("init OCFL repo failed: {e}")))?;
        }

        Ok(Self {
            files_root,
            staging_root,
        })
    }

    fn repo(&self) -> Result<OcflRepo> {
        OcflRepo::fs_repo(&self.files_root, Some(&self.staging_root))
            .map_err(|e| Error::Storage(format!("open OCFL repo failed: {e}")))
    }

    pub fn head_metadata(&self, document_id: &str) -> Result<Option<OcflMetadata>> {
        self.read_metadata(document_id, None)
    }

    pub fn read_metadata(
        &self,
        document_id: &str,
        version: Option<&str>,
    ) -> Result<Option<OcflMetadata>> {
        let repo = self.repo()?;
        let path = LogicalPath::try_from("metadata.json")
            .map_err(|e| Error::Storage(e.to_string()))?;
        let vref = parse_version_ref(version)?;
        let mut buf = Vec::new();
        match repo.get_object_file(document_id, &path, vref, &mut buf) {
            Ok(()) => {
                let meta: OcflMetadata = serde_json::from_slice(&buf)
                    .map_err(|e| Error::Storage(format!("corrupt metadata.json: {e}")))?;
                Ok(Some(meta))
            }
            Err(RocflError::NotFound(_)) => Ok(None),
            Err(e) => Err(Error::Storage(e.to_string())),
        }
    }

    pub fn read_original_bytes(
        &self,
        document_id: &str,
        version: Option<&str>,
    ) -> Result<(OcflMetadata, Vec<u8>)> {
        let meta = self
            .read_metadata(document_id, version)?
            .ok_or_else(|| Error::NotFound(format!("Document not found: {document_id}")))?;
        let repo = self.repo()?;
        let logical = LogicalPath::try_from(meta.original_path.as_str())
            .map_err(|e| Error::Storage(e.to_string()))?;
        let vref = parse_version_ref(Some(&meta.version))?;
        let mut buf = Vec::with_capacity(meta.size_bytes as usize);
        repo.get_object_file(document_id, &logical, vref, &mut buf)
            .map_err(|e| Error::Storage(e.to_string()))?;
        Ok((meta, buf))
    }

    pub fn version_history(&self, document_id: &str) -> Result<Vec<VersionInfo>> {
        let repo = self.repo()?;
        let versions = match repo.list_object_versions(document_id) {
            Ok(v) => v,
            Err(RocflError::NotFound(_)) => {
                return Err(Error::NotFound(format!("Document not found: {document_id}")));
            }
            Err(e) => return Err(Error::Storage(e.to_string())),
        };
        let mut out = Vec::new();
        for v in versions.into_iter().rev() {
            let v_str = v.version_num.to_string();
            if let Some(meta) = self.read_metadata(document_id, Some(&v_str))? {
                out.push(VersionInfo {
                    document_id: meta.document_id,
                    version: meta.version,
                    filename: meta.filename,
                    mime_type: meta.mime_type,
                    size_bytes: meta.size_bytes,
                    sha256: meta.sha256,
                    description: meta.description,
                    written_by: meta.written_by,
                    created_at: meta.created_at,
                });
            }
        }
        Ok(out)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn commit_version(
        &self,
        document_id: &str,
        filename: &str,
        mime_type: &str,
        bytes: &[u8],
        description: Option<String>,
        written_by: Option<WrittenBy>,
        expected_version: Option<&str>,
    ) -> Result<OcflMetadata> {
        let current = self.head_metadata(document_id)?;
        let next_num = match (&current, expected_version) {
            (None, Some(exp)) => {
                return Err(Error::Conflict(format!(
                    "Expected {exp}, found no existing document"
                )));
            }
            (Some(cur), Some(exp)) if cur.version != exp => {
                return Err(Error::Conflict(format!(
                    "Expected {exp}, found {}",
                    cur.version
                )));
            }
            (Some(cur), _) => {
                let n: u32 = cur
                    .version
                    .strip_prefix('v')
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(1);
                n + 1
            }
            (None, None) => 1,
        };

        let next_version = format!("v{next_num}");
        let sha = sha256_bytes(bytes);
        let safe_name = sanitize_filename(filename);
        let original_path = format!("original/{safe_name}");
        let created_at = Utc::now().to_rfc3339();

        let meta = OcflMetadata {
            document_id: document_id.to_string(),
            version: next_version,
            filename: safe_name,
            original_path: original_path.clone(),
            mime_type: mime_type.to_string(),
            size_bytes: bytes.len() as u64,
            sha256: sha,
            description,
            written_by: written_by.clone(),
            created_at,
        };
        let meta_bytes =
            serde_json::to_vec_pretty(&meta).map_err(|e| Error::Storage(e.to_string()))?;

        // Stage files in a temporary directory, copy into rocfl staging, then commit
        let tmp = tempfile::tempdir()?;
        let orig_tmp = tmp.path().join("original_blob");
        let meta_tmp = tmp.path().join("metadata.json");
        fs::write(&orig_tmp, bytes)?;
        fs::write(&meta_tmp, &meta_bytes)?;

        let repo = self.repo()?;
        // Drop any leftover staged changes from a previous crashed write.
        let _ = repo.reset_all(document_id);

        if current.is_none() {
            repo.create_object(
                document_id,
                Some(SpecVersion::Ocfl1_1),
                DigestAlgorithm::Sha512,
                "content",
                0,
            )
            .map_err(|e| Error::Storage(format!("stage new object failed: {e}")))?;
        } else if let Some(prev) = &current {
            // A renamed file must not leave its old original in the new version.
            if prev.original_path != original_path {
                repo.remove_files(document_id, &[prev.original_path.as_str()], false)
                    .map_err(|e| Error::Storage(format!("unstage old original failed: {e}")))?;
            }
        }

        repo.copy_files_external(document_id, &[orig_tmp.as_path()], &original_path, false)
            .map_err(|e| Error::Storage(format!("stage original failed: {e}")))?;
        repo.copy_files_external(document_id, &[meta_tmp.as_path()], "metadata.json", false)
            .map_err(|e| Error::Storage(format!("stage metadata failed: {e}")))?;

        let mut commit_meta =
            CommitMeta::new().with_message(Some(format!("commit {}", meta.version)));
        if let Some(wb) = &written_by {
            // rocfl requires user_address to be a URI, so only the key name is recorded here;
            // the full written_by lives in metadata.json.
            commit_meta = commit_meta
                .with_user(Some(wb.key.clone()), None)
                .map_err(|e| Error::Storage(e.to_string()))?;
        }

        repo.commit(document_id, commit_meta, None, false)
            .map_err(|e| Error::Storage(format!("OCFL commit failed: {e}")))?;

        Ok(meta)
    }

    pub fn purge_document(&self, document_id: &str, expected_version: &str) -> Result<()> {
        let current = self
            .head_metadata(document_id)?
            .ok_or_else(|| Error::NotFound(format!("Document not found: {document_id}")))?;
        if current.version != expected_version {
            return Err(Error::Conflict(format!(
                "Expected {expected_version}, found {}",
                current.version
            )));
        }
        let repo = self.repo()?;
        let _ = repo.reset_all(document_id);
        repo.purge_object(document_id)
            .map_err(|e| Error::Storage(format!("purge failed: {e}")))?;
        Ok(())
    }
}

fn parse_version_ref(version: Option<&str>) -> Result<VersionRef> {
    match version {
        Some(v) => VersionRef::try_from(v)
            .map_err(|e| Error::InvalidInput(format!("Invalid version {v:?}: {e}"))),
        None => Ok(VersionRef::Head),
    }
}

fn sha256_bytes(bytes: &[u8]) -> String {
    let mut h = Sha256::new();
    h.update(bytes);
    hex::encode(h.finalize())
}

pub fn sanitize_filename(name: &str) -> String {
    let base = Path::new(name)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("file")
        .trim();
    if base.is_empty() || base == "." || base == ".." {
        "file".to_string()
    } else {
        // `"` too: the OCFL inventory reader can't read an escaped name back, so a stored quote broke the document.
        base.chars()
            .map(|c| if c.is_control() || matches!(c, '/' | '\\' | '"') { '_' } else { c })
            .collect()
    }
}
