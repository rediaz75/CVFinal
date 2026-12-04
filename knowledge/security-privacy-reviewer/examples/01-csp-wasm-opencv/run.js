// Run: node knowledge/security-privacy-reviewer/examples/01-csp-wasm-opencv/run.js
// Serves the page AND the worker with each candidate CSP (a dedicated worker gets the CSP from its own response).
const { runPage, check } = require('../../../_tools/run-page');
const BASE = "default-src 'self'; img-src 'self' blob: data:; worker-src 'self'; connect-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const candidates = {
  'self only': "script-src 'self'",
  "+ 'wasm-unsafe-eval'": "script-src 'self' 'wasm-unsafe-eval'",
  "+ 'wasm-unsafe-eval' 'unsafe-eval'": "script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'",
  "+ 'unsafe-eval' only": "script-src 'self' 'unsafe-eval'",
};
(async () => {
  const out = {};
  for (const [name, scriptSrc] of Object.entries(candidates)) {
    const csp = `${BASE}; ${scriptSrc}`;
    const { result } = await runPage({ dir: __dirname, withOpenCv: true, timeout: 20000, headers: () => ({ 'Content-Security-Policy': csp }) });
    out[name] = result; console.log(name.padEnd(36), JSON.stringify(result));
  }
  const last = (r) => r.stages[r.stages.length - 1];
  check("script-src 'self' alone blocks opencv.js", last(out['self only']) !== 'cv-works', last(out['self only']));
  check("'wasm-unsafe-eval' alone is NOT enough for opencv.js 4.12", last(out["+ 'wasm-unsafe-eval'"]) !== 'cv-works', last(out["+ 'wasm-unsafe-eval'"]));
  check("'wasm-unsafe-eval' + 'unsafe-eval' lets opencv.js run", last(out["+ 'wasm-unsafe-eval' 'unsafe-eval'"]) === 'cv-works');
  check("'unsafe-eval' alone also works (it covers Wasm compilation too)", last(out["+ 'unsafe-eval' only"]) === 'cv-works');
})();
