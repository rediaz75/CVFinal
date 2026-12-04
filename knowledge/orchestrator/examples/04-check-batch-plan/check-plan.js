// Validate a parallel batch plan against the team rules before delegating.
//   node check-plan.js <plan.json> [repo-root]
// Rules checked:
//   1. every agent exists in .claude/agents/
//   2. no two tasks in the same batch write the same path (or one inside the other)
//   3. every "needs" entry is a frozen interface or an EARLIER batch
//   4. every written path is owned by that agent per the CLAUDE.md ownership table (prefix match)
'use strict';
const fs = require('fs');
const path = require('path');

function ownership(claudeMd) {
  const rows = [];
  const sec = claudeMd.split('## Ownership')[1]?.split('\n## ')[0] ?? '';
  for (const line of sec.split('\n')) {
    const m = line.match(/^\|(.+)\|(.+)\|$/);
    if (!m || m[1].includes('---') || m[1].trim() === 'Path') continue;
    const paths = [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
    const owners = m[2];
    for (const p of paths) rows.push({ p, owners });
  }
  return rows;
}

const nameAlias = { Sable: 'ui-designer-apple-liquid-glass', Wren: 'ux-designer-apple-hig' };
function owns(rows, agent, file) {
  return rows.some(({ p, owners }) => {
    const base = p.replace(/\*.*$/, '').replace(/<ver>.*$/, '');
    const match = file === p || file.startsWith(base);
    const who = Object.entries(nameAlias).reduce((s, [k, v]) => s.replace(k, v), owners);
    return match && who.includes(agent);
  });
}

function overlap(a, b) { return a === b || a.startsWith(b.endsWith('/') ? b : b + '/') || b.startsWith(a.endsWith('/') ? a : a + '/'); }

function check(plan, root) {
  const errors = [];
  const agents = new Set(fs.readdirSync(path.join(root, '.claude/agents')).map((f) => f.replace(/\.md$/, '')));
  const rows = ownership(fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8'));
  const done = new Set(plan.frozenInterfaces);
  for (const batch of plan.batches) {
    for (const t of batch.tasks) {
      if (!agents.has(t.agent)) errors.push(`${batch.name}: unknown agent ${t.agent}`);
      for (const n of t.needs) if (!done.has(n) && ![...done].some((d) => batch.name !== d && n === d.split(' ')[0])) errors.push(`${batch.name}: ${t.agent} needs "${n}", not frozen or done earlier`);
      for (const w of t.writes) if (!owns(rows, t.agent, w)) errors.push(`${batch.name}: ${t.agent} writes ${w}, which it does not own`);
    }
    for (let i = 0; i < batch.tasks.length; i++) for (let j = i + 1; j < batch.tasks.length; j++)
      for (const a of batch.tasks[i].writes) for (const b of batch.tasks[j].writes)
        if (overlap(a, b)) errors.push(`${batch.name}: ${batch.tasks[i].agent} and ${batch.tasks[j].agent} both write ${a}`);
    done.add(batch.name.split(' ')[0]);
  }
  return errors;
}

module.exports = { check };
if (require.main === module) {
  const [planFile, root = path.resolve(__dirname, '../../../..')] = process.argv.slice(2);
  const errors = check(JSON.parse(fs.readFileSync(planFile, 'utf8')), root);
  if (errors.length) { console.log('FAIL\n' + errors.map((e) => '  - ' + e).join('\n')); process.exitCode = 1; }
  else console.log('PASS  plan respects agents, ownership, frozen interfaces and batch order');
}
