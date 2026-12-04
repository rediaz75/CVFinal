# Fake camera and accessibility scans

**Sources:**
- WebRTC "Testing" (Chrome flags): https://webrtc.github.io/webrtc-org/testing/
- Playwright "Accessibility testing": https://playwright.dev/docs/accessibility-testing
- axe-core rule tags: https://www.deque.com/axe/core-documentation/api-documentation/#axecore-tags

## Fake camera (WebRTC testing page)
- `--use-fake-device-for-media-stream`: use a synthetic camera instead of real hardware.
- `--use-fake-ui-for-media-stream`: auto-accept the permission prompt.
- "`--use-file-for-fake-video-capture=path/to/file.y4m` feeds a Y4M test file to `getUserMedia()` instead of live camera
  input." Make one with ffmpeg (`fixtures/make-fixtures.py`), keep it short (3 frames, about 1.4 MB at 640×480), and git-ignore it.
- Measured: under the fake camera the frame is the y4m's exact size (640×480), so detection accuracy can be asserted in pixels.
- Denied path: `--deny-permission-prompts` gave **NotSupportedError** in headless Chromium, not `NotAllowedError`. A
  `Permissions-Policy: camera=()` response header reliably gives `NotAllowedError` (frontend-engineer example 02).

## Accessibility (Playwright + axe)
- "The following examples rely on the `@axe-core/playwright` package". Pattern:
  `const results = await new AxeBuilder({ page }).analyze(); expect(results.violations).toEqual([]);`
- "`AxeBuilder.analyze()` will scan the page *in its current state* when you call it. To scan parts of a page that are
  revealed based on UI interactions, use Locators to interact with the page before invoking analyze()". So scan each
  state: home, capture, adjust sheet open, alert open.
- Constrain to WCAG with `.withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'])`. Use `.include()`/`.exclude()`
  for parts of the page. Prefer fixing over `disableRules()`.
- Automated scans don't replace manual checks: keyboard-only flows (Wren's example 02) and contrast over glass
  (Sable's example 02).
