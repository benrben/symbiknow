//! ONNX Runtime sessions and tokenizers for the three senses, with Python-compatible load/unload/stats bookkeeping.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::Instant;

use anyhow::{anyhow, bail, Result};
use ndarray::Array2;
use ort::ep;
use ort::environment::Environment;
use ort::session::{builder::AutoDevicePolicy, Session};
use ort::value::Tensor;
use serde_json::{json, Value};
use tokenizers::{EncodeInput, PaddingParams, Tokenizer, TruncationParams};

use crate::prep::{self, Sense};

const OUTPUT_NAME: &str = "out";

struct Loaded {
    session: Session,
    tokenizer: Tokenizer,
}

#[derive(Default, Clone, Copy)]
struct Calls {
    calls: u64,
    items: u64,
    seconds: f64,
}

#[derive(Default)]
struct Memory {
    loads: u64,
    swaps: u64,
    unloads: u64,
    load_seconds: f64,
}

pub struct Backend {
    root: PathBuf,
    /// Created on the first model load, so a missing ONNX Runtime library fails that request, not startup.
    environment: Option<Environment>,
    /// Loaded senses in load order (the order `stats` and `unload` report).
    loaded: Vec<(Sense, Loaded)>,
    calls: HashMap<Sense, Calls>,
    memory: Memory,
}

fn root_from_env() -> PathBuf {
    match std::env::var("SYMBIKNOW_SENSES_DIR") {
        Ok(dir) if !dir.trim().is_empty() => PathBuf::from(dir),
        _ => PathBuf::from("models").join("senses"),
    }
}

fn onnx_path(root: &Path, sense: Sense) -> PathBuf {
    let onnx = root.join("onnx");
    // Optional int8 sidecars (export_senses_onnx.py). Opt in with SYMBIKNOW_SENSES_ONNX_QUANT=int8 —
    // on some ORT builds int8 is faster; on the shipped 1.20.1 dylib measure before enabling.
    let prefer_int8 = matches!(sense, Sense::Pointer | Sense::Change)
        && prep::env_nonempty("SYMBIKNOW_SENSES_ONNX_QUANT")
            .is_some_and(|raw| raw.eq_ignore_ascii_case("int8") || raw == "1" || raw.eq_ignore_ascii_case("on"));
    if prefer_int8 {
        let int8 = onnx.join(format!("{}.int8.onnx", sense.name()));
        if int8.is_file() {
            return int8;
        }
    }
    onnx.join(format!("{}.onnx", sense.name()))
}

fn tokenizer_path(root: &Path, sense: Sense) -> PathBuf {
    root.join(sense.name()).join("tokenizer.json")
}

fn unavailable_reason(root: &Path, sense: Sense) -> Option<String> {
    [onnx_path(root, sense), tokenizer_path(root, sense)]
        .into_iter()
        .find(|path| !path.is_file())
        .map(|path| format!("missing file {}", path.display()))
}

fn build_tokenizer(root: &Path, sense: Sense) -> Result<Tokenizer> {
    let path = tokenizer_path(root, sense);
    let mut tokenizer =
        Tokenizer::from_file(&path).map_err(|err| anyhow!("loading tokenizer {}: {err}", path.display()))?;
    tokenizer
        .with_truncation(Some(TruncationParams { max_length: sense.max_tokens(), ..Default::default() }))
        .map_err(|err| anyhow!("configuring truncation: {err}"))?;
    tokenizer.with_padding(Some(PaddingParams {
        pad_id: sense.pad_id(),
        pad_token: sense.pad_token().to_string(),
        ..Default::default()
    }));
    Ok(tokenizer)
}

