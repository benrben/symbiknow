/** One search as a person set it up: the text and the three switches the brain's `search` action understands. */
export type SearchRequest = {
  query: string;
  /** The text is a regular expression, not plain text. */
  regex: boolean;
  caseInsensitive: boolean;
  /** Match whole words only. */
  wholeWord: boolean;
};

export const plainRequest = (query: string): SearchRequest => ({ query, regex: false, caseInsensitive: true, wholeWord: false });

/** The body of the brain's `search` action. An empty folder or group means "everywhere", so only real ones are sent. */
export function searchBody(request: SearchRequest, scope: { folder?: string; group?: string }) {
  return {
    query: request.query,
    regex: request.regex,
    case_insensitive: request.caseInsensitive,
    word_regexp: request.wholeWord,
    context_lines: 2,
    limit: 100,
    ...(scope.folder ? { folder: scope.folder } : {}),
    ...(scope.group ? { group: scope.group } : {}),
  };
}

/** The pattern that marks the matched words in a result line (the same words the brain matched), or nothing when the text is not a valid pattern. */
export function highlightPattern(request: SearchRequest): RegExp | undefined {
  try {
    const source = request.regex ? request.query : request.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // \b only knows ASCII letters, so a whole word is "not next to another letter or digit" (Hebrew and the rest of Unicode work).
    const wrapped = request.wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])` : source;
    return new RegExp(wrapped, "gu" + (request.caseInsensitive ? "i" : ""));
  } catch {
    return undefined;
  }
}
