use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WrittenBy {
    pub key: String,
    pub actor: Option<String>,
    pub factory: Option<String>,
    pub job: Option<String>,
    pub agent: Option<String>,
    pub person: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageOffset {
    pub page: usize,
    pub start_line: usize,
    pub end_line: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentRecord {
    pub document_id: String,
    pub version: String,
    pub filename: String,
    pub mime_type: String,
    pub size_bytes: u64,
    pub sha256: String,
    pub status: String,
    pub description: Option<String>,
    pub folder: String,
    #[serde(rename = "group")]
    pub group_name: String,
    pub written_by: Option<WrittenBy>,
    pub created_at: String,
    pub updated_at: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub page_offsets: Vec<PageOffset>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VersionInfo {
    pub document_id: String,
    pub version: String,
    pub filename: String,
    pub mime_type: String,
    pub size_bytes: u64,
    pub sha256: String,
    pub description: Option<String>,
    pub written_by: Option<WrittenBy>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrgHistoryEntry {
    pub id: i64,
    pub document_id: String,
    pub old_folder: String,
    pub new_folder: String,
    pub old_group: String,
    pub new_group: String,
    pub written_by: Option<WrittenBy>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchOptions {
    pub query: String,
    #[serde(default)]
    pub regex: bool,
    #[serde(default = "default_true")]
    pub case_insensitive: bool,
    #[serde(default)]
    pub word_regexp: bool,
    #[serde(default = "default_context")]
    pub context_lines: usize,
    #[serde(default = "default_limit")]
    pub limit: usize,
    #[serde(default = "default_max_per_file")]
    pub max_per_file: usize,
    pub folder: Option<String>,
    pub group: Option<String>,
}

fn default_true() -> bool {
    true
}
fn default_context() -> usize {
    2
}
fn default_limit() -> usize {
    20
}
fn default_max_per_file() -> usize {
    8
}

impl Default for SearchOptions {
    fn default() -> Self {
        Self {
            query: String::new(),
            regex: false,
            case_insensitive: true,
            word_regexp: false,
            context_lines: 2,
            limit: 20,
            max_per_file: 8,
            folder: None,
            group: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchEvidence {
    pub evidence_id: String,
    pub line_number: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page: Option<usize>,
    pub text: String,
    pub match_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchMatch {
    pub document_id: String,
    pub version: String,
    pub filename: String,
    pub mime_type: String,
    pub folder: String,
    #[serde(rename = "group")]
    pub group_name: String,
    pub written_by: Option<WrittenBy>,
    pub match_count: usize,
    pub evidence: Vec<SearchEvidence>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub query: String,
    pub mode: String,
    pub total_matches: usize,
    pub truncated: bool,
    pub elapsed_ms: u64,
    pub matches: Vec<SearchMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrainKey {
    pub name: String,
    pub read_folders: Vec<String>,
    pub write_folders: Vec<String>,
    pub can_delete: bool,
    pub created_at: String,
    pub revoked_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatedKey {
    pub name: String,
    pub key: String,
    pub read_folders: Vec<String>,
    pub write_folders: Vec<String>,
    pub can_delete: bool,
    pub created_at: String,
}

#[derive(Debug, Clone)]
pub struct Principal {
    pub key: String,
    pub admin: bool,
    pub read_folders: Vec<String>,
    pub write_folders: Vec<String>,
    pub can_delete: bool,
    pub actor: Option<String>,
}

impl Principal {
    pub fn admin(actor: Option<String>) -> Self {
        Self {
            key: "admin".to_string(),
            admin: true,
            read_folders: Vec::new(),
            write_folders: Vec::new(),
            can_delete: true,
            actor,
        }
    }

    pub fn readable_folders(&self) -> Vec<String> {
        let mut out = self.read_folders.clone();
        for w in &self.write_folders {
            if !out.contains(w) {
                out.push(w.clone());
            }
        }
        out
    }

    pub fn can_read_folder(&self, folder: &str) -> bool {
        if self.admin {
            return true;
        }
        crate::auth::covers(&self.readable_folders(), folder)
    }

    pub fn can_write_folder(&self, folder: &str) -> bool {
        if self.admin {
            return true;
        }
        crate::auth::covers(&self.write_folders, folder)
    }

    pub fn written_by(&self) -> WrittenBy {
        crate::auth::written_by_of(self)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Revisions {
    pub library_id: String,
    pub index_revision: i64,
    pub organization_revision: i64,
    pub manual_revision: i64,
}
