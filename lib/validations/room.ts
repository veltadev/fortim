import { z } from "zod";
import { pt } from "@/lib/i18n/pt";

const slugSchema = z
  .string()
  .min(1, pt.validations.slugRequired)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, pt.validations.slugFormat);

export const adminCreateRoomSchema = z.object({
  propertyId: z.string().uuid(pt.validations.invalidProperty),
  name: z.string().trim().min(1, pt.validations.roomName).max(120),
  slug: slugSchema,
  sleeps: z.coerce.number().int().min(1).max(50).nullable(),
  description: z.string().trim().max(2000).optional(),
  isActive: z.enum(["true", "false"]),
});

export const adminUpdateRoomSchema = z.object({
  roomId: z.string().uuid(pt.validations.invalidRoom),
  name: z.string().trim().min(1, pt.validations.roomName).max(120),
  slug: slugSchema,
  sleeps: z.coerce.number().int().min(1).max(50).nullable(),
  description: z.string().trim().max(2000).optional(),
  isActive: z.enum(["true", "false"]),
});
