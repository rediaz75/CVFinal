(async () => {
  const r = {};
  try { const { instance } = await WebAssembly.instantiateStreaming(fetch('add.wasm')); r.wasm = `ok add(2,3)=${instance.exports.add(2, 3)}`; }
  catch (e) { r.wasm = `${e.name}: ${e.message.slice(0, 120)}`; }
  try { r.eval = String(new Function('return 6*7')()); } catch (e) { r.eval = `${e.name}`; }
  window.result = r;
})();
