// Smart Document Scanner: main-thread app (ES module). UI only: never calls cv.*, never touches IndexedDB directly.
import { ScannerClient } from './scanner-client.js';
import * as db from './db.js';
import { CornerEditor, defaultCorners } from './ui/corner-editor.js';

const $ = (sel) => document.querySelector(sel);
const MODE_LABEL = { bw: 'Black & White', gray: 'Grayscale', color: 'Color' };
const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const fmtBytes = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

// ---------- scanner engine (OpenCV.js in a classic Web Worker) ----------
const scanner = new ScannerClient({ url: 'scanner.worker.js' });
const engineEl = $('#engine');
scanner.addEventListener('state', ({ detail }) => {
  engineEl.dataset.state = detail.state;
  if (detail.state === 'loading') engineEl.textContent = 'Getting the scanner ready…';
  if (detail.state === 'ready') { engineEl.textContent = 'Scanner ready'; if (banner.kind === 'engine') hideBanner(); }
  if (detail.state === 'error') {
    engineEl.textContent = 'Scanner unavailable';
    showBanner('engine', "The scanner couldn't start or stopped responding. Try again, or reload the page.", 'Try Again', () => { hideBanner(); scanner.restart(); }, true);
  }
});

// ---------- banners and status ----------
const banner = { el: $('#banner'), text: $('#banner-text'), action: $('#banner-action'), kind: null, onAction: null };
banner.action.addEventListener('click', () => banner.onAction && banner.onAction());
function showBanner(kind, message, actionLabel, onAction, isError = false) {
  banner.kind = kind; banner.text.textContent = message; banner.el.classList.toggle('error', isError);
  banner.action.hidden = !actionLabel; banner.action.textContent = actionLabel || ''; banner.onAction = onAction || null;
  banner.el.hidden = false;
}
function hideBanner() { banner.el.hidden = true; banner.kind = null; }
function setStatus(el, text, tone = '') {
  el.textContent = ''; el.dataset.tone = tone;
  if (tone === 'busy') { const s = document.createElement('span'); s.className = 'spinner'; s.setAttribute('aria-hidden', 'true'); el.append(s); }
  el.append(text);
}
const status = $('#status'), adjustStatus = $('#adjust-status');

db.dbEvents.addEventListener('db-blocked', () => showBanner('db-blocked', 'Close other Scanner tabs to finish. Another tab is still using the scan library.'));
db.dbEvents.addEventListener('db-unblocked', () => { if (banner.kind === 'db-blocked') hideBanner(); });
db.dbEvents.addEventListener('db-outdated', () => showBanner('db-outdated', 'The scan library was updated or reset in another tab. Reload to continue.', 'Reload', () => location.reload(), true));
db.dbEvents.addEventListener('db-closed', () => showBanner('db-outdated', 'The browser closed the scan library (site data may have been cleared). Reload to continue.', 'Reload', () => location.reload(), true));

// ---------- views ----------
function show(view) {
  $('#view-library').hidden = view !== 'library';
  $('#view-adjust').hidden = view !== 'adjust';
}

// ---------- library ----------
const listEl = $('#library'), emptyEl = $('#empty');
let thumbUrls = [];
async function renderLibrary() {
  let scans;
  try { scans = await db.listScans(); } catch (e) { setStatus(status, `Couldn't open the library: ${e.message}`, 'error'); return; }
  thumbUrls.forEach((u) => URL.revokeObjectURL(u)); thumbUrls = [];
  listEl.replaceChildren(...scans.map((s) => {
    const li = document.createElement('li');
    li.dataset.id = s.id;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'card'; btn.setAttribute('aria-label', `Open ${s.name}`);
    const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
    if (s.thumb) { const u = URL.createObjectURL(s.thumb); thumbUrls.push(u); img.src = u; }
    const name = document.createElement('span'); name.className = 'name'; name.textContent = s.name;
    const meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = `${dateFmt.format(s.createdAt)} · ${MODE_LABEL[s.mode] || s.mode}`;
    btn.append(img, name, meta);
    btn.addEventListener('click', () => openViewer(s.id, btn));
    li.append(btn);
    return li;
  }));
  emptyEl.hidden = scans.length > 0;
  try {
    const est = await db.storageEstimate();
    $('#storage').textContent = `${scans.length} ${scans.length === 1 ? 'scan' : 'scans'} · ${fmtBytes(est.usage)} used` + (est.persisted ? ' · protected from cleanup' : '');
  } catch { $('#storage').textContent = `${scans.length} ${scans.length === 1 ? 'scan' : 'scans'}`; }
}

// ---------- capture → detect → adjust ----------
const editor = new CornerEditor($('#editor'));
const saveBtn = $('#adjust-save'), hint = $('#hint');
let current = null;   // { blob, name, url, width, height }
let busy = false;

