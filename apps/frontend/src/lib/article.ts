import type { ParsedPost } from "@mysite/shared";

export type MicroCMSArticle = {
  id: string;
  title: string;
  /** 「,」区切り */
  tags?: string;
  body: string;
  /** 取り込んだ記事の、元の URL と日付 */
  slug?: string;
  date?: string;
  createdAt: string;
  publishedAt?: string;
  revisedAt?: string;
};

/** 「,」「、」で区切った入力を、重複のないタグの並びにする */
export function splitTags(text: string): string[] {
  const tags = text.split(/[,，、]/).map((tag) => tag.trim());
  return [...new Set(tags)].filter(Boolean);
}

export function toArticlePost(raw: MicroCMSArticle): ParsedPost {
  const publishedAt = raw.publishedAt ?? raw.createdAt;
  const date = raw.date || publishedAt;
  const isRevised = raw.revisedAt && raw.revisedAt !== publishedAt;
  return {
    filePath: `microcms:articles/${raw.id}`,
    frontMatter: {
      title: raw.title,
      date,
      created_at: date,
      updated_at: isRevised ? (raw.revisedAt ?? date) : date,
      draft: false,
      slug: raw.slug || raw.id,
      tags: splitTags(raw.tags ?? ""),
      emoji: "📝",
    },
    body: raw.body,
  };
}
