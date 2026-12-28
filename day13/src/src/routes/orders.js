import { Router } from "express";
import { placeOrder } from "../logic.js";
import { validate } from "../middleware.js";
import { newOrderSchema } from "../schemas.js";

export function ordersRoutes(store) {
  const router = Router();

  router.post("/", validate(newOrderSchema), async (req, res) => {
    let createdOrder;

    await store.change((products) => {
      const result = placeOrder(products, req.valid.body.items);
      createdOrder = result.order;
      return result.products;
    });

    res.status(201).json(createdOrder);
  });

  return router;
}