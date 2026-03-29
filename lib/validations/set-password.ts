import { z } from "zod";
import { pt } from "@/lib/i18n/pt";

export const setPasswordFormSchema = z
  .object({
    password: z.string().min(8, pt.validations.passwordMin),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: pt.validations.passwordsMismatch,
    path: ["confirmPassword"],
  });
