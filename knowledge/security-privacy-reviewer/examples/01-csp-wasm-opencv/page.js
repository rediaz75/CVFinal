// External script (inline scripts would need their own CSP allowance).
const stages = []; const violations = [];
document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.effectiveDirective}: ${e.blockedURI}`));
const w = new Worker('/worker.js');
w.onmessage = ({ data }) => { stages.push(data.stage + (data.message ? ` (${data.message.slice(0, 160)})` : ''));
  if (['cv-works', 'error', 'timeout'].includes(data.stage)) window.result = { stages, violations }; };
w.onerror = (e) => { stages.push(`worker onerror: ${e.message}`); window.result = { stages, violations }; };
