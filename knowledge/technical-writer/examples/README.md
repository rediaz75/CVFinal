# Technical writer worked examples

| Example | Shows | Verified |
|---|---|---|
| `01-troubleshooting-page.md` | Symptom-first, sentence-case headings; conditions before instructions; numbered steps; UI in **bold**; keys in code; fixes from least to most destructive; DevTools steps quoted from Chrome's IndexedDB page | linted |
| `02-readme-excerpt.md` | One-paragraph "what it does"; one command per code block; "how it works" as a numbered sequence; descriptive link text | linted (root-relative links resolve) |
| `03-docs-lint/docs-lint.js` | Checks every `knowledge/*/docs/*.md` note cites an https source, all relative links resolve, and headings look sentence case | `node knowledge/technical-writer/examples/03-docs-lint/docs-lint.js knowledge` → **67 files, 0 errors, 2 warnings** (2026-12-04) |

What the lint caught on its first run (all fixed): a note with no source link, a broken placeholder link, an example
README whose links are meant for the repo root, and a note where a shell heredoc had swallowed a code span. Run it before
every docs commit. The warnings are proper nouns ("Content Security Policy"), which are fine.
