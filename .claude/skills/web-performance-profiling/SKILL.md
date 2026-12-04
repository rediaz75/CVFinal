---
name: web-performance-profiling
description: "Measure and fix performance for the scanner: engine load time, scan latency, main-thread long tasks, Wasm heap growth, transfer sizes. Use with Chrome DevTools Performance/Memory/Network panels and the Task Manager."
metadata:
  roster-id: S20
  owner: wasm-expert
  shared-by: [wasm-expert, qa-test-engineer, netlify-deploy-engineer]
---
# Web performance profiling

## Budgets
- opencv.js transfer ≤ 3.5 MB compressed. `ready` ≤ 5 s on desktop, ≤ 15 s on throttled 4G.
- detect ≤ 150 ms desktop / 500 ms phone, on the ~1000 px copy.
- full scan of 12 MP ≤ 1.5 s desktop / 4 s phone.
- No main-thread task > 100 ms. Heap flat after warm-up.

## How to measure
- `performance.mark/measure` around load, detect, scan and save. Log them in dev builds and show them in the troubleshooting screen.
- **Performance panel:** record a scan. Long tasks on the main thread are a bug (cv must be in the worker). The worker appears as its own track.
- **Network:** throttle to Fast 4G. Check that `content-encoding` is br/gzip and the transfer size is right. On the second load, the vendor file should come from the cache.
- **Memory / Task Manager (Shift+Esc):** watch the memory of the tab and the dedicated worker across 20 scans.
- **Sources → Threads:** pause the worker to see where a slow scan spends its time.

## Typical fixes
- Detect on a downscaled copy.
- Cap the input at 4000 px.
- Reuse the worker.
- Avoid unnecessary `clone()`.
- Use the INTER_AREA resize.
- Encode the thumbnail from the downscaled result, not the full size.
- Lazy-load full images in the library.
- Revoke object URLs.
