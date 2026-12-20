import { z } from "zod";

export const addItemSchema = z.object({
  variant_id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10),
});

export const itemIdSchema = z.coerce.number().int().positive();