fn build_session(environment: &Environment, root: &Path, sense: Sense) -> Result<Session> {
    let path = onnx_path(root, sense);
    let threads = prep::intra_threads()?;
    let arena = prep::ort_arena();
    let mut builder = Session::builder(environment)
        .map_err(|err| anyhow!("creating session builder: {err}"))?
        // Arena+mem-pattern on by default: ORT Ask/pointer is much faster. Set SYMBIKNOW_SENSES_ORT_ARENA=0
        // when peak RSS matters more than latency (older all-resident thrash on tight hosts).
        .with_execution_providers([ep::CPU::default().with_arena_allocator(arena).build()])
        .map_err(|err| anyhow!("configuring CPU provider: {err}"))?
        // ort's default auto-device policy registers CoreML on macOS (which fails on these models); the Python
        // runtime is CPU only, so never auto-register another provider.
        .with_auto_device(AutoDevicePolicy::PreferCPU)
        .map_err(|err| anyhow!("disabling automatic provider selection: {err}"))?
        .with_memory_pattern(arena)
        .map_err(|err| anyhow!("setting memory pattern: {err}"))?
        .with_optimization_level(ort::session::builder::GraphOptimizationLevel::All)
        .map_err(|err| anyhow!("setting graph optimization: {err}"))?
        .with_intra_threads(threads)
        .map_err(|err| anyhow!("setting intra-op threads: {err}"))?
        .with_inter_threads(1)
        .map_err(|err| anyhow!("setting inter-op threads: {err}"))?;
    builder.commit_from_file(&path).map_err(|err| anyhow!("loading {}: {err}", path.display()))
}

impl Loaded {
    /// Run one tokenized batch; returns the `out` tensor's shape and values.
    fn run(&mut self, inputs: Vec<EncodeInput<'_>>) -> Result<(Vec<usize>, Vec<f32>)> {
        let encodings =
            self.tokenizer.encode_batch(inputs, true).map_err(|err| anyhow!("tokenizing: {err}"))?;
        let rows = encodings.len();
        let width = encodings.first().map_or(0, |encoding| encoding.get_ids().len());
        let mut ids = Vec::with_capacity(rows * width);
        let mut mask = Vec::with_capacity(rows * width);
        for encoding in &encodings {
            if encoding.get_ids().len() != width {
                bail!("tokenizer returned ragged batch ({} vs {width})", encoding.get_ids().len());
            }
            ids.extend(encoding.get_ids().iter().map(|&id| i64::from(id)));
            mask.extend(encoding.get_attention_mask().iter().map(|&m| i64::from(m)));
        }
        let ids = Array2::from_shape_vec((rows, width), ids)?;
        let mask = Array2::from_shape_vec((rows, width), mask)?;
        let outputs = self
            .session
            .run(ort::inputs![
                "input_ids" => Tensor::from_array(ids).map_err(|err| anyhow!("input_ids tensor: {err}"))?,
                "attention_mask" => Tensor::from_array(mask).map_err(|err| anyhow!("attention_mask tensor: {err}"))?,
            ])
            .map_err(|err| anyhow!("running model: {err}"))?;
        let out = outputs
            .get(OUTPUT_NAME)
            .ok_or_else(|| anyhow!("model has no output named {OUTPUT_NAME:?}"))?;
        let array = out.try_extract_array::<f32>().map_err(|err| anyhow!("reading output: {err}"))?;
        let shape = array.shape().to_vec();
        Ok((shape, array.iter().copied().collect()))
    }
}

impl Backend {
    pub fn new() -> Self {
        Backend {
            root: root_from_env(),
            environment: None,
            loaded: Vec::new(),
            calls: HashMap::new(),
            memory: Memory::default(),
        }
    }

    fn is_loaded(&self, sense: Sense) -> bool {
        self.loaded.iter().any(|(name, _)| *name == sense)
    }

    /// Drop the named senses (all when `None`). Returns those dropped, counting one swap or unload.
    fn drop_senses(&mut self, names: Option<&[Sense]>, swap: bool) -> Vec<Sense> {
        let mut dropped = Vec::new();
        self.loaded.retain(|(sense, _)| {
            let drop_it = names.is_none_or(|list| list.contains(sense));
            if drop_it {
                dropped.push(*sense);
            }
            !drop_it
        });
        if !dropped.is_empty() {
            if swap {
                self.memory.swaps += 1;
            } else {
                self.memory.unloads += 1;
            }
        }
        dropped
    }

