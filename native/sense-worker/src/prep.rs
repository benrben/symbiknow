//! Text preparation and batching, ported from `backend/symbiknow/senses/runtime.py`.

use std::collections::HashSet;
use std::sync::OnceLock;

use anyhow::{bail, Result};
use regex::Regex;

pub const CHARS_PER_TOKEN: usize = 3;
pub const MAX_GROUP: usize = 256;
pub const DEFAULT_WINDOW_WORDS: usize = 128;
// Short Ask lines batch well; 16 was faster than 8 with little peak cost on Linux.
pub const DEFAULT_BATCH: usize = 16;

const COMMON: [&str; 26] = [
    "the", "and", "for", "are", "was", "were", "what", "which", "when", "where", "who", "how", "does", "did",
    "with", "from", "that", "this", "into", "your", "you", "our", "has", "have", "not", "can",
];

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub enum Sense {
    Eyes,
    Pointer,
    Change,
}

impl Sense {
    pub const ALL: [Sense; 3] = [Sense::Eyes, Sense::Pointer, Sense::Change];

    pub fn name(self) -> &'static str {
        match self {
            Sense::Eyes => "eyes",
            Sense::Pointer => "pointer",
            Sense::Change => "change",
        }
    }

    pub fn from_name(name: &str) -> Option<Sense> {
        Sense::ALL.into_iter().find(|sense| sense.name() == name)
    }

    pub fn max_tokens(self) -> usize {
        match self {
            Sense::Eyes | Sense::Pointer => 640,
            Sense::Change => 256,
        }
    }

    pub fn pad_id(self) -> u32 {
        match self {
            Sense::Eyes => 0,
            Sense::Pointer | Sense::Change => 50283,
        }
    }

    pub fn pad_token(self) -> &'static str {
        match self {
            Sense::Eyes => "<|endoftext|>",
            Sense::Pointer | Sense::Change => "[PAD]",
        }
    }
}

pub fn env_nonempty(name: &str) -> Option<String> {
    std::env::var(name).ok().map(|raw| raw.trim().to_string()).filter(|raw| !raw.is_empty())
}

/// `SYMBIKNOW_SENSES_BATCH` (at least 1), default 8: this worker is always the child process.
pub fn batch_size() -> Result<usize> {
    match env_nonempty("SYMBIKNOW_SENSES_BATCH") {
        None => Ok(DEFAULT_BATCH),
        Some(raw) => match raw.parse::<i64>() {
            Ok(value) if value >= 1 => Ok(value as usize),
            Ok(value) => bail!("SYMBIKNOW_SENSES_BATCH must be at least 1, got {value}"),
            Err(_) => bail!("invalid literal for SYMBIKNOW_SENSES_BATCH: {raw:?}"),
        },
    }
}

/// `SYMBIKNOW_POINTER_WINDOW_WORDS`, default 128; 0 = whole passages.
pub fn window_words() -> Result<usize> {
    match env_nonempty("SYMBIKNOW_POINTER_WINDOW_WORDS") {
        None => Ok(DEFAULT_WINDOW_WORDS),
        Some(raw) => match raw.parse::<i64>() {
            Ok(value) if value >= 0 => Ok(value as usize),
            Ok(value) => bail!("SYMBIKNOW_POINTER_WINDOW_WORDS must be at least 0, got {value}"),
            Err(_) => bail!("SYMBIKNOW_POINTER_WINDOW_WORDS must be a whole number, got {raw:?}"),
        },
    }
}

/// `SYMBIKNOW_SENSES_THREADS`, default = available CPU count (at least 1).
pub fn intra_threads() -> Result<usize> {
    match env_nonempty("SYMBIKNOW_SENSES_THREADS") {
        None => Ok(std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4)),
        Some(raw) => match raw.parse::<usize>() {
            Ok(value) if value >= 1 => Ok(value),
            _ => bail!("SYMBIKNOW_SENSES_THREADS must be a whole number of at least 1, got {raw:?}"),
        },
    }
}

/// `SYMBIKNOW_SENSES_ORT_ARENA=1` enables the CPU arena + mem-pattern (can raise peak RSS).
/// Default off: on ORT 1.32 (shipped dylib) arena-on was not faster for Ask; older Python ORT differed.
pub fn ort_arena() -> bool {
    match env_nonempty("SYMBIKNOW_SENSES_ORT_ARENA") {
        Some(raw) => raw == "1" || raw.eq_ignore_ascii_case("true") || raw.eq_ignore_ascii_case("on"),
        None => false,
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Resident {
    All,
    One,
    /// Eyes and pointer may both stay loaded (Ask); change replaces them.
    Pair,
}

impl Resident {
    pub fn name(self) -> &'static str {
        match self {
            Resident::All => "all",
            Resident::One => "one",
            Resident::Pair => "pair",
        }
    }
}

/// `SYMBIKNOW_SENSES_RESIDENT`: `pair` (default; eyes+pointer together for Ask), `one`, or `all`.
pub fn resident() -> Result<Resident> {
    let mode = env_nonempty("SYMBIKNOW_SENSES_RESIDENT").unwrap_or_else(|| "pair".into()).to_lowercase();
    match mode.as_str() {
        "all" => Ok(Resident::All),
        "one" => Ok(Resident::One),
        "pair" => Ok(Resident::Pair),
        _ => bail!("SYMBIKNOW_SENSES_RESIDENT must be all, one or pair, got {mode:?}"),
    }
}

pub fn passage_text(filename: Option<&str>, text: &str) -> String {
    let title = match filename {
        Some(name) if !name.is_empty() => name,
        _ => "none",
    };
    format!("title: {title} | text: {text}")
}

fn query_word() -> &'static Regex {
    static WORD: OnceLock<Regex> = OnceLock::new();
    WORD.get_or_init(|| Regex::new(r"[a-z0-9]+").expect("static regex"))
}

