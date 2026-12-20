import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v ? v : null)); // "" becomes NULL

export const addressSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the recipient's name").max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter the street address").max(200),
  line2: optionalText,
  city: z.string().trim().min(2, "Enter the city").max(100),
  state: z.string().trim().min(2, "Enter the state").max(100),
  postal_code: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code"),
  is_default: z.boolean().optional(),
});

export const addressIdSchema = z.coerce.number().int().positive();