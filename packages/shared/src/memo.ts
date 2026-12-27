import { z } from "zod";

/** つぶやき（短文投稿） */
export const MemoSchema = z.object({
  id: z.string(),
  body: z.string().min(1),
  publishedAt: z.string(),
});

export type Memo = z.infer<typeof MemoSchema>;
