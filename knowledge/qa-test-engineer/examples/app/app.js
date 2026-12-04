// Deliberately small: upload/camera → worker detect → IndexedDB → library list.
const worker = new Worker('/worker.js');
const engine = document.getElementById('engine'), list = document.getElementById('library');
let nextId = 1; const pending = new Map();
worker.onmessage = ({ data }) => { if (data.type === 'ready') { engine.textContent = 'Ready'; document.body.dataset.ready = '1'; return; }
  pending.get(data.id)(data); pending.delete(data.id); };
const detect = (bitmap) => new Promise((res) => { const id = nextId++; pending.set(id, res); worker.postMessage({ id, bitmap }, [bitmap]); });

const db = await new Promise((res, rej) => { const r = indexedDB.open('mini-scanner', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('scans', { keyPath: 'id', autoIncrement: true });
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); });
const all = () => new Promise((res) => { const q = db.transaction('scans').objectStore('scans').getAll(); q.onsuccess = () => res(q.result); });
const save = (rec) => new Promise((res, rej) => { const tx = db.transaction('scans', 'readwrite', { durability: 'strict' });
  tx.objectStore('scans').add(rec); tx.oncomplete = res; tx.onabort = () => rej(tx.error); });
async function render() {
  list.replaceChildren(...(await all()).map((s) => {
    const li = document.createElement('li');
    li.textContent = `${s.source} · ${s.corners ? 'page found' : 'no page'}`;
    li.dataset.corners = JSON.stringify(s.corners);          // (dataset itself is read-only: set its keys)
    return li;
  }));
}

async function handle(blob, source) {
  const res = await detect(await createImageBitmap(blob));
  await save({ source, createdAt: Date.now(), corners: res.corners, image: blob });
  engine.textContent = res.corners ? 'Scan saved' : 'No page edges found';
  window.lastHeap = res.heap; await render();
}
document.getElementById('file').addEventListener('change', (e) => handle(e.target.files[0], 'upload'));
document.getElementById('camera').addEventListener('click', async () => {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
  const v = Object.assign(document.createElement('video'), { srcObject: stream, muted: true }); await v.play();
  const frame = await createImageBitmap(v); stream.getTracks().forEach((t) => t.stop());
  const c = new OffscreenCanvas(frame.width, frame.height); c.getContext('2d').drawImage(frame, 0, 0); frame.close();
  await handle(await c.convertToBlob(), 'camera');
});
await render();
