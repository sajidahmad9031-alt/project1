import { randomUUID } from "node:crypto";
import { HttpError } from "./errors.js";

export function requestLog() {
  return (req, res, next) => {
    const id = randomUUID().slice(0, 8);
    const start = performance.now();

    req.requestId = id;
    res.set("X-Request-Id", id);

    res.on("finish", () => {
      const ms = Math.round(performance.now() - start);
      const path = req.originalUrl || req.url;
      console.log(`${id} ${req.method} ${path} ${res.statusCode} ${ms}ms`);
    });

    next();
  };
}

export function requireKey(expectedKey) {
  if (!expectedKey) {
    throw new Error("Missing API_KEY in environment (.env)");
  }

  return (req, res, next) => {
    const provided = req.get("X-Api-Key");
    if (provided !== expectedKey) {
      return next(new HttpError(401, "Invalid or missing API key"));
    }
    next();
  };
}

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const input = source === "query" ? req.query : (req.body ?? {});
    const parsed = schema.safeParse(input);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.length ? issue.path.join(".") : "(all)",
        problem: issue.message,
      }));
      return next(new HttpError(400, "The data is not valid", details));
    }

    req.valid = { ...(req.valid ?? {}), [source]: parsed.data };
    next();
  };
}

export function notFound(req, res, next) {
  next(new HttpError(404, `No route for ${req.method} ${req.originalUrl || req.url}`));
}

export function errorHandler(err, req, res, next) {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The body is not valid JSON" });
  }

  if (err instanceof HttpError) {
    const payload = { error: err.message };
    if (err.details) payload.details = err.details;
    return res.status(err.status).json(payload);
  }

  console.error(err);
  return res.status(500).json({ error: "Something went wrong on our side" });
}