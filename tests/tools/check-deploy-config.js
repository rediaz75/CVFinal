// Validates netlify.toml and app/_headers against the deploy rules, then checks the headers actually SERVED by
// tests/tools/serve.js (which applies app/_headers like Netlify). Also runs the >10 MB file check.
// Usage: node tests/tools/check-deploy-config.js        (exit 1 on any FAIL)
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http'); const { execFileSync } = require('child_process');
const { parseHeaders, headersFor } = require('./headers-parser');
const { serve } = require('./serve');
const REPO = path.resolve(__dirname, '../..');
let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`); };

const toml = JSON.parse(execFileSync('python3', ['-I', '-c', 'import json,sys,tomllib;print(json.dumps(tomllib.load(open(sys.argv[1],"rb"))))', path.join(REPO, 'netlify.toml')]).toString());
check('netlify.toml parses as TOML', true, JSON.stringify(toml.build));
check('publish directory is "app"', toml.build && toml.build.publish === 'app');
check('no build command (static site)', !toml.build.command);
check('headers defined in ONE place (app/_headers, no [[headers]])', !toml.headers);
const pub = path.join(REPO, toml.build.publish);
check('publish dir has index.html and _headers', fs.existsSync(path.join(pub, 'index.html')) && fs.existsSync(path.join(pub, '_headers')));
check('docs/, knowledge/, tests/ are outside the publish dir', ['docs', 'knowledge', 'tests', '.claude'].every((d) => !fs.existsSync(path.join(pub, d))));

const rules = parseHeaders(fs.readFileSync(path.join(pub, '_headers'), 'utf8'));
const IGNORED = ['accept-ranges', 'age', 'allow', 'alt-svc', 'connection', 'content-encoding', 'content-length', 'content-range', 'date', 'location', 'server', 'set-cookie', 'trailer', 'transfer-encoding', 'upgrade'];
const bad = rules.flatMap((r) => Object.keys(r.headers).filter((h) => IGNORED.includes(h)).map((h) => `${r.path}: ${h}`));
check('_headers parses, no headers Netlify ignores', rules.length > 0 && bad.length === 0, `${rules.length} rules ${bad.join(', ')}`);
const page = headersFor(rules, '/index.html'), csp = page['content-security-policy'] || '';
check("CSP allows opencv.js ('wasm-unsafe-eval' + 'unsafe-eval')", /script-src[^;]*'wasm-unsafe-eval'[^;]*'unsafe-eval'/.test(csp));
check('CSP has no third-party hosts and no inline script/style', !/https?:\/\//.test(csp) && !/unsafe-inline/.test(csp));
check('.wasm rule gives application/wasm', headersFor(rules, '/vendor/opencv-9.9.9/opencv_js.wasm')['content-type'] === 'application/wasm');

// No inline <script> or <style> or style="" in published HTML (they would be blocked by the CSP).
for (const f of fs.readdirSync(pub).filter((f) => f.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(pub, f), 'utf8');
  const inline = /<script(?![^>]*\bsrc=)[^>]*>/i.test(html) || /<style[\s>]/i.test(html) || /\sstyle\s*=/i.test(html) || /\son[a-z]+\s*=/i.test(html);
  check(`${f}: no inline script/style/handlers`, !inline);
  const ext = [...html.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(https?:)?\/\//gi)];
  check(`${f}: no third-party subresources`, ext.length === 0);
}

// Size check: Netlify warns about files over 10 MB.
const big = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (fs.statSync(p).size > 10 * 1000 * 1000) big.push(`${path.relative(pub, p)} ${(fs.statSync(p).size / 1e6).toFixed(2)} MB`); } })(pub);
check('only the known >10 MB file (opencv.js, accepted risk D-04)', big.length === 1 && big[0].startsWith('vendor/opencv-4.12.0/opencv.js'), big.join('; '));

(async () => {
  const srv = await serve({ port: 0 });
  const head = (p) => new Promise((res) => http.request(srv.url + p, { method: 'HEAD' }, (r) => { r.resume(); res({ status: r.statusCode, h: r.headers }); }).end());
  try {
    const idx = await head('/'), wk = await head('/scanner.worker.js'), eng = await head('/vendor/opencv-4.12.0/opencv.js'), hdr = await head('/_headers');
    check('served / has the CSP', idx.h['content-security-policy'] === csp);
    check('served worker has the same CSP', wk.h['content-security-policy'] === csp);
    check('served engine is text/javascript and immutable', /javascript/.test(eng.h['content-type']) && /max-age=31536000.*immutable/.test(eng.h['cache-control']), `${eng.h['content-type']} | ${eng.h['cache-control']}`);
    check('served HTML revalidates (max-age=0)', /max-age=0/.test(idx.h['cache-control']), idx.h['cache-control']);
    check('nosniff + Permissions-Policy served', idx.h['x-content-type-options'] === 'nosniff' && /camera=\(self\)/.test(idx.h['permissions-policy'] || ''));
    check('_headers itself is not served', hdr.status === 404);
  } finally { await srv.close(); }
  console.log(failed ? `${failed} check(s) failed` : 'All deploy checks passed');
  process.exitCode = failed ? 1 : 0;
})();
