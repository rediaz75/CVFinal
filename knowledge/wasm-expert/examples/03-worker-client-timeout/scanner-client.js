// Request/response client with ids, per-request timeout, and terminate-and-respawn on hang.
class ScannerClient {
  constructor(url, { timeoutMs = 15000 } = {}) { this.url = url; this.timeoutMs = timeoutMs; this.nextId = 1; this.pending = new Map(); this.spawns = 0; this.worker = null; }
  #spawn() {
    this.spawns++;
    const w = new Worker(this.url);               // classic worker (no {type:'module'})
    this.ready = new Promise((res) => { this.readyResolve = res; });
    w.onmessage = ({ data }) => {
      if (data.type === 'ready') return this.readyResolve(data);
      const p = this.pending.get(data.id); if (!p) return;
      clearTimeout(p.timer); this.pending.delete(data.id);
      data.ok ? p.resolve(data.result) : p.reject(Object.assign(new Error(data.error.message), { name: data.error.name }));
    };
    w.onerror = (e) => this.#fail(new Error(`worker error: ${e.message}`));
    w.onmessageerror = () => this.#fail(new Error('worker messageerror'));
    this.worker = w;
  }
  #fail(err) {
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); }
    this.pending.clear();
    if (this.worker) this.worker.terminate();     // stops at once; frees its whole Wasm heap
    this.worker = null;                           // next request respawns lazily
  }
  request(type, payload, transfer = []) {
    if (!this.worker) this.#spawn();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.#fail(Object.assign(new Error(`${type} timed out after ${this.timeoutMs} ms`), { name: 'TimeoutError' })), this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.worker.postMessage({ id, type, payload }, transfer);
    });
  }
}
