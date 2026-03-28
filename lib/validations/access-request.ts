import { z } from "zod";

export const accessRequestSchema = z.object({
  fullName: z.string().trim().min(1, "Please enter your name.").max(200),
  email: z.string().trim().email("Enter a valid email.").max(320),
  message: z.string().trim().max(2000).optional(),
});
