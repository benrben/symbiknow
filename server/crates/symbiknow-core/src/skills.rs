use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct SkillSummary {
    pub name: &'static str,
    pub description: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct SkillDoc {
    pub name: &'static str,
    pub description: &'static str,
    pub content: &'static str,
}

const SKILLS: &[SkillDoc] = &[
    SkillDoc {
        name: "project-brain",
        description: "Keep project memory in product/, decisions/, and experience/ with INDEX.md, status lifecycles, truth hierarchy, and check_brain validation.",
        content: r#"# Project Brain (Symbiknow MCP)

Keep approved project memory organized in three folders under your Brain scope (for example `Factories / <Factory> / product`, `decisions`, `experience`). Never store secrets or personal data. Each folder needs an `INDEX.md`.

## 1. Folder boundaries

| Folder | Answers | Holds | Mutability |
| --- | --- | --- | --- |
| `product` | What must be true | Personas, business contracts, acceptance criteria, invariants | Living. Edit in place with `edit_text` to match current truth. |
| `decisions` | Why, and at what cost | One ADR per file (`NNNN-short-title.md`), with `## Rejected Alternatives` | Append-only. After acceptance, edit only status lines (`Status:` / `Superseded by:`). |
| `experience` | What broke, and the guardrail | One scar per file: `**Trigger:**`, `**What Broke:**`, `**Rule:**` (≤ 15 lines) | Short. Consolidate and prune above 30 entries. |

Use `read_skill(name="project-brain-templates")` for exact file templates.

## 2. Lifecycle

Every record has exactly one status line near the top: `Status: Active`, `Status: Superseded`, or `Status: Deprecated`.
- **Active:** current. Follow it.
- **Superseded:** replaced. Add `Superseded by: <file>` and follow that file to an Active record.
- **Deprecated:** no longer applies. Delete Deprecated `experience` entries at the next consolidation; OCFL keeps the version history.

## 3. Discovery: read only what the work needs

Never load the whole brain into context.
- **Editing existing code:** Call `lookup_rules(path="<repo-relative-path>")` to find Active records whose `Applies to:` header matches. Also read any `@brain:` target referenced in the code.
- **Starting a new task:** Read `INDEX.md` in `product`, `decisions`, and `experience` (`list_documents` + `read_text`), then open only files whose one-line summary matches.
- **Searching across all docs:** Use `search(query=...)` (instant in-process `ripgrep`: literal or regex, English/Hebrew/code).

## 4. Truth hierarchy

1. **`product` overrides the code.** Treat a mismatch as a possible bug; verify the named `Source:` before changing anything.
2. **`decisions` overrides your preferences.** Do not revive a rejected alternative because it looks cleaner.
3. **`experience` is a hard guardrail.** Follow its `**Rule:**` even when an intuitive fix looks better.

**Hard stop:** If the brain and existing code directly conflict, stop, report both sides, and ask.

## 5. Verification & gated write-back

Run `check_brain()` after every brain edit and before handoff. Fix all errors before finishing.
Propose or write updates only when:
- You fixed a non-trivial bug (cause far from symptom, or intuitive fix failed) → `experience` (≤ 15 lines).
- A product invariant, contract, or acceptance criterion changed → `product` (edit in place).
- You made a cross-cutting trade-off or rejected a major alternative → `decisions` (new ADR with `## Rejected Alternatives`).

Update the folder's `INDEX.md` in the same task whenever you add, rename, or remove a record.
"#,
    },
    SkillDoc {
        name: "project-brain-templates",
        description: "Exact Markdown templates for INDEX.md, decisions/, product/, and experience/ records.",
        content: r#"# Project Brain Templates

Keep every heading and label; `check_brain` validates them.

## INDEX.md (one in each folder)

```markdown
# Decisions

- [0004 Optimistic UI for cart edits](0004-optimistic-ui.md) — why cart edits show before the server confirms
- [0002 One write queue](0002-one-write-queue.md) — Superseded by 0004
```

## decisions/NNNN-short-title.md

```markdown
# NNNN. Short title

Status: Active
Date: YYYY-MM-DD
Supersedes: none
Applies to: <paths or features>

## Context

The force behind the choice.

## Decision

What was decided.

## Rejected Alternatives

- **Option.** Why it lost, and what would break if brought back.

## Consequences

What is easier, what is harder, and what to watch.
```

## product/feature.md

```markdown
# Feature name

Status: Active
Applies to: <paths>
Source: <ticket, specification, or person>
Review by: YYYY-MM-DD

## Personas

Who uses this feature and what they need.

## Invariants

### Invariant name

The rule, with numbers and units.

## Contracts

### System or field name

Direction: upstream | downstream. Schema: <path or URL>. Owner: <team>.

## Acceptance Criteria

### Criterion name

Given <state>, when <action>, then <result>.
```

## experience/short-title.md (max 15 lines)

```markdown
# Short title

Status: Active
Applies to: <paths, tools, or commands>

**Trigger:** When <situation>.

**What Broke:** <failure mode and why the intuitive fix failed>.

**Rule:** <The concrete guardrail to follow instead>.
```
"#,
    },
    SkillDoc {
        name: "factory-brain",
        description: "Start here for Factory Anything agents connected to the Brain server.",
        content: r#"# Factory Brain

You are connected to a zero-ML Symbiknow Brain server (`v0.2.1`, OCFL originals + instant `ripgrep` search + `project-brain` structure).

1. **Read `project-brain` first:** Call `read_skill(name="project-brain")` and `read_skill(name="project-brain-templates")`.
2. **Scope:** Your Bearer key restricts which folders you may read and write (typically `Factories / <Factory>` and `Shared`). Unfiled documents are admin-only.
3. **Orient fast:**
   - Call `lookup_rules(path="<file>")` before editing code.
   - Read `INDEX.md` in `product`, `decisions`, and `experience`.
   - Call `search(query=..., regex=...)` for instant literal/regex grep (supports English, Hebrew, and code).
4. **Write safely:**
   - Upload new files into a writable folder with `upload(folder=..., filename=..., content=...)`.
   - Always read first and pass `expected_version` to `edit_text`. On conflict, re-read and retry.
   - Every commit stamps your `written_by` (`factory`, `job`, `agent`) and bumps OCFL version (`v1`, `v2`, ...).
5. **Verify:** Run `check_brain(folder=...)` after updating brain records.
"#,
    },
    SkillDoc {
        name: "symbiknow-searching",
        description: "How to get high recall with instant in-process ripgrep search and lookup_rules.",
        content: r#"# Searching Symbiknow (`rg`)

Symbiknow searches extracted UTF-8 text synchronously using the `ripgrep` engine (typically 5–15 ms, zero staleness).

- **Exact / literal (default):** `search(query="expected_version")` — case-insensitive by default.
- **Regex alternation (generate-then-grep):** If a literal search misses, combine synonyms and word forms in one call: `search(query="deploy(ment)?\\s+time(d)?\\s*out", regex=true)`.
- **Word boundary:** `search(query="auth", word_regexp=true)`.
- **Path-scoped rules:** `lookup_rules(path="src/auth/login.ts")` returns all Active `product`, `decisions`, and `experience` docs matching that path.
- **Multilingual:** Works natively on English, Hebrew, and code without models.
"#,
    },
    SkillDoc {
        name: "symbiknow-writing",
        description: "Safe versioned writes, optimistic locking, and image descriptions.",
        content: r#"# Writing to Symbiknow

- **Create:** `upload(filename="0001-arch.md", folder="Factories / A / decisions", content="...")`.
- **Update text:** Call `read_text(document_id=...)` to get the current `version`, then call `edit_text(document_id=..., content=..., expected_version="v1")`. On `Expected v1, found v2`, re-read, merge, and retry.
- **Images:** Searchable only via their description. Provide `description` on `upload` or update it with `describe(document_id=..., description=...)`.
- **Delete:** `remove_file(document_id=..., expected_version=...)` (requires `can_delete` permission).
- **Check:** After editing `product`, `decisions`, or `experience` docs, run `check_brain()`.
"#,
    },
];

pub fn list_skills() -> Vec<SkillSummary> {
    SKILLS
        .iter()
        .map(|s| SkillSummary {
            name: s.name,
            description: s.description,
        })
        .collect()
}

pub fn read_skill(name: &str) -> Option<&'static SkillDoc> {
    SKILLS.iter().find(|s| s.name == name)
}