    fn ensure_loaded(&mut self, sense: Sense) -> Result<()> {
        if let Some(reason) = unavailable_reason(&self.root, sense) {
            bail!("sense {} is unavailable: {reason}", sense.name());
        }
        if self.is_loaded(sense) {
            return Ok(());
        }
        match prep::resident()? {
            prep::Resident::All => {}
            prep::Resident::One if !self.loaded.is_empty() => {
                self.drop_senses(None, true); // one model at a time
            }
            prep::Resident::Pair => {
                // Ask needs eyes then pointer without a reload: keep both. Change is alone.
                if sense == Sense::Change {
                    if !self.loaded.is_empty() {
                        self.drop_senses(None, true);
                    }
                } else {
                    let drop_change = self.is_loaded(Sense::Change);
                    if drop_change {
                        self.drop_senses(Some(&[Sense::Change]), true);
                    }
                }
            }
            prep::Resident::One => {}
        }
        let began = Instant::now();
        let tokenizer = build_tokenizer(&self.root, sense)?;
        if self.environment.is_none() {
            let environment = ort::init()
                .with_name("symbiknow-sense-worker")
                .build()
                .map_err(|err| anyhow!("initializing ONNX Runtime: {err}"))?;
            self.environment = Some(environment);
        }
        let environment = self.environment.as_ref().ok_or_else(|| anyhow!("ONNX Runtime environment missing"))?;
        let session = build_session(environment, &self.root, sense)?;
        self.loaded.push((sense, Loaded { session, tokenizer }));
        self.memory.loads += 1;
        self.memory.load_seconds += began.elapsed().as_secs_f64();
        Ok(())
    }

    fn loaded_mut(&mut self, sense: Sense) -> Result<&mut Loaded> {
        self.loaded
            .iter_mut()
            .find(|(name, _)| *name == sense)
            .map(|(_, loaded)| loaded)
            .ok_or_else(|| anyhow!("sense {} is not loaded", sense.name()))
    }

    fn record(&mut self, sense: Sense, items: usize, began: Instant) {
        let entry = self.calls.entry(sense).or_default();
        entry.calls += 1;
        entry.items += items as u64;
        entry.seconds += began.elapsed().as_secs_f64();
    }

    /// Unit vectors for texts already shaped "title: <file> | text: <text>". Returns (shape, row-major values).
    pub fn encode_eyes(&mut self, inputs: &[String]) -> Result<(Vec<usize>, Vec<f32>)> {
        if inputs.is_empty() {
            return Ok((vec![0], Vec::new())); // Python packs [] as shape [0]
        }
        let began = Instant::now();
        let batch = prep::batch_size()?;
        self.ensure_loaded(Sense::Eyes)?;
        let model = self.loaded_mut(Sense::Eyes)?;
        let mut rows: Vec<Vec<f32>> = vec![Vec::new(); inputs.len()];
        for group in prep::eyes_batches(inputs, batch) {
            let texts: Vec<EncodeInput> = group.iter().map(|&i| EncodeInput::from(inputs[i].as_str())).collect();
            let (shape, values) = model.run(texts)?;
            if shape.len() != 2 || shape[0] != group.len() {
                bail!("eyes output has shape {shape:?}, expected [{}, dim]", group.len());
            }
            for (&i, chunk) in group.iter().zip(values.chunks(shape[1])) {
                let mut row = chunk.to_vec();
                prep::l2_normalize(&mut row);
                rows[i] = row;
            }
        }
        let dim = rows[0].len();
        let flat: Vec<f32> = rows.into_iter().flatten().collect();
        self.record(Sense::Eyes, inputs.len(), began);
        Ok((vec![inputs.len(), dim], flat))
    }