editor.addEventListener('change', ({ detail }) => {
  saveBtn.disabled = busy || !detail.valid;
  if (!detail.valid) { hint.dataset.tone = 'warning'; hint.textContent = 'The corners cross over. Move them so they outline the page.'; }
  else if (hint.dataset.tone === 'warning' && current && current.found !== false) { hint.dataset.tone = ''; hint.textContent = 'Drag a corner to the page edge. With a keyboard, focus a corner and use the arrow keys (Shift for bigger steps).'; }
});

async function startScan(blob, name) {
  if (busy) return;
  if (!blob || !blob.type.startsWith('image/')) { setStatus(status, "That file isn't an image. Choose a JPEG, PNG or HEIC photo.", 'error'); return; }
  busy = true;
  if (current) URL.revokeObjectURL(current.url);
  current = { blob, name, url: URL.createObjectURL(blob) };
  setStatus(status, '');
  show('adjust');
  saveBtn.disabled = true;
  hint.dataset.tone = ''; hint.textContent = '';
  $('#adjust-title').focus();
  setStatus(adjustStatus, scanner.state === 'ready' ? 'Finding page edges…' : 'Getting the scanner ready…', 'busy');
  try {
    const d = await scanner.detect(blob);
    if (!current || current.blob !== blob) return;   // user cancelled (or picked another photo) meanwhile
    current.width = d.width; current.height = d.height; current.found = !!d.corners;
    editor.load(current.url, d.width, d.height, d.corners || defaultCorners(d.width, d.height));
    if (d.corners) {
      hint.dataset.tone = ''; hint.textContent = 'Page found. Drag a corner to adjust it. With a keyboard, focus a corner and use the arrow keys (Shift for bigger steps).';
      setStatus(adjustStatus, 'Page found', 'success');
    } else {
      hint.dataset.tone = 'warning'; hint.textContent = 'No page edges found. Drag the corners to the page edges.';
      setStatus(adjustStatus, 'No page found', '');
    }
    $('#view-adjust').dataset.found = d.corners ? '1' : '0';
  } catch (e) {
    setStatus(adjustStatus, `Couldn't read this photo: ${e.message}`, 'error');
    hint.textContent = 'Try another photo, or go back and try again.';
  } finally {
    busy = false;
    saveBtn.disabled = !(current && current.width && editor.isValid());
  }
}

async function saveCurrent() {
  if (busy || !current || !current.width) return;
  const job = current;                           // Cancel during the save must not break it
  busy = true; saveBtn.disabled = true;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  setStatus(adjustStatus, 'Cleaning up your scan…', 'busy');
  try {
    const corners = editor.getCorners();
    const r = await scanner.scan(job.blob, corners, mode);
    await db.saveScan({
      name: job.name, original: job.blob, result: r.blob, thumb: r.thumb, mode,
      width: r.width, height: r.height, corners, sourceWidth: job.width, sourceHeight: job.height,
    });
    db.requestPersistence();                     // best effort; no prompt in Chromium
    await db.setSetting('lastMode', mode);
    if (current === job) closeAdjust();
    await renderLibrary();
    setStatus(status, 'Scan saved', 'success');
    listEl.querySelector('li button')?.focus();
  } catch (e) {
    const msg = e.name === 'QuotaExceededError' ? 'Not enough storage to save this scan. Delete old scans to make room.'
      : e.name === 'TimeoutError' ? 'The scanner took too long. Try again, or use a smaller photo.'
        : `Couldn't save the scan: ${e.message}`;
    setStatus(adjustStatus, msg, 'error');
    saveBtn.disabled = false;
  } finally { busy = false; if (current) saveBtn.disabled = !editor.isValid(); }
}

function closeAdjust() {
  if (current) URL.revokeObjectURL(current.url);
  current = null; busy = false;
  $('#editor img').removeAttribute('src');
  setStatus(adjustStatus, '');
  show('library');
}

for (const id of ['#file-upload', '#file-camera']) {
  const input = $(id);
  input.addEventListener('change', () => {
    const f = input.files && input.files[0];
    input.value = '';                             // allow picking the same file again
    if (f) startScan(f, f.name.replace(/\.[^.]+$/, '') || `Scan ${dateFmt.format(Date.now())}`);
  });
}
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', async () => {
  try {
    const res = await fetch(`samples/${b.dataset.sample}`);   // same-origin static file
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    startScan(await res.blob(), b.dataset.name);
  } catch (e) { setStatus(status, `Couldn't load the sample: ${e.message}`, 'error'); }
}));
$('#adjust-cancel').addEventListener('click', () => { closeAdjust(); setStatus(status, 'Scan cancelled'); });
saveBtn.addEventListener('click', saveCurrent);

