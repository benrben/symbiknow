//! `symbiknow-sense-worker`: the sense worker child (eyes, pointer, change) on ONNX Runtime, no torch.
//!
//! Speaks the same length-prefixed JSON protocol as `backend/symbiknow/senses/worker_io.py`. stdout carries
//! protocol frames only; diagnostics go to stderr.

mod backend;
mod io;
mod prep;

use std::io::{stdin, stdout, BufReader, BufWriter};
use std::process::ExitCode;

use anyhow::{anyhow, Result};
use serde_json::{json, Value};

use crate::backend::Backend;

/// A malformed request (Python `ValueError`/`KeyError`); anything else is reported as `RuntimeError`.
#[derive(Debug)]
struct BadRequest(String);

impl std::fmt::Display for BadRequest {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for BadRequest {}

fn bad<T>(message: impl Into<String>) -> Result<T> {
    Err(BadRequest(message.into()).into())
}

fn field<'a>(message: &'a Value, key: &str) -> Result<&'a Value> {
    match message.get(key) {
        Some(value) => Ok(value),
        None => bad(format!("missing field {key:?}")),
    }
}

fn string_of(value: &Value, what: &str) -> Result<String> {
    match value.as_str() {
        Some(text) => Ok(text.to_string()),
        None => bad(format!("{what} must be a string")),
    }
}

fn array_of<'a>(value: &'a Value, what: &str) -> Result<&'a Vec<Value>> {
    match value.as_array() {
        Some(items) => Ok(items),
        None => bad(format!("{what} must be a list")),
    }
}

/// A `[filename, text]` pair. A null filename becomes "" (shown as "none" in `passage_text`).
fn named_text(value: &Value, what: &str) -> Result<(String, String)> {
    let items = array_of(value, what)?;
    if items.len() != 2 {
        return bad(format!("{what} must be [filename, text]"));
    }
    let filename = if items[0].is_null() { String::new() } else { string_of(&items[0], what)? };
    Ok((filename, string_of(&items[1], what)?))
}

fn text_pair(value: &Value, what: &str) -> Result<(String, String)> {
    let items = array_of(value, what)?;
    if items.len() != 2 {
        return bad(format!("{what} must be [old, new]"));
    }
    Ok((string_of(&items[0], what)?, string_of(&items[1], what)?))
}

fn scores_json(scores: &[f32]) -> Value {
    json!(scores)
}

/// Handle one request (everything except `shutdown`, which `serve` answers itself).
fn handle(backend: &mut Backend, op: &str, message: &Value) -> Result<Value> {
    match op {
        "ping" => Ok(json!({ "pid": std::process::id() })),
        "encode_eyes" => {
            let inputs = array_of(field(message, "inputs")?, "inputs")?
                .iter()
                .map(|value| string_of(value, "inputs"))
                .collect::<Result<Vec<_>>>()?;
            let (shape, values) = backend.encode_eyes(&inputs)?;
            Ok(io::pack_f32(&values, &shape))
        }
        "pointer_scores" => {
            let query = string_of(field(message, "query")?, "query")?;
            let passages = array_of(field(message, "passages")?, "passages")?
                .iter()
                .map(|value| named_text(value, "passage"))
                .collect::<Result<Vec<_>>>()?;
            Ok(scores_json(&backend.pointer_scores(&query, &passages)?))
        }
        "change_scores" => {
            let pairs = array_of(field(message, "pairs")?, "pairs")?
                .iter()
                .map(|value| text_pair(value, "pair"))
                .collect::<Result<Vec<_>>>()?;
            let filename = match message.get("filename") {
                None | Some(Value::Null) => None,
                Some(value) => Some(string_of(value, "filename")?),
            };
            Ok(scores_json(&backend.change_scores(&pairs, filename.as_deref())?))
        }
        "change_scores_between" => {
            let pairs = array_of(field(message, "pairs")?, "pairs")?
                .iter()
                .map(|value| {
                    let sides = array_of(value, "pair")?;
                    if sides.len() != 2 {
                        return bad("pair must be [[filename, text], [filename, text]]");
                    }
                    Ok((named_text(&sides[0], "pair side")?, named_text(&sides[1], "pair side")?))
                })
                .collect::<Result<Vec<_>>>()?;
            Ok(scores_json(&backend.change_scores_between(&pairs)?))
        }
        "unload" => {
            let names = match message.get("names") {
                None | Some(Value::Null) => None,
                Some(value) => Some(
                    array_of(value, "names")?
                        .iter()
                        .map(|name| string_of(name, "names"))
                        .collect::<Result<Vec<_>>>()?,
                ),
            };
            Ok(json!(backend.unload(names)))
        }
        "stats" => backend.stats(),
        other => bad(format!("unknown sense worker op {other:?}")),
    }
}

