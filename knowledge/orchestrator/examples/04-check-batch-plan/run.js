// Runs check-plan.js on the good M1 plan and on three broken variants (each must be caught).
'use strict';
const path = require('path');
const { check } = require('./check-plan');
const root = path.resolve(__dirname, '../../../..');
const good = require('../02-m1-batch-plan.json');
const clone = () => JSON.parse(JSON.stringify(good));
let failed = 0;
const t = (label, plan, expectErr) => {
  const errs = check(plan, root);
  const ok = expectErr ? errs.some((e) => e.includes(expectErr)) : errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${errs.length ? '  — ' + errs[0] : ''}`);
  if (!ok) failed++;
};
t('good M1 plan has no errors', good);
let p = clone(); p.batches[0].tasks[1].writes.push('db.js');
t('two experts writing db.js in one batch is caught', p, 'both write db.js');
p = clone(); p.batches[0].tasks[0].writes.push('app.js');
t('opencv-js-expert writing app.js (frontend-owned) is caught', p, 'does not own');
p = clone(); p.batches[0].tasks.push({ agent: 'qa-test-engineer', task: 'leak test', writes: ['tests/leak.spec.js'], needs: ['M1-a'] });
t('depending on the same batch is caught', p, 'not frozen or done earlier');
p = clone(); p.batches[0].tasks[0].agent = 'cv-wizard';
t('unknown agent is caught', p, 'unknown agent');
process.exitCode = failed ? 1 : 0;
