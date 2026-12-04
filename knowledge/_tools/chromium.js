// Launch the preinstalled Chromium through Playwright (require('playwright') must resolve).
// Falls back to the global install path used in the Claude Code cloud environment.
'use strict';
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
module.exports = pw;