fn error_reply(id: &Value, error: &anyhow::Error) -> Value {
    let kind = if error.downcast_ref::<BadRequest>().is_some() { "ValueError" } else { "RuntimeError" };
    json!({ "id": id, "ok": false, "error": format!("{kind}: {error:#}") })
}

fn serve() -> Result<()> {
    let mut input = BufReader::new(stdin().lock());
    let mut output = BufWriter::new(stdout().lock());
    let mut backend = Backend::new();
    io::write_message(&mut output, &json!({ "op": "ready", "pid": std::process::id() }))?;
    // Warm eyes (+ pointer when resident allows) so the first search/Ask is not a cold load.
    if let Err(error) = backend.preload() {
        eprintln!("sense worker: preload skipped: {error:#}");
    }

    loop {
        let message = match io::read_message(&mut input)? {
            Some(message) => message,
            None => return Ok(()), // parent closed the pipe
        };
        let id = message.get("id").cloned().unwrap_or(Value::Null);
        let op = message.get("op").and_then(Value::as_str).map(str::to_string);
        let Some(op) = op else {
            let error = anyhow!(BadRequest("request has no op".into()));
            io::write_message(&mut output, &error_reply(&id, &error))?;
            continue;
        };
        if op == "shutdown" {
            io::write_message(&mut output, &json!({ "id": id, "ok": true, "result": "bye" }))?;
            return Ok(());
        }
        // ONNX Runtime loading can panic (missing library); keep serving and report it to the parent.
        let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| handle(&mut backend, &op, &message)))
            .unwrap_or_else(|panic| {
                let detail = panic
                    .downcast_ref::<String>()
                    .cloned()
                    .or_else(|| panic.downcast_ref::<&str>().map(|text| text.to_string()))
                    .unwrap_or_else(|| "unknown panic".to_string());
                Err(anyhow!("panic: {detail}"))
            });
        let reply = match outcome {
            Ok(result) => json!({ "id": id, "ok": true, "result": result }),
            Err(error) => {
                eprintln!("sense worker: {op} failed: {error:#}");
                error_reply(&id, &error)
            }
        };
        io::write_message(&mut output, &reply)?;
    }
}

/// With `load-dynamic`, point ORT_DYLIB_PATH at a libonnxruntime that sits next to this binary, unless the
/// caller already set it. The Python parent starts the worker without that variable.
#[cfg(feature = "load-dynamic")]
fn default_dylib_path() {
    if std::env::var_os("ORT_DYLIB_PATH").is_some() {
        return;
    }
    let Some(dir) = std::env::current_exe().ok().and_then(|exe| exe.parent().map(std::path::Path::to_path_buf))
    else {
        return;
    };
    let Ok(entries) = std::fs::read_dir(&dir) else { return };
    let mut found: Vec<_> = entries
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name().and_then(|name| name.to_str()).is_some_and(|name| {
                name.starts_with("libonnxruntime") && (name.ends_with(".dylib") || name.contains(".so"))
            })
        })
        .collect();
    // Prefer the newest libonnxruntime*.{so,dylib} when several sit next to the binary.
    found.sort_by(|a, b| b.file_name().cmp(&a.file_name()));
    if let Some(path) = found.into_iter().next() {
        std::env::set_var("ORT_DYLIB_PATH", path);
    }
}

#[cfg(not(feature = "load-dynamic"))]
fn default_dylib_path() {}

fn main() -> ExitCode {
    default_dylib_path();
    match serve() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("sense worker: fatal: {error:#}");
            ExitCode::FAILURE
        }
    }
}