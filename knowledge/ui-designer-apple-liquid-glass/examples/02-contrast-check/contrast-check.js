// WCAG 2.x contrast check for token pairs, including text on translucent glass.
// Glass has no fixed colour, so we composite the fill over the worst-case backdrops (white, black, mid-grey)
// and require the HIG/WCAG minimum against EVERY one of them.
// Run: node knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check/contrast-check.js
const fs = require('fs'); const path = require('path');

const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };   // sRGB → linear
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);                       // relative luminance
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const over = ([r, g, b, a], bg) => [r, g, b].map((c, i) => Math.round(c * a + bg[i] * (1 - a)));     // alpha composite

// Read the light-mode tokens from example 01's tokens.css (first :root block only).
const css = fs.readFileSync(path.join(__dirname, '../01-glass-toolbar/tokens.css'), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const darkBlock = css.slice(css.indexOf('prefers-color-scheme: dark'));
const tok = (block, name) => { const m = block.match(new RegExp(`--${name}:\\s*([^;]+);`)); return m && m[1].trim(); };
const rgba = (v) => { const m = v.match(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/); return m ? [+m[1], +m[2], +m[3], +m[4]] : [...hex(v), 1]; };

const backdrops = { white: [255, 255, 255], black: [0, 0, 0], grey: [128, 128, 128] };
const rows = [];
function test(label, fg, bgSpec, min) {
  const bgs = bgSpec[3] < 1 ? Object.entries(backdrops).map(([k, b]) => [k, over(bgSpec, b)]) : [['solid', bgSpec.slice(0, 3)]];
  const worst = Math.min(...bgs.map(([, b]) => ratio(fg, b)));
  rows.push({ label, worst: worst.toFixed(2), min, pass: worst >= min });
}
for (const [mode, block] of [['light', root], ['dark', darkBlock]]) {
  const t = (n) => tok(block, n) ?? tok(root, n);
  test(`${mode}: label on glass`, hex(t('label')), rgba(t('glass-fill')), 4.5);
  test(`${mode}: secondary label on glass`, hex(t('label-secondary')), rgba(t('glass-fill')), 4.5);
  test(`${mode}: label on surface`, hex(t('label')), rgba(t('surface')), 7);           // HIG: strive for 7:1
  test(`${mode}: on-accent text on accent`, hex(t('on-accent')), rgba(t('accent')), 4.5);
  test(`${mode}: focus ring (accent) on surface`, hex(t('accent')), rgba(t('surface')), 3); // non-text ≥ 3:1
}
// A deliberately bad pair, to show the check catches failures:
test('BAD: light grey #8e8e93 text on white glass', hex('#8e8e93'), rgba('rgb(255 255 255 / 0.72)'), 4.5);

console.table(rows);
const expectedFail = rows.filter((r) => r.label.startsWith('BAD')).every((r) => !r.pass);
const realPass = rows.filter((r) => !r.label.startsWith('BAD')).every((r) => r.pass);
console.log(`${realPass ? 'PASS' : 'FAIL'}  all token pairs meet their minimum against every backdrop`);
console.log(`${expectedFail ? 'PASS' : 'FAIL'}  the known-bad pair is reported as failing`);
process.exitCode = realPass && expectedFail ? 0 : 1;
