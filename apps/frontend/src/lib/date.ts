const formatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** 事前生成とブラウザで表示がずれないよう、常に日本時間で整形する */
export function formatDate(iso: string): string {
  return formatter.format(new Date(iso));
}
