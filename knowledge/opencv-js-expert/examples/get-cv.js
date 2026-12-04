// Shared by the examples: resolve the ready `cv` whatever shape the build exposes.
// 1. MODULARIZE builds (4.13 docs): `cv` is a real Promise -> await it.
// 2. Classic builds (4.12 we pin): `cv` is the Emscripten Module object, which has its own `then`
//    method (a "thenable"). Passing a thenable to resolve() makes the Promise call `then` again and
//    again, and it never settles. So remove `then` before resolving.
function getCv() {
  return new Promise((resolve) => {
    const g = self.cv;
    const done = (m) => { if (!(m instanceof Promise) && typeof m.then === 'function') delete m.then; resolve(m); };
    if (g instanceof Promise) return g.then(done);
    if (g && g.Mat) return done(g);
    g.onRuntimeInitialized = () => done(g);
  });
}
