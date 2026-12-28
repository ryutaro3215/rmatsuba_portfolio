import { toTagValue } from "./archive";
import { splitTags } from "./article";
import { bookFields } from "./bookNote";

/** 投稿画面と、送信を受ける処理（src/server/submitPost.ts）の両方で使う決まり */
export type Kind = "memo" | "book" | "article";
export type Values = Record<string, string>;

export type Field = {
  id: string;
  label: string;
  hint?: string;
  min: number;
  max?: number;
  multiline?: boolean;
  /** 書式のボタンを付ける */
  markdown?: boolean;
};

type KindConfig = {
  label: string;
  /** microCMS の API 名 */
  endpoint: string;
  /** 公開後のページの場所 */
  path: string;
  fields: Field[];
};

export const kinds: Record<Kind, KindConfig> = {
  memo: {
    label: "つぶやき",
    endpoint: "memos",
    path: "/memos",
    fields: [
      {
        id: "body",
        label: "本文",
        hint: "X や note などの URL を貼ると、引用カードで表示します。",
        min: 1,
        multiline: true,
      },
    ],
  },
  book: {
    label: "本",
    endpoint: "book-notes",
    path: "/blogs",
    fields: bookFields.map(({ id, heading, hint, min, max, multiline }) => ({
      id,
      label: heading,
      hint,
      min,
      max,
      multiline,
    })),
  },
  article: {
    label: "記事",
    endpoint: "articles",
    path: "/blogs",
    fields: [
      { id: "title", label: "題名", min: 1, max: 100 },
      {
        id: "body",
        label: "本文",
        hint: "文字を選んでボタンかキーを押すと、書式が付きます。",
        min: 1,
        multiline: true,
        markdown: true,
      },
    ],
  },
};

export const isKind = (value: unknown): value is Kind =>
  typeof value === "string" && Object.hasOwn(kinds, value);

/** 記事のジャンルと、それを表すタグ。勉強はタグなしで決まる */
export const genres = [
  { value: "study", label: "勉強" },
  { value: "research", label: "研究" },
  { value: "book", label: "本" },
  { value: "essay", label: "考えごと" },
];

/** 記事の URL に使える文字だけか */
export const isSlug = (text: string) => /^[A-Za-z0-9_-]{1,100}$/.test(text);

/** 項目ごとの直すべき点。空なら送ってよい */
export function findProblems(kind: Kind, values: Values): Values {
  const problems: Values = {};
  for (const { id, min, max } of kinds[kind].fields) {
    const { length } = (values[id] ?? "").trim();
    if (length === 0) problems[id] = "まだ書かれていません。";
    else if (length < min)
      problems[id] = `あと${min - length}字書いてください。`;
    else if (max && length > max)
      problems[id] = `${length - max}字減らしてください。`;
  }
  // 取り込んだ記事だけが持つ項目
  if (kind === "article") {
    if (values.slug && !isSlug(values.slug)) {
      problems.slug = "slug に使えるのは、半角の英数字と - _ だけです。";
    }
    if (values.date && Number.isNaN(Date.parse(values.date))) {
      problems.date = "日付を読めません。";
    }
  }
  return problems;
}

/** 入力を microCMS に送る形にする。決めた項目だけを通す */
export function toContent(kind: Kind, values: Values): Values {
  const content: Values = {};
  for (const { id } of kinds[kind].fields) {
    content[id] = (values[id] ?? "").trim();
  }
  if (kind === "article") {
    const genre = values.genre === "study" ? "" : (values.genre ?? "");
    const tags = splitTags(`${genre},${values.tags ?? ""}`).map(toTagValue);
    content.tags = [...new Set(tags)].join(",");
    if (values.slug) content.slug = values.slug;
    if (values.date) content.date = new Date(values.date).toISOString();
  }
  return content;
}
