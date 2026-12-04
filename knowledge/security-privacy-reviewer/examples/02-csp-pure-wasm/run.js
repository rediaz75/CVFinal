// Run: node knowledge/security-privacy-reviewer/examples/02-csp-pure-wasm/run.js
// Shows what each keyword controls: 'wasm-unsafe-eval' = compiling Wasm only; 'unsafe-eval' = eval/new Function (and Wasm).
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const out = {};
  for (const s of ["'self'", "'self' 'wasm-unsafe-eval'", "'self' 'unsafe-eval'"]) {
    const { result } = await runPage({ dir: __dirname, headers: () => ({ 'Content-Security-Policy': `default-src 'self'; script-src ${s}` }) });
    out[s] = result; console.log(`script-src ${s}`.padEnd(42), JSON.stringify(result));
  }
  check("'self': Wasm compile blocked", /CompileError/.test(out["'self'"].wasm));
  check("'self': new Function blocked", out["'self'"].eval === 'EvalError');
  check("'wasm-unsafe-eval': Wasm works, new Function still blocked", /^ok/.test(out["'self' 'wasm-unsafe-eval'"].wasm) && out["'self' 'wasm-unsafe-eval'"].eval === 'EvalError');
  check("'unsafe-eval': both work", /^ok/.test(out["'self' 'unsafe-eval'"].wasm) && out["'self' 'unsafe-eval'"].eval === '42');
})();
