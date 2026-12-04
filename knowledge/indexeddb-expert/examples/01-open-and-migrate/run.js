// Run: node knowledge/indexeddb-expert/examples/01-open-and-migrate/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r } = await runPage({ dir: path.join(__dirname, '..'), page: '01-open-and-migrate/index.html' });
  console.log(JSON.stringify(r, null, 1));
  if (r.error) process.exit(1);
  check('v1 created scans + images with a createdAt index', JSON.stringify(r.v1) === '{"version":1,"stores":["images","scans"],"scanIndexes":["createdAt"]}');
  check('v2 added the multiEntry tags index', JSON.stringify(r.v2.scanIndexes) === '["createdAt","tags"]');
  check('existing records survived the upgrade', r.v2.records.length === 2);
  check('records were migrated (tags added)', r.v2.records.every((x) => x.tags[0] === 'untagged'));
  check('index query by tag works', JSON.stringify(r.v2.byTag) === '["a","b"]');
  check('opening with a lower version → VersionError', r.lowerVersion === 'VersionError');
  check('version 2.7 is treated as 2 (integers only)', r.version2point7 === 2);
  check('createObjectStore outside upgradeneeded → InvalidStateError', r.createOutsideUpgrade === 'InvalidStateError');
})();
