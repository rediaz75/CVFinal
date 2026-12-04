// Small promise helpers shared by the examples (the real app keeps all of this inside db.js).
const reqP = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
const txDone = (tx) => new Promise((res, rej) => {
  tx.oncomplete = () => res();
  tx.onabort = () => rej(tx.error || new DOMException('aborted', 'AbortError'));
  tx.onerror = () => {}; // let the error bubble to abort; reported via onabort
});

// open() with fall-through migrations keyed on oldVersion, plus blocked/versionchange handling.
function openDB(name, version, { onBlocked = () => {}, onVersionChange } = {}) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = (e) => {
      const db = req.result, tx = req.transaction;
      // One step per version, in order. A user on v0 runs every step; a user on v1 runs only the v2 step.
      // (The real db.js always opens the latest version; `e.newVersion` lets this demo stop at v1.)
      if (e.oldVersion < 1) {
        const scans = db.createObjectStore('scans', { keyPath: 'id' });
        scans.createIndex('createdAt', 'createdAt');
        db.createObjectStore('images', { keyPath: 'id' });
      }
      if (e.oldVersion < 2 && e.newVersion >= 2) {
        const scans = tx.objectStore('scans');
        scans.createIndex('tags', 'tags', { multiEntry: true });
        // data migration: give every existing record a tags array
        scans.openCursor().onsuccess = (ev) => {
          const cur = ev.target.result; if (!cur) return;
          if (!Array.isArray(cur.value.tags)) cur.update({ ...cur.value, tags: ['untagged'] });
          cur.continue();
        };
      }
    };
    req.onblocked = (e) => onBlocked(e);
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = onVersionChange ?? (() => db.close());
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}