    /// One logit per (first, second) text pair for a cross-encoder sense.
    fn cross(&mut self, sense: Sense, pairs: &[(String, String)]) -> Result<Vec<f32>> {
        if pairs.is_empty() {
            return Ok(Vec::new());
        }
        let began = Instant::now();
        let batch = prep::batch_size()?;
        self.ensure_loaded(sense)?;
        let model = self.loaded_mut(sense)?;
        let mut values = vec![0.0f32; pairs.len()];
        for group in prep::token_groups(sense, pairs, batch) {
            let inputs: Vec<EncodeInput> = group
                .iter()
                .map(|&i| EncodeInput::from((pairs[i].0.as_str(), pairs[i].1.as_str())))
                .collect();
            let (_, scores) = model.run(inputs)?;
            if scores.len() != group.len() {
                bail!("{} output has {} values for {} pairs", sense.name(), scores.len(), group.len());
            }
            for (&i, score) in group.iter().zip(scores) {
                values[i] = score;
            }
        }
        self.record(sense, pairs.len(), began);
        Ok(values)
    }

    pub fn pointer_scores(&mut self, query: &str, passages: &[(String, String)]) -> Result<Vec<f32>> {
        let words = prep::window_words()?;
        let pairs: Vec<(String, String)> = passages
            .iter()
            .map(|(filename, text)| {
                let window = prep::best_window(query, text, words);
                (query.to_string(), prep::passage_text(Some(filename), &window))
            })
            .collect();
        self.cross(Sense::Pointer, &pairs)
    }

    pub fn change_scores(&mut self, pairs: &[(String, String)], filename: Option<&str>) -> Result<Vec<f32>> {
        let shaped: Vec<(String, String)> = pairs
            .iter()
            .map(|(old, new)| (prep::passage_text(filename, old), prep::passage_text(filename, new)))
            .collect();
        self.cross(Sense::Change, &shaped)
    }

    pub fn change_scores_between(&mut self, pairs: &[((String, String), (String, String))]) -> Result<Vec<f32>> {
        let shaped: Vec<(String, String)> = pairs
            .iter()
            .map(|(a, b)| (prep::passage_text(Some(&a.0), &a.1), prep::passage_text(Some(&b.0), &b.1)))
            .collect();
        self.cross(Sense::Change, &shaped)
    }

    /// Load eyes (+ pointer when resident is all/pair) so the first search/Ask does not pay cold-load latency.
    pub fn preload(&mut self) -> Result<()> {
        self.ensure_loaded(Sense::Eyes)?;
        match prep::resident()? {
            prep::Resident::All | prep::Resident::Pair => {
                let _ = self.ensure_loaded(Sense::Pointer);
            }
            prep::Resident::One => {}
        }
        Ok(())
    }

    /// Drop loaded senses (all, or those named). Returns the names dropped.
    pub fn unload(&mut self, names: Option<Vec<String>>) -> Vec<String> {
        let wanted: Option<Vec<Sense>> =
            names.map(|list| list.iter().filter_map(|name| Sense::from_name(name)).collect());
        self.drop_senses(wanted.as_deref(), false).into_iter().map(|sense| sense.name().to_string()).collect()
    }

    /// Same shape as Python `runtime.stats()`.
    pub fn stats(&self) -> Result<Value> {
        let mut out = serde_json::Map::new();
        for sense in Sense::ALL {
            let reason = unavailable_reason(&self.root, sense);
            let calls = self.calls.get(&sense).copied().unwrap_or_default();
            out.insert(
                sense.name().to_string(),
                json!({
                    "available": reason.is_none(),
                    "reason": reason,
                    "calls": calls.calls,
                    "items": calls.items,
                    "seconds": calls.seconds,
                }),
            );
        }
        out.insert("folder".into(), json!(self.root.display().to_string()));
        out.insert("device".into(), json!("cpu"));
        out.insert(
            "memory".into(),
            json!({
                "resident": prep::resident()?.name(),
                "idle_seconds": 0.0,
                "worker": "inline",
                "loaded": self.loaded.iter().map(|(sense, _)| sense.name()).collect::<Vec<_>>(),
                "loads": self.memory.loads,
                "swaps": self.memory.swaps,
                "unloads": self.memory.unloads,
                "load_seconds": (self.memory.load_seconds * 1000.0).round() / 1000.0,
            }),
        );
        Ok(Value::Object(out))
    }
}