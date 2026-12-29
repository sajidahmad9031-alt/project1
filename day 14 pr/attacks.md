# Stored XSS Notes

- **Payload:** `<img src=x onerror="document.body.innerHTML='<h1>HACKED</h1>'">`
- **With `textContent`:** The browser renders the raw string literally; no event handler executes.
- **With `innerHTML`:** The browser parses `<img>` and runs `onerror`, wiping `document.body`.
- **Defense in depth:** Keep `textContent` in `make()` as the primary wall, and enforce schema bounds (such as Zod's 80-character limit) as a secondary wall.