// Parses a Netlify _headers file and matches paths the way the docs describe:
//  - path lines start at column 0; header lines are indented "Name: value"; '#' lines are comments
//  - '*' matches any characters; ':name' matches one path segment (no '/')
//  - repeated names are concatenated with ',' (multi-value)
'use strict';
function parseHeaders(text) {
  const rules = []; let cur = null;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) return;
    if (!/^\s/.test(line)) { cur = { path: line.trim(), headers: {}, line: i + 1 }; rules.push(cur); return; }
    const m = line.trim().match(/^([A-Za-z0-9-]+):\s*(.*)$/);
    if (!m || !cur) throw new Error(`line ${i + 1}: expected "Name: value" under a path`);
    const name = m[1].toLowerCase();
    cur.headers[name] = cur.headers[name] ? `${cur.headers[name]},${m[2]}` : m[2];
  });
  return rules;
}
function pathToRegex(p) {
  return new RegExp('^' + p.split('/').map((seg) => seg.startsWith(':') ? '[^/]+' : seg.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')).join('/') + '$');
}
function headersFor(rules, urlPath) {
  const out = {};
  for (const r of rules) if (pathToRegex(r.path).test(urlPath)) Object.assign(out, r.headers);
  return out;
}
module.exports = { parseHeaders, headersFor, pathToRegex };
