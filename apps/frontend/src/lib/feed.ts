import type { ParsedPost } from "@mysite/shared";
import { type Category, toCategory } from "./category";
import { toExcerpt } from "./markdown";
import type { QuotedMemo } from "./quote";

export type PostSummary = {
  slug: string;
  title: string;
  publishedAt: string;
  excerpt: string;
  category: Category;
  tags: string[];
};

export type FeedItem =
  | ({ kind: "memo" } & QuotedMemo)
  | ({ kind: "post" } & PostSummary);

export function toPostSummary({
  frontMatter: fm,
  body,
}: ParsedPost): PostSummary {
  return {
    slug: fm.slug,
    title: fm.title,
    publishedAt: fm.created_at,
    excerpt: toExcerpt(body),
    category: toCategory(fm.tags),
    tags: fm.tags,
  };
}

/** つぶやきと記事を混ぜて新しい順に並べる */
export function buildFeed(
  memos: QuotedMemo[],
  posts: PostSummary[],
): FeedItem[] {
  const items: FeedItem[] = [
    ...memos.map((memo) => ({ kind: "memo" as const, ...memo })),
    ...posts.map((post) => ({ kind: "post" as const, ...post })),
  ];
  return items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
