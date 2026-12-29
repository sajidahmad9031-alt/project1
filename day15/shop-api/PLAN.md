1. Files: store.js, app.js, rate-limit.js, tips.js, public/page.js, scripts/seed-orders.js, test/tips.test.js.
2. Data: persist { products, orders } together where each order has { id, items, createdAt }.
3. Endpoints: GET /api/products/:id/tips returns up to 3 product objects ([] if unseen).
4. UI: on add-to-cart, fetch tips for the added product and render 3 compact cards.
5. Tests: tips update after order; failed order keeps stock/orders unchanged; unknown ID returns [].