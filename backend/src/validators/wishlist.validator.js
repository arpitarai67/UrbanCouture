import { z } from "zod";

export const productIdSchema = z.coerce.number().int().positive();

export const addWishlistSchema = z.object({
  product_id: productIdSchema,
});