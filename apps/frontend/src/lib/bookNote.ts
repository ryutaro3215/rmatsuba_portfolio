import type { ParsedPost } from "@mysite/shared";
import schema from "../data/book-notes.schema.json";

type FieldId = "title" | "author" | "summary" | "quote" | "change";

export type MicroCMSBookNote = {
  id: string;
  createdAt: string;
  publishedAt?: string;
  revisedAt?: string;
} & Partial<Record<FieldId, string>>;

// 項目名と最低文字数は、microCMS に読み込ませる設定ファイルと共有する。
// ファイルでの並び順が、そのまま記事の見出しの順になる。
export const bookFields = schema.apiFields.map((field) => ({
  id: field.fieldId as FieldId,
  heading: field.name,
  hint: field.description,
  min: field.textSizeLimitValidation.textSize.min,
  max: field.textSizeLimitValidation.textSize.max ?? undefined,
  multiline: field.kind === "textArea",
}));

const read = (raw: MicroCMSBookNote, id: FieldId) => (raw[id] ?? "").trim();

/** 入力欄の改行を、記事でもそのまま改行として出す */
const keepLineBreaks = (text: string) =>
  text.replace(/\r\n/g, "\n").replace(/([^\n])\n(?!\n)/g, "$1  \n");

/** 最初の段落を引用にする。空行で理由と分かれていなければ、そのまま出す */
function quoteFirstParagraph(text: string): string {
  const [quote, ...reason] = text.split(/\n\s*\n/);
  if (reason.length === 0) return text;
  return [quote.replace(/^/gm, "> "), ...reason].join("\n\n");
}

export const toBookTitle = (title: string, author: string) =>
  `『${title}』（${author}）を読んで`;

/** 必須項目がすべて埋まっていれば記事にする。足りなければ null */
export function toBookPost(raw: MicroCMSBookNote): ParsedPost | null {
  const missing = bookFields.filter(
    ({ id, min }) => read(raw, id).length < min,
  );
  if (missing.length > 0) {
    const names = missing.map(
      ({ heading, min }) => `${heading}（${min}字以上）`,
    );
    console.warn(
      `本の記事「${read(raw, "title") || raw.id}」は未完成なので公開しません。足りない項目: ${names.join("、")}`,
    );
    return null;
  }

  const body = bookFields
    .filter(({ id }) => id !== "title" && id !== "author")
    .map(({ id, heading }) => {
      const text = keepLineBreaks(read(raw, id));
      return `## ${heading}\n\n${id === "quote" ? quoteFirstParagraph(text) : text}`;
    })
    .join("\n\n");
  const publishedAt = raw.publishedAt ?? raw.createdAt;

  return {
    filePath: `microcms:book-notes/${raw.id}`,
    frontMatter: {
      title: toBookTitle(read(raw, "title"), read(raw, "author")),
      date: publishedAt,
      created_at: publishedAt,
      updated_at: raw.revisedAt ?? publishedAt,
      draft: false,
      slug: raw.id,
      tags: ["book"],
      emoji: "📖",
    },
    body,
  };
}
