# QA worked examples: real Playwright Test specs (run and verified)

Setup once (no browser download; uses the preinstalled Chromium):

```bash
cd knowledge/qa-test-engineer/examples && npm install
```

```bash
python3 fixtures/make-fixtures.py
```

```bash
bash ../../_tools/get-opencv.sh
```

Run:

```bash
npx playwright test --trace off
```

| File | What it is |
|---|---|
| `playwright.config.js` | `webServer` = our static server with `/vendor/` (opencv.js) and `/cv/` (reference pipeline) mounted; fake camera flags in `launchOptions`; `trace: 'off'` |
| `app/` | A ~60-line app under test: upload or camera → classic worker (opencv.js) → IndexedDB → library list |
| `fixtures/` | `make-fixtures.py` makes `receipt.png` (perspective page) and `page.y4m` (fake camera, git-ignored), with ground truth in `labels.json` |
| `specs/scan-flow.spec.js` | 4 specs: upload → detected (≤ 2 % error) → saved → survives reload; fake camera → detected (< 8 px); 40 scans with no heap growth; axe WCAG 2.x A/AA = 0 violations |

Verified 2026-12-04: **4 passed (7.3 s)**.

Mutation check of the leak spec: with `rgba.delete()` removed from `app/worker.js` the spec fails
(`Expected: 134217728, Received: 268435456`). With 20 scans instead of 40, the same mutant **passed**, which is why the loop
is 40 (see `../docs/03-cv-accuracy-leaks-persistence.md`).

Bug the specs caught while writing this example: the status said "Scan saved" but the library list stayed empty,
because `Object.assign(li, { dataset: … })` throws on the read-only `dataset`. The persistence assertion caught it.
