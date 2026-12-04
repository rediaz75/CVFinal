// Smart Document Scanner: the ONLY module that touches IndexedDB (ES module, main thread).
//
// Database "docscanner", version 1 (see docs/decisions.md D-07):
//   scans    keyPath 'id', index 'createdAt'  -> metadata + small thumbnail Blob (fast library list)
//   images   keyPath 'id'                     -> { id, original: Blob, result: Blob } (full-size, loaded on demand)
//   settings keyPath 'key'                    -> { key, value }
//
// API (frozen v1):
//   saveScan({name, original, result, thumb, mode, width, height, corners, sourceWidth, sourceHeight}) -> meta
//   listScans() -> meta[] (newest first)        getScan(id) -> {...meta, original, result} | null
//   renameScan(id, name) -> meta                deleteScan(id) -> void
//   getSetting(key, fallback) / setSetting(key, value)
//   storageEstimate() -> {usage, quota, persisted}     requestPersistence() -> boolean
//   resetAppData() -> deletes the whole database (waits for other tabs; emits 'db-blocked' while waiting)
//   closeDB()
//   dbEvents: EventTarget with 'db-blocked' | 'db-unblocked' | 'db-outdated' | 'db-closed'
//
// Rules: every write is one transaction; Blobs are encoded BEFORE the transaction opens (no non-IDB await inside);
// every connection closes on 'versionchange' so other tabs can upgrade or reset.

export const DB_NAME = 'docscanner';
export const DB_VERSION = 1;
export const dbEvents = new EventTarget();

const emit = (type, detail = {}) => dbEvents.dispatchEvent(new CustomEvent(type, { detail }));
const reqP = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
const txDone = (tx) => new Promise((res, rej) => {
  tx.oncomplete = () => res();
  tx.onabort = () => rej(tx.error || new DOMException('The save was cancelled.', 'AbortError'));
  tx.onerror = () => {};                           // the error bubbles to abort; reported via onabort
});

let connection = null;   // Promise<IDBDatabase> | null
let resetting = false;

function upgrade(db, tx, oldVersion) {
  // One block per version, in order (fall-through). Never edit a released block; add a new one.
  if (oldVersion < 1) {
    const scans = db.createObjectStore('scans', { keyPath: 'id' });
    scans.createIndex('createdAt', 'createdAt');
    db.createObjectStore('images', { keyPath: 'id' });
    db.createObjectStore('settings', { keyPath: 'key' });
  }
  // if (oldVersion < 2) { ... next schema change goes here ... }
}

function open() {
  if (resetting) return Promise.reject(new DOMException('App data is being reset.', 'InvalidStateError'));
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
    let wasBlocked = false;
    req.onupgradeneeded = (e) => upgrade(req.result, req.transaction, e.oldVersion);
    req.onblocked = (e) => { wasBlocked = true; emit('db-blocked', { reason: 'upgrade', oldVersion: e.oldVersion, newVersion: e.newVersion }); };
    req.onsuccess = () => {
      const db = req.result;
      if (wasBlocked) emit('db-unblocked');
      db.onversionchange = (e) => {
        // Another tab wants a newer version, or is deleting the database: let it proceed.
        db.close(); connection = null;
        if (!resetting) emit('db-outdated', { newVersion: e.newVersion });
      };
      db.onclose = () => { connection = null; emit('db-closed'); };   // closed by the browser (e.g. data cleared)
      resolve(db);
    };
    req.onerror = () => {
      connection = null;
      const err = req.error;
      if (err && err.name === 'VersionError') emit('db-outdated', { reason: 'VersionError' });  // a newer app version created it
      reject(err);
    };
  });
  return connection;
}

const stripBlobs = ({ original, result, ...meta }) => meta;

export async function saveScan({ name, original, result, thumb, mode, width, height, corners, sourceWidth, sourceHeight }) {
  if (!(original instanceof Blob) || !(result instanceof Blob)) throw new TypeError('saveScan needs original and result Blobs');
  const id = crypto.randomUUID();
  const meta = {
    id, name: String(name || 'Untitled scan').slice(0, 120), createdAt: Date.now(), mode, width, height,
    corners: corners || null, sourceWidth, sourceHeight, thumb: thumb || null,
    resultType: result.type, sizes: { original: original.size, result: result.size, thumb: thumb ? thumb.size : 0 },
  };
  const db = await open();                         // the last await before the transaction
  const tx = db.transaction(['scans', 'images'], 'readwrite');
  tx.objectStore('scans').add(meta);
  tx.objectStore('images').add({ id, original, result });
  try {
    await txDone(tx);                              // both records, or neither
  } catch (e) {
    if (e && e.name === 'QuotaExceededError') throw Object.assign(new Error('Not enough storage to save this scan.'), { name: 'QuotaExceededError' });
    throw e;
  }
  return meta;
}

export async function listScans() {
  const db = await open();
  const tx = db.transaction('scans', 'readonly');
  const all = await reqP(tx.objectStore('scans').index('createdAt').getAll());
  return all.reverse();
}

export async function getScan(id) {
  const db = await open();
  const tx = db.transaction(['scans', 'images'], 'readonly');
  const [meta, img] = await Promise.all([reqP(tx.objectStore('scans').get(id)), reqP(tx.objectStore('images').get(id))]);
  if (!meta) return null;
  return { ...meta, original: img ? img.original : null, result: img ? img.result : null };
}

export async function renameScan(id, name) {
  const db = await open();
  const tx = db.transaction('scans', 'readwrite');
  const store = tx.objectStore('scans');
  let updated = null;
  store.get(id).onsuccess = (e) => {               // callback chaining keeps the transaction alive
    const meta = e.target.result; if (!meta) return;
    updated = { ...meta, name: String(name || 'Untitled scan').slice(0, 120) };
    store.put(updated);
  };
  await txDone(tx);
  if (!updated) throw Object.assign(new Error('That scan no longer exists.'), { name: 'NotFoundError' });
  return updated;
}

export async function deleteScan(id) {
  const db = await open();
  const tx = db.transaction(['scans', 'images'], 'readwrite');
  tx.objectStore('scans').delete(id);
  tx.objectStore('images').delete(id);
  await txDone(tx);
}

export async function getSetting(key, fallback = undefined) {
  const db = await open();
  const row = await reqP(db.transaction('settings', 'readonly').objectStore('settings').get(key));
  return row ? row.value : fallback;
}

export async function setSetting(key, value) {
  const db = await open();
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put({ key, value });
  await txDone(tx);
}

export async function storageEstimate() {
  const s = navigator.storage;
  const est = s && s.estimate ? await s.estimate() : {};
  const persisted = s && s.persisted ? await s.persisted() : false;
  return { usage: est.usage || 0, quota: est.quota || 0, persisted };
}

export async function requestPersistence() {
  try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch { return false; }
}

export function closeDB() {
  const c = connection; connection = null;
  if (c) c.then((db) => db.close(), () => {});
}

// "Reset app data": close our connection, delete the database. If another tab keeps a connection open, the delete
// waits ('blocked'): we emit 'db-blocked' so the UI can say "Close other Scanner tabs", and resolve once it finishes.
export async function resetAppData() {
  resetting = true;
  try {
    if (connection) { try { (await connection).close(); } catch { /* open had failed: nothing to close */ } }
    connection = null;
    await new Promise((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      let wasBlocked = false;
      req.onblocked = () => { wasBlocked = true; emit('db-blocked', { reason: 'reset' }); };
      req.onsuccess = () => { if (wasBlocked) emit('db-unblocked'); resolve(); };
      req.onerror = () => reject(req.error);
    });
  } finally {
    resetting = false;
  }
}
