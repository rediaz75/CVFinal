// Lints Markdown docs: (1) each knowledge note under */docs/ cites at least one https source,
// (2) relative links resolve to existing files, (3) headings are sentence case (warning only).
// Usage: node docs-lint.js <dir> [more dirs...]
// A file containing the marker `docs-lint: links-relative-to-repo-root` has its relative links checked from the repo root.
'use strict';
const fs = require('fs'); const path = require('path');
const ALLOWED_CAPS = /^(OpenCV|OpenCV\.js|WebAssembly|Wasm|IndexedDB|Netlify|Chrome|Chromium|DevTools|Apple|HIG|MDN|CSP|CSS|HTML|JavaScript|API|APIs|UI|UX|B\/W|Mat|MatVector|Liquid|Glass|Google|Playwright|WCAG|SRI|README|EXIF|JPEG|PNG|WebP|Blob|Blobs|URL|URLs|HTTP|HTTPS|SHA-256|ES|M\d|S\d+|Canny|Douglas-Peucker|VoiceOver|Safari|Firefox|Edge|Node\.js|TOML|Y4M|Emscripten|Sable|Wren|Deploy|Preview|Previews|Permissions-Policy|SharedArrayBuffer|Claude|Code|Sonnet|Opus|Haiku|I|OK|Esc|Undo|Done|Cancel|Delete|All|Scanner|Getting|Close|SF|TL|TR|BR|BL|A|AA|Full|Keyboard|Access|Reduce|Motion|Increase|Contrast|Dark|Mode|Settings|Library|Capture|Adjust|Review|Save|Scan|Upload|Photo|Ready)$/;
let errors = 0, warnings = 0, files = 0;
function walk(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  if (['node_modules', '.cache', '.git', 'test-results'].includes(e.name)) continue;
  const p = path.join(d, e.name); e.isDirectory() ? walk(p, out) : p.endsWith('.md') && out.push(p); } return out; }
for (const root of process.argv.slice(2)) for (const f of walk(path.resolve(root))) {
  files++; const text = fs.readFileSync(f, 'utf8'); const rel = path.relative(process.cwd(), f);
  const inCode = (s) => s.replace(/```[\s\S]*?```/g, '');
  if (/[\\/]docs[\\/][^\\/]+\.md$/.test(f) && /knowledge[\\/]/.test(f) && !/https:\/\/\S+/.test(text)) { console.log(`ERROR ${rel}: no https source link`); errors++; }
  // A file meant to be copied to the repo root (e.g. a README excerpt) can declare that its links are root-relative.
  const base = text.includes('docs-lint: links-relative-to-repo-root') ? path.resolve(__dirname, '../../../..') : path.dirname(f);
  for (const m of inCode(text).matchAll(/\]\(((?!https?:|mailto:|#)[^)\s]+)\)/g)) {
    const target = path.resolve(base, decodeURIComponent(m[1].split('#')[0]));
    if (!fs.existsSync(target)) { console.log(`ERROR ${rel}: broken link ${m[1]}`); errors++; }
  }
  for (const m of inCode(text).matchAll(/^#{1,6} (.+)$/gm)) {
    const words = m[1].replace(/[`*"“”()]/g, '').split(/\s+/).slice(1).filter((w) => /^[A-Z][a-z]/.test(w) && !ALLOWED_CAPS.test(w.replace(/[:,.?!]$/, '')));
    if (words.length >= 2) { console.log(`warn  ${rel}: heading may not be sentence case: "${m[1]}"`); warnings++; }
  }
}
console.log(`${files} files, ${errors} error(s), ${warnings} warning(s)`);
process.exitCode = errors ? 1 : 0;
