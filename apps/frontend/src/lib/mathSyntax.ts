/** 行頭から始まる独立した数式の書き出し。引用や字下げの中でも使える */
const BLOCK_START =
  /^([\s>]*)(\$\$|\\\[|\\begin\{((?:equation|align|alignat|gather)\*?)\})(.*)$/;
const CODE_FENCE = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)?(`{3,}|~{3,})/;
/** コードと $…$ はそのまま残し、\(…\) だけを拾う */
const INLINE =
  /(`+)(?!`).+?(?<!`)\1(?!`)|\$[^$]+\$|(?<!\\)\\\((.+?)(?<!\\)\\\)/g;

/** 独立した数式を1つ読む。閉じていなければ null */
function readBlock(
  lines: string[],
  start: number,
): { lines: string[]; next: number } | null {
  const match = lines[start].match(BLOCK_START);
  if (!match) return null;
  const [, prefix, open, env, rest] = match;
  const close = env ? `\\end{${env}}` : open === "\\[" ? "\\]" : "$$";

  const inner: string[] = [];
  for (let i = start; i < lines.length; i++) {
    const line = (i === start ? prefix + rest : lines[i]).trimEnd();
    const at = line.indexOf(close);
    if (at === -1) {
      // 閉じ忘れの \[ が、離れた段落まで数式にしてしまうのを防ぐ
      const isBlank = i > start && !line.trim();
      if (CODE_FENCE.test(line) || (open === "\\[" && isBlank)) {
        return null;
      }
      inner.push(line);
      continue;
    }
    // 閉じたあとに文が続くなら、独立した数式ではない
    if (at + close.length !== line.length) return null;
    inner.push(line.slice(0, at));
    const body = inner.filter((l) => l.replace(/[\s>]/g, "") !== "");
    if (body.length === 0) return null;
    if (env) {
      body.unshift(prefix + open);
      body.push(prefix + close);
    }
    return { lines: [`${prefix}$$`, ...body, `${prefix}$$`], next: i + 1 };
  }
  return null;
}

/**
 * LaTeX の書き方を、remark-math が読める $…$ と、$$ だけの行で囲む形にそろえる。
 * 対応するのは \(…\)、\[…\]、\begin{align} など、1行で書いた $$…$$。
 */
export function normalizeMath(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const out: string[] = [];
  let fence: string | null = null;

  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    const marker = line.match(CODE_FENCE)?.[1];
    if (fence) {
      if (marker?.startsWith(fence)) fence = null;
    } else if (marker) {
      fence = marker;
    } else {
      const block = readBlock(lines, i);
      if (block) {
        out.push(...block.lines);
        i = block.next;
        continue;
      }
      out.push(
        line.replace(INLINE, (all, _ticks, math?: string) =>
          math ? `$${math.trim()}$` : all,
        ),
      );
      i++;
      continue;
    }
    out.push(line);
    i++;
  }
  return out.join("\n");
}
