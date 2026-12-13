use crate::error::{Error, Result};
use crate::types::{DocumentRecord, PageOffset, SearchEvidence, SearchMatch, SearchOptions, SearchResult};
use grep_regex::RegexMatcherBuilder;
use grep_searcher::{BinaryDetection, SearcherBuilder, Sink, SinkContext, SinkMatch};
use std::collections::BTreeMap;
use std::io;
use std::path::Path;
use std::time::Instant;

const MAX_QUERY_LEN: usize = 2048;

pub fn grep_documents(
    text_dir: &Path,
    docs: &[DocumentRecord],
    options: &SearchOptions,
) -> Result<SearchResult> {
    let started = Instant::now();
    let query = options.query.trim();
    if query.is_empty() {
        return Err(Error::InvalidInput("Search query must not be empty".into()));
    }
    if query.len() > MAX_QUERY_LEN {
        return Err(Error::InvalidInput(format!(
            "Search query exceeds {MAX_QUERY_LEN} characters"
        )));
    }

    let limit = options.limit.clamp(1, 100);
    let max_per_file = options.max_per_file.clamp(1, 50);
    let context_lines = options.context_lines.min(10);

    let mut builder = RegexMatcherBuilder::new();
    builder
        .case_insensitive(options.case_insensitive)
        .fixed_strings(!options.regex)
        .word(options.word_regexp);

    let matcher = builder
        .build(query)
        .map_err(|e| Error::InvalidInput(format!("Invalid search pattern: {e}")))?;

    let mut searcher = SearcherBuilder::new()
        .binary_detection(BinaryDetection::quit(b'\x00'))
        .line_number(true)
        .before_context(context_lines)
        .after_context(context_lines)
        .build();

    let mut matches = Vec::new();
    let mut total_matches = 0usize;
    let mut truncated = false;

    for doc in docs {
        let path = text_dir.join(format!("{}.txt", doc.document_id));
        if !path.exists() {
            continue;
        }

        let mut sink = FileSink::new(max_per_file);
        if searcher.search_path(&matcher, &path, &mut sink).is_err() {
            continue;
        }
        if sink.hits.is_empty() {
            continue;
        }

        total_matches += sink.total_hits;
        let evidence: Vec<SearchEvidence> = sink
            .hits
            .into_iter()
            .map(|hit| {
                let page = page_for_line(&doc.page_offsets, hit.line_number);
                SearchEvidence {
                    evidence_id: format!("{}:{}:L{}", doc.document_id, doc.version, hit.line_number),
                    line_number: hit.line_number,
                    page,
                    text: hit.context_text,
                    match_text: hit.match_line,
                }
            })
            .collect();

        matches.push(SearchMatch {
            document_id: doc.document_id.clone(),
            version: doc.version.clone(),
            filename: doc.filename.clone(),
            mime_type: doc.mime_type.clone(),
            folder: doc.folder.clone(),
            group_name: doc.group_name.clone(),
            written_by: doc.written_by.clone(),
            match_count: sink.total_hits,
            evidence,
        });

        if matches.len() >= limit {
            truncated = true;
            break;
        }
    }

    // Sort by match_count descending, keeping recency tie-break from SQLite order.
    matches.sort_by(|a, b| b.match_count.cmp(&a.match_count));

    Ok(SearchResult {
        query: query.to_string(),
        mode: if options.regex { "regex" } else { "grep" }.to_string(),
        total_matches,
        truncated,
        elapsed_ms: started.elapsed().as_millis() as u64,
        matches,
    })
}

fn page_for_line(offsets: &[PageOffset], line: usize) -> Option<usize> {
    offsets
        .iter()
        .find(|p| line >= p.start_line && line <= p.end_line)
        .map(|p| p.page)
}

struct Hit {
    line_number: usize,
    match_line: String,
    context_text: String,
}

struct FileSink {
    max_hits: usize,
    total_hits: usize,
    lines: BTreeMap<usize, String>,
    matched_lines: Vec<(usize, String)>,
    hits: Vec<Hit>,
}

impl FileSink {
    fn new(max_hits: usize) -> Self {
        Self {
            max_hits,
            total_hits: 0,
            lines: BTreeMap::new(),
            matched_lines: Vec::new(),
            hits: Vec::new(),
        }
    }

    fn flush_group(&mut self) {
        if self.matched_lines.is_empty() {
            self.lines.clear();
            return;
        }
        let context_text: String = self
            .lines
            .iter()
            .map(|(ln, txt)| format!("{ln}: {txt}"))
            .collect::<Vec<_>>()
            .join("\n");

        for (ln, match_line) in self.matched_lines.drain(..) {
            if self.hits.len() < self.max_hits {
                self.hits.push(Hit {
                    line_number: ln,
                    match_line,
                    context_text: context_text.clone(),
                });
            }
        }
        self.lines.clear();
    }
}

impl Sink for FileSink {
    type Error = io::Error;

    fn matched(
        &mut self,
        _searcher: &grep_searcher::Searcher,
        mat: &SinkMatch<'_>,
    ) -> std::result::Result<bool, Self::Error> {
        self.total_hits += 1;
        let ln = mat.line_number().unwrap_or(0) as usize;
        let text = String::from_utf8_lossy(mat.bytes())
            .trim_end_matches(&['\r', '\n'][..])
            .to_string();
        self.lines.insert(ln, text.clone());
        self.matched_lines.push((ln, text));
        Ok(true)
    }

    fn context(
        &mut self,
        _searcher: &grep_searcher::Searcher,
        ctx: &SinkContext<'_>,
    ) -> std::result::Result<bool, Self::Error> {
        let ln = ctx.line_number().unwrap_or(0) as usize;
        let text = String::from_utf8_lossy(ctx.bytes())
            .trim_end_matches(&['\r', '\n'][..])
            .to_string();
        self.lines.insert(ln, text);
        Ok(true)
    }

    fn context_break(
        &mut self,
        _searcher: &grep_searcher::Searcher,
    ) -> std::result::Result<bool, Self::Error> {
        self.flush_group();
        Ok(self.hits.len() < self.max_hits)
    }

    fn finish(
        &mut self,
        _searcher: &grep_searcher::Searcher,
        _finish: &grep_searcher::SinkFinish,
    ) -> std::result::Result<(), Self::Error> {
        self.flush_group();
        Ok(())
    }
}
