export function miniExpress() {
  const layers = [];

  const add = (method, path, fn) => {
    layers.push({ method, path, fn });
  };

  return {
    use(pathOrFn, maybeFn) {
      if (typeof pathOrFn === "function") {
        add(null, null, pathOrFn);
      } else {
        add(null, pathOrFn, maybeFn);
      }
    },
    get(path, fn) {
      add("GET", path, fn);
    },
    post(path, fn) {
      add("POST", path, fn);
    },

    async handle(req, res) {
      let i = 0;

      const matches = (layer, isError) => {
        const isErrLayer = layer.fn.length === 4;
        if (isError !== isErrLayer) return false;
        if (layer.method && layer.method !== req.method) return false;
        if (layer.path && layer.path !== req.path) return false;
        return true;
      };

      const next = async (err) => {
        const isError = Boolean(err);

        while (i < layers.length) {
          const layer = layers[i++];
          if (!matches(layer, isError)) continue;

          try {
            if (isError) {
              await layer.fn(err, req, res, next);
            } else {
              await layer.fn(req, res, next);
            }
            return;
          } catch (problem) {
            await next(problem);
            return;
          }
        }

        if (!isError && res.send) {
          res.send(404, `No route for ${req.method} ${req.path}`);
        }
      };

      await next();
    },
  };
}