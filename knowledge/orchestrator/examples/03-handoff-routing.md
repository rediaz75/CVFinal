# Example: routing a handoff

**What came back.** This is part of the wasm-expert's M1 report.

> **Handoff**
> - **To:** frontend-engineer. **Need:** show "Getting the scanner ready…" until `client.ready` resolves. If it rejects,
>   show the engine-failed state. **Detail:** `ready` rejects after 30 s with `Error('engine-timeout')`.
> - **To:** netlify-deploy-engineer. **Need:** serve `/vendor/opencv-4.12.0/opencv.js` with
>   `Cache-Control: public, max-age=31536000, immutable`. **Detail:** 10,872,779 bytes, measured.

**What the orchestrator does.**

1. **Decide or forward.** Both are within the receivers' ownership and need no user decision, so forward them.
2. **Paste the detail, don't point at it.** The next frontend-engineer delegation contains:
   "Interface from wasm-expert (verbatim): `client.ready` is a Promise. It rejects after 30 s with
   `Error('engine-timeout')`. Wren's copy for that state is in `design/states.md` § Engine failed."
3. **Check for conflicts.** The cache rule touches `_headers`, which netlify-deploy-engineer owns. The CSP values in the
   same file come from security-privacy-reviewer. Put both in one netlify batch so they don't edit the file in parallel.
4. **Record it.** Add a line to `docs/decisions.md`: "2026-12-04: engine timeout = 30 s (wasm-expert); UI shows
   engine-failed state on rejection."

**What the orchestrator does not do.** It does not tell the frontend-engineer "see the wasm report". The frontend-engineer
never saw that report.
