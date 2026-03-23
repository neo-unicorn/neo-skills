import { z } from "zod";

export const PlatformSchema = z.enum([
  "facebook",
  "instagram",
  "tiktok",
  "xiaohongshu",
]);

export const StatusSchema = z.object({
  date: z.string(),
  business: z.literal("寿司"),
  week: z.number().optional(),
  b2c_angle: z.string().optional(),
  b2b_angle: z.string().optional(),
  review_state: z.enum([
    "pending_review",
    "approved",
    "skipped",
    "publishing",
    "posted",
    "partial",
    "failed",
  ]),
  approved_by: z.string().optional(),
  approved_at: z.string().optional(),
  approved_platforms: z.array(PlatformSchema).optional(),
  images: z.enum(["ready", "failed", "pending"]).optional(),
  video: z.enum(["pending_manual", "ready", "posted"]).optional(),
  posted_platforms: z.array(PlatformSchema).default([]),
  publish_errors: z.record(z.string(), z.string()).optional(),
  files: z.array(z.string()).default([]),
  last_updated: z.string(),
});

export type Status = z.infer<typeof StatusSchema>;
export type Platform = z.infer<typeof PlatformSchema>;
