import { type Entry, toArchiveIndex } from "../../lib/archive";
import { toPostSummary } from "../../lib/feed";
import { getAllPosts } from "../../lib/posts";
import { genres } from "../../lib/submission";

export type WriteData = { tags: Pick<Entry, "value" | "label">[] };

/** 候補に出すタグ。ジャンルを決めるタグは別の欄で選ぶので除く */
export async function data(): Promise<WriteData> {
  const reserved = ["book", ...genres.map((genre) => genre.value)];
  const { tags } = toArchiveIndex((await getAllPosts()).map(toPostSummary));
  return {
    tags: tags
      .filter(({ value }) => !reserved.includes(value))
      .map(({ value, label }) => ({ value, label })),
  };
}
