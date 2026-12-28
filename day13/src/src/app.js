import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorHandler, notFound, requestLog } from "./middleware.js";
import { ordersRoutes } from "./routes/orders.js";
import { productRoutes } from "./routes/products.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ store, apiKey }) {
    const app = express();

    app.use(requestLog());
    app.use(express.json());
    app.use(express.static(path.join(__dirname, "public")));

    app.use("/api/products", productRoutes(store, apiKey));
    app.use("/api/orders", ordersRoutes(store));

    app.use(notFound);
    app.use(errorHandler);

    return app;
}