// Shared helpers for the scanner specs.
const path = require('path');
const zlib = require('zlib');
const { expect } = require('@playwright/test');

const SAMPLES = path.join(__dirname, '../../app/samples');
const labels = require('../fixtures/samples.json');

async function openApp(page) {
  await page.goto('/');
  await expect(page.locator('#engine')).toHaveAttribute('data-state', 'ready');   // opencv.js ready in the worker
  await expect(page.locator('body')).toHaveAttribute('data-app', 'ready');        // library rendered
}

// Corners currently shown by the editor, parsed from the handles' accessible names ("Top-left corner, x 630, y 135").
async function editorCorners(page) {
  const names = await page.locator('#editor .handle').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  return names.map((n) => { const m = /x (-?\d+), y (-?\d+)/.exec(n); return { x: Number(m[1]), y: Number(m[2]) }; });
}

const maxCornerError = (found, truth) => Math.max(...found.map((p, i) => Math.hypot(p.x - truth[i][0], p.y - truth[i][1])));

// Minimal valid PNG of one flat color (for the "no page found" case), built without dependencies.
function flatPng(w, h, [r, g, b]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat())]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

async function scanSample(page, sample) {
  await page.getByRole('button', { name: sample === 'receipt.jpg' ? 'Receipt' : 'Printed page' }).click();
  await expect(page.locator('#view-adjust')).toHaveAttribute('data-found', '1');
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await expect(page.locator('#status')).toHaveText('Scan saved');
}

module.exports = { SAMPLES, labels, openApp, editorCorners, maxCornerError, flatPng, scanSample };
