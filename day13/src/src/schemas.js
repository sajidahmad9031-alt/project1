import { z } from "zod";

const trimmedString = (min, max) =>
  z.string().trim().min(min).max(max);

export const newProductSchema = z
  .object({
    name: trimmedString(2, 100),
    category: trimmedString(2, 50),
    price: z.number().finite().positive(),
    stock: z.number().int().min(0).default(0),
  })
  .strict();

export const changeProductSchema = z
  .object({
    name: trimmedString(2, 100).optional(),
    category: trimmedString(2, 50).optional(),
    price: z.number().finite().positive().optional(),
    stock: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "nothing to change",
  });

export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(["id", "-id", "price", "-price", "name", "-name"]).default("id"),
  q: z.string().trim().optional(),
});

export const newOrderSchema = z
  .object({
    items: z
      .array(
        z.object({
          id: z.coerce.number().int().positive(),
          qty: z.coerce.number().int().positive(),
        }).strict()
      )
      .min(1),
  })
  .strict();