fn words_of(text: &str) -> HashSet<&str> {
    query_word().find_iter(text).map(|m| m.as_str()).collect()
}

/// The `words`-word stretch of `text` (half-overlapping steps) holding the most distinct question words.
pub fn best_window(query: &str, text: &str, words: usize) -> String {
    let tokens: Vec<&str> = text.split_whitespace().collect();
    if words == 0 || tokens.len() <= words {
        return text.to_string();
    }
    let lowered_query = query.to_lowercase();
    let wanted: HashSet<&str> = words_of(&lowered_query)
        .into_iter()
        .filter(|word| word.len() > 2 && !COMMON.contains(word))
        .collect();
    let step = (words / 2).max(1);
    let (mut best, mut best_found) = (0usize, -1i64);
    let mut start = 0;
    while start < tokens.len() + step - words {
        let end = (start + words).min(tokens.len());
        let window = tokens[start..end].join(" ").to_lowercase();
        let found = words_of(&window).intersection(&wanted).count() as i64;
        if found > best_found {
            best = start;
            best_found = found;
        }
        start += step;
    }
    let end = (best + words).min(tokens.len());
    tokens[best..end].join(" ")
}

/// Estimated token count of one input (a text or a text pair) for budgeting, as in Python `_token_groups`.
fn estimated_tokens(parts: &[&str], limit: usize) -> usize {
    let chars: usize = parts.iter().map(|part| part.chars().count()).sum();
    limit.min(chars / CHARS_PER_TOKEN + 8)
}

/// Index groups of pairs, shortest first, each within `batch * max_tokens` estimated tokens.
pub fn token_groups(sense: Sense, pairs: &[(String, String)], batch: usize) -> Vec<Vec<usize>> {
    let limit = sense.max_tokens();
    let budget = batch * limit;
    let tokens: Vec<usize> = pairs.iter().map(|(a, b)| estimated_tokens(&[a, b], limit)).collect();
    let mut order: Vec<usize> = (0..pairs.len()).collect();
    order.sort_by_key(|&i| tokens[i]); // stable, like Python sorted()
    let mut groups = Vec::new();
    let mut current: Vec<usize> = Vec::new();
    for i in order {
        if !current.is_empty() && (tokens[i] * (current.len() + 1) > budget || current.len() == MAX_GROUP) {
            groups.push(std::mem::take(&mut current));
        }
        current.push(i);
    }
    if !current.is_empty() {
        groups.push(current);
    }
    groups
}

/// Eyes batches: longest text first (by characters), `batch` at a time.
pub fn eyes_batches(inputs: &[String], batch: usize) -> Vec<Vec<usize>> {
    let lengths: Vec<usize> = inputs.iter().map(|text| text.chars().count()).collect();
    let mut order: Vec<usize> = (0..inputs.len()).collect();
    order.sort_by_key(|&i| std::cmp::Reverse(lengths[i]));
    order.chunks(batch).map(|chunk| chunk.to_vec()).collect()
}

/// Scale one row to unit length (zero rows stay zero).
pub fn l2_normalize(row: &mut [f32]) {
    let norm = row.iter().map(|v| v * v).sum::<f32>().sqrt();
    if norm > 0.0 {
        for value in row {
            *value /= norm;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn passage_text_defaults_title() {
        assert_eq!(passage_text(None, "hi"), "title: none | text: hi");
        assert_eq!(passage_text(Some(""), "hi"), "title: none | text: hi");
        assert_eq!(passage_text(Some("a.md"), "hi"), "title: a.md | text: hi");
    }

    #[test]
    fn short_text_is_unwindowed() {
        assert_eq!(best_window("q", "a b c", 5), "a b c");
        assert_eq!(best_window("q", "a  b   c", 0), "a  b   c");
    }

    #[test]
    fn picks_window_with_query_words() {
        let filler = "x ".repeat(40);
        let text = format!("{filler}needle rust {filler}");
        let picked = best_window("where is the needle rust", &text, 10);
        assert!(picked.contains("needle"));
        assert!(picked.split_whitespace().count() <= 10);
    }

    #[test]
    fn groups_are_shortest_first_and_cover_everything() {
        let pairs: Vec<(String, String)> =
            (0..10).map(|i| ("q".repeat(i * 30), "p".repeat(i * 30))).collect();
        let groups = token_groups(Sense::Pointer, &pairs, 2);
        let mut seen: Vec<usize> = groups.iter().flatten().copied().collect();
        assert_eq!(seen[0], 0);
        seen.sort();
        assert_eq!(seen, (0..10).collect::<Vec<_>>());
    }

    #[test]
    fn eyes_batches_longest_first() {
        let inputs = vec!["a".to_string(), "abc".to_string(), "ab".to_string()];
        assert_eq!(eyes_batches(&inputs, 2), vec![vec![1, 2], vec![0]]);
    }

    #[test]
    fn normalizes() {
        let mut row = [3.0, 4.0];
        l2_normalize(&mut row);
        assert!((row[0] - 0.6).abs() < 1e-6 && (row[1] - 0.8).abs() < 1e-6);
    }
}
