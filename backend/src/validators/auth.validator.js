import z from "zod"

export const registerSchema = z.object({
  full_name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  email: z.email("Invalid email address")
    .trim()
    .toLowerCase()
    .max(255, "Email is too long"),

  password: z.string()
    .min(8, "Password must contain at least 8 characters")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must not exceed 72 UTF-8 bytes"
    ),
});


export const loginSchema = z.object({
  email: z.email("Invalid email address")
    .trim()
    .toLowerCase(),

  password: z.string()
    .min(1, "Password is required"),
});


 
