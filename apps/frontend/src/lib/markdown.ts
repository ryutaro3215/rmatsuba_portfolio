/** マークダウン記法を除去してプレーンテキストに変換 */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/\n+/g, " ")
    .trim();
}

/** マークダウン本文から meta description 用の要約テキストを生成 */
export function toDescription(body: string, maxLen = 160): string {
  const text = stripMarkdown(body);
  return text.length > maxLen ? `${text.slice(0, maxLen).trimEnd()}…` : text;
}

/** 一覧に出す書き出し。見出し・箇条書き・数式や、「：」で終わる前置き、「」だけの段落を除いた最初の段落を使う */
export function toExcerpt(body: string, maxLen = 90): string {
  const paragraph = body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find(
      (block) =>
        block &&
        !/^[#>|`\-*\d]|\$|\\[[(]|\\begin|\[\[|[：:]$|^「[^」]*」$/.test(block),
    );
  return paragraph ? toDescription(paragraph, maxLen) : "";
}
