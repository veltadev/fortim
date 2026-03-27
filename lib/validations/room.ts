import { z } from "zod";

const slugSchema = z
  .string()
  .min(1, "Slug is required.")
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens only.");

export const adminCreateRoomSchema = z.object({
  propertyId: z.string().uuid("Invalid property."),
  name: z.string().trim().min(1).max(120),
  slug: slugSchema,
  sleeps: z.coerce.number().int().min(1).max(50).nullable(),
  description: z.string().trim().max(2000).optional(),
  isActive: z.enum(["true", "false"]),
});

export const adminUpdateRoomSchema = z.object({
  roomId: z.string().uuid("Invalid room."),
  name: z.string().trim().min(1).max(120),
  slug: slugSchema,
  sleeps: z.coerce.number().int().min(1).max(50).nullable(),
  description: z.string().trim().max(2000).optional(),
  isActive: z.enum(["true", "false"]),
});
