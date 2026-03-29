import { z } from "zod";
import { pt } from "@/lib/i18n/pt";

export const accessRequestSchema = z.object({
  fullName: z.string().trim().min(1, pt.validations.fullName).max(200),
  email: z.string().trim().email(pt.validations.email).max(320),
  message: z.string().trim().max(2000).optional(),
});
