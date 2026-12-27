/** 記事のジャンル。トップページではこの順に並べる */
export const categories = {
  research: "研究",
  book: "本",
  study: "勉強",
  essay: "考えごと",
} as const;

export type Category = keyof typeof categories;

const RESEARCH_TAGS = ["research", "研究ツール"];

/** タグからジャンルを1つ決める。どれにも当たらない記事は勉強に入れる */
export function toCategory(tags: string[]): Category {
  if (tags.includes("book")) return "book";
  if (tags.some((tag) => RESEARCH_TAGS.includes(tag))) return "research";
  if (tags.includes("essay")) return "essay";
  return "study";
}
