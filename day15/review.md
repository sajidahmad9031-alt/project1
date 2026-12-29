# PR Review: Add discount codes (`discount.js`)

Thanks for putting this together—supporting promo codes and recommendations is great. Before merging, here are 8 things to tighten up:

1. **Loose equality & hardcoded key (`if (req.query.key == "tiger-42")`)** — Use strict comparison / `crypto.timingSafeEqual` and read secrets from `process.env`.
2. **State change on `GET /api/discount/add`** — Move mutations to `POST` behind authentication.
3. **Unvalidated `code` and `percent`** — Use a `Map`, normalize codes, and enforce finite `0..100` bounds.
4. **Missing response on unauthorized requests** — Return `401`/`403` in an `else` branch so requests don't hang.
5. **Client-supplied `req.body.price`** — Recompute totals server-side from catalog prices.
6. **Unawaited `store.change(...)`** — `await` the mutation inside `try/catch` and return the created order.
7. **Logging `req.body.cardNumber`** — Never log raw card numbers; use payment tokens and non-sensitive IDs.
8. **Missing error handling on `POST /api/pay`** — Validate inputs and pass errors to `next(err)`.