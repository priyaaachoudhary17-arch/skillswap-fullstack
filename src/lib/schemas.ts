import { z } from "zod";

export const activeMemberSchema = z.object({ memberId: z.string().uuid() });
export const offerSchema = z.object({
  title: z.string().trim().min(3).max(80),
  category: z.string().trim().min(2).max(40),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  durationMinutes: z.union([z.literal(30), z.literal(60)]),
  creditCost: z.number().int().min(1).max(5),
  description: z.string().max(500).default(""),
  slots: z.array(z.string().datetime()).min(1).max(12).refine((slots) => new Set(slots).size === slots.length, "Available time slots must be unique."),
});
export const ratingSchema = z.object({ score: z.number().int().min(1).max(5) });
export const bookingSchema = z.object({ offerId: z.string().uuid(), slotId: z.string().uuid(), idempotencyKey: z.string().min(12).max(100) });
export const mutationSchema = z.object({ idempotencyKey: z.string().min(12).max(100) });
