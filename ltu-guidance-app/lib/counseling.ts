import { z } from "zod";
export const uuid = z.string().uuid();
export const feedbackInput = z
  .object({
    target_kind: z.enum(["experience", "writing"]),
    target_id: z.string().min(1).max(100),
    student_version: z.number().int().positive(),
    quote: z.string().max(1500).default(""),
    body: z.string().trim().min(1).max(4000),
  })
  .strict();
export const replyInput = z
  .object({ feedback_id: uuid, body: z.string().trim().min(1).max(4000) })
  .strict();
export type Feedback = {
  id: string;
  student_id: string;
  teacher_id: string;
  teacher_name: string;
  target_kind: "experience" | "writing";
  target_id: string;
  target_title: string;
  target_snapshot: string;
  student_version: number;
  quote: string;
  body: string;
  created_at: string;
};
export type FeedbackReply = {
  id: string;
  feedback_id: string;
  student_id: string;
  body: string;
  created_at: string;
};
