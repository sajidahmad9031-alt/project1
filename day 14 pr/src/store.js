
// src/store.js
function inLine(load, save) {
  let queue = Promise.resolve();

  return function change(job) {
    const run = queue.then(async () => {
      const current = await load();
      const result = await job(current);
      const next = result && "state" in result ? result.state : current;
      await save(next);
      return result && "value" in result ? result.value : result;
    });

    queue = run.catch(() => {});
    return run;
  };
}

export function memoryStore(products = []) {
  let data = structuredClone(products);

  const load = async () => structuredClone(data);
  const save = async (next) => {
    data = structuredClone(next);
  };

  return {
    load,
    change: inLine(load, save),
  };
}

export { inLine };