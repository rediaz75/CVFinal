// Verifies every vendored file against the SHA-256 recorded in its folder's SOURCE.md.
// Usage: node verify-vendor.js <vendor-dir>     (exit code 1 on any mismatch or missing hash)
// SOURCE.md format (one line per file):  | opencv.js | 10872779 | sha256:<64 hex> |
'use strict';
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const vendorDir = path.resolve(process.argv[2] || 'vendor');
let failures = 0, checked = 0;
for (const pkg of fs.readdirSync(vendorDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const dir = path.join(vendorDir, pkg.name), sourceMd = path.join(dir, 'SOURCE.md');
  if (!fs.existsSync(sourceMd)) { console.log(`FAIL  ${pkg.name}: no SOURCE.md`); failures++; continue; }
  const rows = [...fs.readFileSync(sourceMd, 'utf8').matchAll(/^\|\s*([^|\s]+)\s*\|\s*(\d+)\s*\|\s*sha256:([0-9a-f]{64})\s*\|/gm)];
  const listed = new Set(rows.map((r) => r[1]));
  for (const f of fs.readdirSync(dir).filter((f) => f !== 'SOURCE.md' && !listed.has(f))) { console.log(`FAIL  ${pkg.name}/${f}: not listed in SOURCE.md`); failures++; }
  for (const [, file, size, want] of rows) {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) { console.log(`FAIL  ${pkg.name}/${file}: missing`); failures++; continue; }
    const buf = fs.readFileSync(p); const got = crypto.createHash('sha256').update(buf).digest('hex'); checked++;
    const ok = got === want && buf.length === Number(size);
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${pkg.name}/${file}  ${buf.length} bytes  sha256:${got.slice(0, 16)}…${ok ? '' : `  (expected ${size} bytes, ${want.slice(0, 16)}…)`}`);
    if (!ok) failures++;
  }
}
console.log(`${checked} file(s) checked, ${failures} problem(s)`);
process.exitCode = failures ? 1 : 0;