// ---------- viewer ----------
const viewer = $('#viewer');
let viewing = null;   // { scan, resultUrl, originalUrl, opener }
async function openViewer(id, opener) {
  let scan;
  try { scan = await db.getScan(id); } catch (e) { setStatus(status, `Couldn't open the scan: ${e.message}`, 'error'); return; }
  if (!scan) { setStatus(status, 'That scan no longer exists.', 'error'); await renderLibrary(); return; }
  const resultUrl = URL.createObjectURL(scan.result), originalUrl = scan.original ? URL.createObjectURL(scan.original) : null;
  viewing = { scan, resultUrl, originalUrl, opener };
  $('#viewer-title').textContent = scan.name;
  $('#viewer-original').checked = false;
  $('#viewer-original').disabled = !originalUrl;
  showViewerImage();
  $('#viewer-date').textContent = `Saved ${dateFmt.format(scan.createdAt)}`;
  $('#viewer-size').textContent = `${scan.width} × ${scan.height} px · ${fmtBytes(scan.result.size)}`;
  $('#viewer-mode').textContent = MODE_LABEL[scan.mode] || scan.mode;
  $('#rename-input').value = scan.name;
  const dl = $('#viewer-download');
  dl.href = resultUrl;
  dl.download = downloadName(scan.name, scan.result.type);
  viewer.showModal();
}
function downloadName(name, type) {
  return `${name.replace(/[\\/:*?"<>|]+/g, '-')}.${type === 'image/png' ? 'png' : 'jpg'}`;
}
function showViewerImage() {
  const orig = $('#viewer-original').checked && viewing.originalUrl;
  const img = $('#viewer-img');
  img.src = orig ? viewing.originalUrl : viewing.resultUrl;
  img.alt = orig ? `Original photo of ${viewing.scan.name}` : `Cleaned-up scan of ${viewing.scan.name}`;
}
$('#viewer-original').addEventListener('change', showViewerImage);
$('#viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => {
  if (!viewing) return;
  URL.revokeObjectURL(viewing.resultUrl); if (viewing.originalUrl) URL.revokeObjectURL(viewing.originalUrl);
  $('#viewer-img').removeAttribute('src');
  const opener = viewing.opener; viewing = null;
  const again = opener && opener.isConnected ? opener : listEl.querySelector('li button');
  if (again) again.focus();
});
$('#rename-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#rename-input').value.trim();
  if (!name || !viewing) return;
  try {
    const meta = await db.renameScan(viewing.scan.id, name);
    viewing.scan.name = meta.name; $('#viewer-title').textContent = meta.name;
    $('#viewer-download').download = downloadName(meta.name, viewing.scan.result.type);
    showViewerImage();
    const openerId = viewing.scan.id;
    await renderLibrary();
    viewing.opener = listEl.querySelector(`li[data-id="${openerId}"] button`);
    setStatus(status, 'Scan renamed', 'success');
  } catch (err) { setStatus(status, `Couldn't rename: ${err.message}`, 'error'); }
});
$('#viewer-delete').addEventListener('click', async () => {
  if (!viewing) return;
  const ok = await confirmDialog(`Delete “${viewing.scan.name}”?`, "This scan will be removed from this browser. This can't be undone.", 'Delete');
  if (!ok || !viewing) return;
  const id = viewing.scan.id;
  try {
    await db.deleteScan(id);
    viewing.opener = null;
    viewer.close();
    await renderLibrary();
    setStatus(status, 'Scan deleted', 'success');
  } catch (e) { setStatus(status, `Couldn't delete: ${e.message}`, 'error'); }
});

// ---------- confirm sheet ----------
const confirmEl = $('#confirm');
function confirmDialog(title, body, okLabel) {
  $('#confirm-title').textContent = title; $('#confirm-body').textContent = body; $('#confirm-ok').textContent = okLabel;
  confirmEl.returnValue = '';
  confirmEl.showModal();
  // The 'close' event is async in Chromium: resolve from it, not right after the click.
  return new Promise((resolve) => confirmEl.addEventListener('close', () => resolve(confirmEl.returnValue === 'ok'), { once: true }));
}

// ---------- reset app data ----------
$('#reset').addEventListener('click', async () => {
  let count = 0;
  try { count = (await db.listScans()).length; } catch { /* library unreadable: reset is exactly what helps */ }
  const ok = await confirmDialog('Reset app data?',
    `This deletes ${count === 1 ? '1 scan' : `all ${count} scans`} and your settings from this browser. It can't be undone.`, 'Reset App Data');
  if (!ok) return;
  setStatus(status, 'Resetting app data…', 'busy');
  try {
    await db.resetAppData();                     // waits (with a banner) if another tab holds the database open
    setStatus(status, 'App data reset. Reloading…', 'success');
    location.reload();
  } catch (e) { setStatus(status, `Couldn't reset: ${e.message}. Use your browser's site settings to clear data for this site.`, 'error'); }
});

// ---------- start ----------
(async () => {
  try {
    const mode = await db.getSetting('lastMode', 'bw');
    const radio = document.querySelector(`input[name="mode"][value="${mode}"]`); if (radio) radio.checked = true;
  } catch { /* defaults are fine */ }
  await renderLibrary();
  document.body.dataset.app = 'ready';
})();

// Test and debugging hook (no data leaves the page): lets the test suite read worker heap stats.
window.scannerApp = { scanner, db };
