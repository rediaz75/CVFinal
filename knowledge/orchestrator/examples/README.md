# Orchestrator worked examples

| Example | Shows | Verified |
|---|---|---|
| `01-delegation-prompt.md` | A complete task message: the expert starts with a fresh context, so the frozen API is pasted in, with do/don't, testable done-when and the report format | Checked against ownership by example 04 |
| `02-m1-batch-plan.json` | M1 as batches: three experts in parallel on frozen interfaces, then QA after them | `check-plan.js` passes |
| `03-handoff-routing.md` | Turning a `Handoff` block into the next delegations: paste, don't point; batch shared-file owners; log the decision | — |
| `04-check-batch-plan/` | `check-plan.js` enforces known agents, CLAUDE.md ownership, no shared writes in a batch, and needs only on frozen interfaces or earlier batches | `node knowledge/orchestrator/examples/04-check-batch-plan/run.js` gives 5/5 PASS (2026-12-04) |

Its first run found a real mistake in example 02: the IndexedDB expert was given `tests/db.spec.js`, but `tests/` belongs
to qa-test-engineer. The fix moved the test to QA in batch M1-b and turned it into a handoff. Run the checker on every
batch plan before delegating.
