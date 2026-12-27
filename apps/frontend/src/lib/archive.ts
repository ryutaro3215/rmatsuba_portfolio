import type { PostSummary } from "./feed";

/** 記事ファイルのタグを画面に出すときの名前。ここにないタグはそのまま出す */
const tagLabels: Record<string, string> = {
  statistic: "統計学",
  mathematica: "数学",
  "machine-learning": "機械学習",
  economics: "経済学",
  analysis: "解析学",
  essay: "考えごと",
  book: "本",
  research: "研究",
  web: "Web",
};

export const toTagLabel = (tag: string) => tagLabels[tag] ?? tag;

/** 画面に出る名前で入力されたタグを、記事ファイルと同じ書き方に戻す */
export const toTagValue = (label: string) =>
  Object.keys(tagLabels).find((tag) => tagLabels[tag] === label) ?? label;

/** 日本時間での年月（2026-06 の形） */
export function toMonth(iso: string): string {
  const jst = new Date(Date.parse(iso) + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 7);
}

export function toMonthLabel(month: string): string {
  const [year, number] = month.split("-");
  return `${year}年${Number(number)}月`;
}

export type Entry = { value: string; label: string; count: number };
export type ArchiveIndex = { tags: Entry[]; months: Entry[] };

function count(values: string[], toLabel: (value: string) => string): Entry[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({
    value,
    label: toLabel(value),
    count,
  }));
}

/** 記事をタグ別（多い順）と月別（新しい順）に数える */
export function toArchiveIndex(posts: PostSummary[]): ArchiveIndex {
  return {
    tags: count(
      posts.flatMap((post) => post.tags),
      toTagLabel,
    ).sort((a, b) => b.count - a.count),
    months: count(
      posts.map((post) => toMonth(post.publishedAt)),
      toMonthLabel,
    ).sort((a, b) => b.value.localeCompare(a.value)),
  };
}
