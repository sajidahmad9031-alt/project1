export function createRateLimitMiddleware(allow, HttpError) {
  return function limit(req, res, next) {
    const decision = allow(req.ip ?? "unknown");
    if (!decision.ok) {
      res.set("Retry-After", String(decision.retryAfter));
      const err = HttpError
        ? new HttpError(429, `Too many requests. Try again in ${decision.retryAfter} seconds.`)
        : Object.assign(
            new Error(`Too many requests. Try again in ${decision.retryAfter} seconds.`),
            { status: 429 }
          );
      return next(err);
    }
    return next();
  };
}