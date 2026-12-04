// Smart Document Scanner: main-thread client for scanner.worker.js (ES module). Never calls cv.* itself.
//
//   const scanner = new ScannerClient();              // spawns the worker; opencv.js starts loading
//   scanner.addEventListener('state', (e) => e.detail) // {state:'loading'|'ready'|'error', version?, error?}
//   await scanner.whenReady();                        // rejects on init error or ready timeout
//   await scanner.detect(blob)                        // {corners|null, method, width, height}
//   await scanner.scan(blob, corners, mode)           // {blob, thumb, width, height, mode}
//   await scanner.stats()                             // {heapBytes}
//   scanner.restart()                                 // terminate + respawn (Retry button, hung request)
//
// Every request has an id and a timeout. A timeout or worker crash terminates the worker (freeing its whole Wasm
// heap), rejects all pending requests, and the next request respawns it.

export class ScannerClient extends EventTarget {
  constructor({ url = 'scanner.worker.js', readyTimeoutMs = 30000, requestTimeoutMs = 30000 } = {}) {
    super();
    this.url = url; this.readyTimeoutMs = readyTimeoutMs; this.requestTimeoutMs = requestTimeoutMs;
    this.nextId = 1; this.pending = new Map(); this.worker = null; this.state = 'loading'; this.version = null;
    this.#spawn();
  }

  #setState(state, extra = {}) {
    this.state = state;
    this.dispatchEvent(new CustomEvent('state', { detail: { state, ...extra } }));
  }

  #spawn() {
    const w = new Worker(this.url);                     // classic worker: no {type:'module'}
    this.worker = w;
    this.#setState('loading');
    this.readyPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const err = Object.assign(new Error(`The scanner engine did not start within ${this.readyTimeoutMs / 1000} s.`), { name: 'TimeoutError' });
        this.#fail(err); reject(err);
      }, this.readyTimeoutMs);
      this.readyResolve = (v) => { clearTimeout(timer); resolve(v); };
      this.readyReject = (e) => { clearTimeout(timer); reject(e); };
    });
    this.readyPromise.catch(() => {});                  // callers observe it via whenReady()
    w.onmessage = ({ data }) => {
      if (w !== this.worker) return;
      if (data.type === 'ready') { this.version = data.version; this.#setState('ready', { version: data.version }); return this.readyResolve(data); }
      if (data.type === 'init-error') {
        const err = Object.assign(new Error(data.error.message), { name: data.error.name });
        this.#fail(err); return this.readyReject(err);
      }
      const p = this.pending.get(data.id); if (!p) return;
      clearTimeout(p.timer); this.pending.delete(data.id);
      if (data.ok) p.resolve(data.result);
      else p.reject(Object.assign(new Error(data.error.message), { name: data.error.name }));
    };
    w.onerror = (e) => { e.preventDefault?.(); const err = new Error(`Scanner engine error: ${e.message || 'unknown'}`); this.#fail(err); this.readyReject(err); };
    w.onmessageerror = () => this.#fail(new Error('Scanner engine message could not be read.'));
  }

  #fail(err) {
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); }
    this.pending.clear();
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    this.#setState('error', { error: err });
  }

  whenReady() {
    if (!this.worker && this.state === 'error') this.#spawn();
    return this.readyPromise;
  }

  restart() {
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(Object.assign(new Error('Restarted'), { name: 'AbortError' })); }
    this.pending.clear();
    this.#spawn();
    return this.readyPromise;
  }

  async #request(type, payload, timeoutMs = this.requestTimeoutMs) {
    await this.whenReady();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.#fail(Object.assign(new Error(`The scanner took too long (${type}, ${timeoutMs / 1000} s).`), { name: 'TimeoutError' })), timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.worker.postMessage({ id, type, payload });   // Blobs are structured-cloned by reference: no copy
    });
  }

  detect(blob) { return this.#request('detect', { blob }); }
  scan(blob, corners, mode = 'bw') { return this.#request('scan', { blob, corners, mode }); }
  stats() { return this.#request('stats', {}); }
}
