# The doc set for this project, and how we keep it true

**Sources:**
- Google style guide, "Lists" (numbered lists for sequences): https://developers.google.com/style/lists
- Google style guide, "Cross-references and linking": https://developers.google.com/style/cross-references
- Netlify Docs, deploy contexts (preview URLs are different origins): https://docs.netlify.com/deploy/deploy-overview/
- MDN, storage quotas (private windows, eviction): https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

| Doc | Reader | Must contain |
|---|---|---|
| `README.md` | course staff, developers | What it does (one paragraph), live URL, how to run locally (one command per block), architecture diagram, team/agents link, limits |
| `docs/user-guide.md` | end users | Scan, adjust corners, choose mode, save, export, delete. One task per section, numbered steps |
| `docs/troubleshooting.md` | end users | Symptom-first headings ("The scanner never finishes loading"); fixes in order of effort; DevTools steps last |
| `docs/course-report.md` | instructors | Problem, CV pipeline with the theory (Canny, contours, homography, adaptive threshold), results on the fixture set, limitations |

Keeping it true:
- Every command in a doc is copied from a command we ran. Every number (sizes, timings) gives its date and source.
- Run `examples/03-docs-lint/docs-lint.js` on `docs/` and `knowledge/`: it checks that each note has a source link, relative
  links resolve, and headings are sentence case.
- Facts that change by browser or deploy (quota %, file sizes) link to the source rather than being restated without a date.
