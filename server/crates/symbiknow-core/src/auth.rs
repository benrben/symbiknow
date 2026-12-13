use crate::error::{Error, Result};
use crate::types::{Principal, WrittenBy};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::RngCore;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::Path;

pub const SECRET_PREFIX: &str = "sbk_";
const MAX_ACTOR: usize = 500;

/// Normalize folder paths like "Factories / Acme / Docs".
/// Empty string means Unfiled (admin-only in Brain mode).
pub fn normalize_folder(raw: &str) -> Result<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(String::new());
    }
    let parts: Vec<&str> = trimmed
        .split('/')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();
    if parts.is_empty() {
        return Ok(String::new());
    }
    if parts.len() > 12 {
        return Err(Error::InvalidInput(
            "Folder depth cannot exceed 12 levels".into(),
        ));
    }
    for part in &parts {
        if part.len() > 120 || *part == "." || *part == ".." || part.contains('\0') {
            return Err(Error::InvalidInput(format!(
                "Invalid folder segment: {part:?}"
            )));
        }
    }
    Ok(parts.join(" / "))
}

pub fn clean_scope_folders(raw: Option<Vec<String>>, field: &str) -> Result<Vec<String>> {
    let Some(items) = raw else {
        return Ok(Vec::new());
    };
    if items.len() > 200 {
        return Err(Error::InvalidInput(format!(
            "{field} must contain at most 200 folder paths"
        )));
    }
    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let norm = normalize_folder(&item)?;
        if norm.is_empty() {
            return Err(Error::InvalidInput(format!(
                "{field} must contain nonempty folder paths such as 'Factories / Acme'"
            )));
        }
        if !out.contains(&norm) {
            out.push(norm);
        }
    }
    Ok(out)
}

pub fn validate_key_name(name: &str) -> Result<()> {
    let valid_len = !name.is_empty() && name.len() <= 64;
    let first_ok = name
        .as_bytes()
        .first()
        .is_some_and(u8::is_ascii_alphanumeric);
    let rest_ok = name
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'-' | b' '));
    let reserved = matches!(name.to_ascii_lowercase().as_str(), "admin" | "system");
    if !valid_len || !first_ok || !rest_ok || reserved {
        return Err(Error::InvalidInput(
            "name must be 1-64 letters, digits, spaces, dots, dashes or underscores (not 'admin')"
                .into(),
        ));
    }
    Ok(())
}

/// True when `folder` equals one of `roots` or is a descendant on whole " / " segments.
/// Unfiled ("") is never covered by a non-admin scope.
pub fn covers(roots: &[String], folder: &str) -> bool {
    if folder.is_empty() {
        return false;
    }
    roots.iter().any(|root| {
        folder == root
            || (folder.starts_with(root.as_str())
                && folder.as_bytes().get(root.len()..root.len() + 3) == Some(b" / "))
    })
}

pub fn sha256_hex(secret: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(secret.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn constant_time_eq(a: &str, b: &str) -> bool {
    let a = a.as_bytes();
    let b = b.as_bytes();
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn generate_secret(prefix: &str) -> String {
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    format!("{prefix}{}", URL_SAFE_NO_PAD.encode(bytes))
}

pub fn load_or_create_admin_token(path: &Path) -> Result<String> {
    if path.exists() {
        let token = fs::read_to_string(path)?.trim().to_string();
        if !token.is_empty() {
            return Ok(token);
        }
    }
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let token = generate_secret("sbk_admin_");
    fs::write(path, format!("{token}\n"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))?;
    }
    Ok(token)
}

pub fn parse_actor(raw: Option<&str>) -> WrittenBy {
    let mut out = WrittenBy {
        key: String::new(),
        actor: None,
        factory: None,
        job: None,
        agent: None,
        person: false,
    };
    let Some(raw) = raw else {
        return out;
    };
    let clean: String = raw
        .chars()
        .filter(|c| *c >= ' ' && *c != '\x7f')
        .collect::<String>()
        .trim()
        .chars()
        .take(MAX_ACTOR)
        .collect();
    if clean.is_empty() {
        return out;
    }
    out.actor = Some(clean.clone());
    if clean.eq_ignore_ascii_case("person") {
        out.person = true;
        return out;
    }
    for part in clean.split(';') {
        if let Some((k, v)) = part.split_once('=') {
            let k = k.trim().to_ascii_lowercase();
            let v = v.trim();
            if !v.is_empty() {
                match k.as_str() {
                    "factory" => out.factory = Some(v.to_string()),
                    "job" => out.job = Some(v.to_string()),
                    "agent" => out.agent = Some(v.to_string()),
                    _ => {}
                }
            }
        }
    }
    out
}

pub fn written_by_of(principal: &Principal) -> WrittenBy {
    let mut wb = parse_actor(principal.actor.as_deref());
    wb.key = principal.key.clone();
    wb
}
