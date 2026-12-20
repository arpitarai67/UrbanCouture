import { z } from "zod";

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Name is too short").max(100),
});

// If your registerSchema exports its password rule, import and reuse it instead.
// Otherwise keep this in sync with it. 72 is bcrypt's byte limit.
const passwordRule = z
  .string()
  .min(8, "At least 8 characters")
  .max(72, "At most 72 characters")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/[0-9]/, "Include a number");

export const changePasswordSchema = z.object({
  current_password: z.string().optional(),
  new_password: passwordRule,
});