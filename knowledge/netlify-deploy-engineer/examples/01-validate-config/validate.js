// Validates netlify.toml (with Python's tomllib) and _headers against the team rules.
// Usage: node validate.js [dir-with-netlify.toml-and-_headers]
'use strict';
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const { parseHeaders, headersFor } = require('./headers-parser');
const dir = path.resolve(process.argv[2] || __dirname);
const results = []; const check = (label, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`); };

// netlify.toml: parse with a real TOML parser (Python 3.11+ tomllib), never with regexes
const toml = JSON.parse(execFileSync('python3', ['-I', '-c', 'import json,sys,tomllib;print(json.dumps(tomllib.load(open(sys.argv[1],"rb"))))', path.join(dir, 'netlify.toml')]).toString());
check('netlify.toml parses as TOML', true, JSON.stringify(toml.build));
check('netlify.toml has build.publish', typeof toml.build?.publish === 'string');
check('headers are defined in ONE place (_headers, not [[headers]])', !toml.headers);

const rules = parseHeaders(fs.readFileSync(path.join(dir, '_headers'), 'utf8'));
check('_headers parses', rules.length > 0, `${rules.length} rules`);
const IGNORED = ['accept-ranges', 'age', 'allow', 'alt-svc', 'connection', 'content-encoding', 'content-length', 'content-range', 'date', 'location', 'server', 'set-cookie', 'trailer', 'transfer-encoding', 'upgrade'];
const bad = rules.flatMap((r) => Object.keys(r.headers).filter((h) => IGNORED.includes(h)).map((h) => `${r.path}: ${h}`));
check('no headers that Netlify ignores (e.g. Content-Encoding)', bad.length === 0, bad.join(', '));

const page = headersFor(rules, '/index.html'), worker = headersFor(rules, '/scanner.worker.js');
const engine = headersFor(rules, '/vendor/opencv-4.12.0/opencv.js'), wasm = headersFor(rules, '/vendor/opencv-5.0.0/opencv_js.wasm');
const csp = page['content-security-policy'] || '';
check('page has a CSP', !!csp);
check("CSP allows opencv.js ('unsafe-eval' measured as required for 4.12)", /script-src[^;]*'unsafe-eval'/.test(csp));
check('CSP has no third-party hosts', !/https?:\/\//.test(csp));
check('worker script gets the same CSP (workers use their own response CSP)', worker['content-security-policy'] === csp);
check('camera limited to self', /camera=\(self\)/.test(page['permissions-policy'] || ''));
check('nosniff set', page['x-content-type-options'] === 'nosniff');
check('versioned engine is immutable for a year', /max-age=31536000.*immutable/.test(engine['cache-control'] || ''), engine['cache-control']);
check('HTML keeps the default revalidation (no long cache-control)', !page['cache-control']);
check('.wasm gets application/wasm', wasm['content-type'] === 'application/wasm');
process.exitCode = results.every(Boolean) ? 0 : 1;
