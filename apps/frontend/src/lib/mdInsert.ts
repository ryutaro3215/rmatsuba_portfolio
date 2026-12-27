/** 本文のどこを、何に置き換えて、そのあとどこを選んでおくか */
export type Edit = {
  from: number;
  to: number;
  insert: string;
  selectFrom: number;
  selectTo: number;
};

type Shortcut = { code: string; shift?: boolean; alt?: boolean };

type Format =
  /** 選んだ文字の前後に付ける。もう一度押すと外す */
  | { kind: "wrap"; before: string; after: string; sample: string }
  /** 選んだ行の先頭に付ける。もう一度押すと外す */
  | { kind: "line"; prefix: (index: number) => string; pattern: RegExp }
  /** 前後を1行空けて入れる。{} に選んだ文字か見本が入る */
  | { kind: "block"; template: string; sample: string };

export type Command = {
  id: string;
  label: string;
  shortcut?: Shortcut;
  format: Format;
};

const HEADING = /^#{1,6}\s+/;
/** 箇条書きと番号付きは、押し直すと互いに入れ替わる */
const LIST = /^(?:[-*+]|\d+[.)])\s+/;

/** 本文欄の上に、この順で並べる */
export const commands: Command[] = [
  {
    id: "h2",
    label: "見出し",
    shortcut: { code: "Digit2", alt: true },
    format: { kind: "line", prefix: () => "## ", pattern: HEADING },
  },
  {
    id: "h3",
    label: "小見出し",
    shortcut: { code: "Digit3", alt: true },
    format: { kind: "line", prefix: () => "### ", pattern: HEADING },
  },
  {
    id: "bold",
    label: "太字",
    shortcut: { code: "KeyB" },
    format: { kind: "wrap", before: "**", after: "**", sample: "太字" },
  },
  {
    id: "link",
    label: "リンク",
    shortcut: { code: "KeyK" },
    format: {
      kind: "wrap",
      before: "[",
      after: "](https://)",
      sample: "リンクの文字",
    },
  },
  {
    id: "bullet",
    label: "箇条書き",
    shortcut: { code: "Digit8", shift: true },
    format: { kind: "line", prefix: () => "- ", pattern: LIST },
  },
  {
    id: "number",
    label: "番号付き",
    shortcut: { code: "Digit7", shift: true },
    format: {
      kind: "line",
      prefix: (index) => `${index + 1}. `,
      pattern: LIST,
    },
  },
  {
    id: "quote",
    label: "引用",
    shortcut: { code: "Digit9", shift: true },
    format: { kind: "line", prefix: () => "> ", pattern: /^>\s?/ },
  },
  {
    id: "math",
    label: "数式（文中）",
    shortcut: { code: "KeyJ" },
    format: { kind: "wrap", before: "$", after: "$", sample: "x^2" },
  },
  {
    id: "math-block",
    label: "数式（独立）",
    shortcut: { code: "KeyJ", shift: true },
    format: { kind: "block", template: "$$\n{}\n$$", sample: "y = ax + b" },
  },
  {
    id: "code",
    label: "コード（文中）",
    shortcut: { code: "KeyE" },
    format: { kind: "wrap", before: "`", after: "`", sample: "code" },
  },
  {
    id: "code-block",
    label: "コード",
    shortcut: { code: "KeyE", shift: true },
    format: {
      kind: "block",
      template: "```python\n{}\n```",
      sample: "# ここにコード",
    },
  },
  {
    id: "table",
    label: "表",
    format: {
      kind: "block",
      template: "| {} | 見出し |\n|---|---|\n| 内容 | 内容 |",
      sample: "見出し",
    },
  },
  {
    id: "rule",
    label: "区切り線",
    format: { kind: "block", template: "---\n\n{}", sample: "" },
  },
];

export const imageShortcut: Shortcut = { code: "KeyI" };

type KeyInput = {
  code: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
};

/** Mac では ⌘、ほかでは Ctrl と一緒に押されたか */
export const matches = (
  key: KeyInput,
  { code, shift = false, alt = false }: Shortcut,
  isMac: boolean,
) =>
  key.code === code &&
  key.shiftKey === shift &&
  key.altKey === alt &&
  key.metaKey === isMac &&
  key.ctrlKey === !isMac;

/** 画面に出すキーの名前 */
export function toKeyLabel(
  { code, shift, alt }: Shortcut,
  isMac: boolean,
): string {
  const key = code.replace(/^(Key|Digit)/, "");
  return isMac
    ? `${alt ? "⌥" : ""}${shift ? "⇧" : ""}⌘${key}`
    : ["Ctrl", alt && "Alt", shift && "Shift", key].filter(Boolean).join("+");
}

function wrap(
  text: string,
  start: number,
  end: number,
  { before, after, sample }: Extract<Format, { kind: "wrap" }>,
): Edit {
  const selected = text.slice(start, end);
  const isWrapped =
    selected !== "" &&
    text.slice(0, start).endsWith(before) &&
    text.slice(end).startsWith(after);
  if (isWrapped) {
    const from = start - before.length;
    return {
      from,
      to: end + after.length,
      insert: selected,
      selectFrom: from,
      selectTo: from + selected.length,
    };
  }
  const inner = selected || sample;
  const selectFrom = start + before.length;
  return {
    from: start,
    to: end,
    insert: before + inner + after,
    selectFrom,
    selectTo: selectFrom + inner.length,
  };
}

function prefixLines(
  text: string,
  start: number,
  end: number,
  { prefix, pattern }: Extract<Format, { kind: "line" }>,
): Edit {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = text.indexOf("\n", end);
  const to = lineEnd === -1 ? text.length : lineEnd;
  const lines = text.slice(from, to).split("\n");
  const isOn = lines.every((line, i) => line.startsWith(prefix(i)));
  const insert = lines
    .map((line, i) => (isOn ? "" : prefix(i)) + line.replace(pattern, ""))
    .join("\n");
  const caret = from + insert.length;
  // 1行だけなら続けて書けるように行末へ、複数行なら選んだままにする
  return {
    from,
    to,
    insert,
    selectFrom: lines.length > 1 ? from : caret,
    selectTo: caret,
  };
}

/** 前後の文と混ざらないよう、1行ずつ空けて入れる */
export function insertBlock(
  text: string,
  start: number,
  end: number,
  template: string,
  sample: string,
): Edit {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const lead =
    before === "" || before.endsWith("\n\n")
      ? ""
      : before.endsWith("\n")
        ? "\n"
        : "\n\n";
  const tail = after.startsWith("\n\n")
    ? ""
    : after.startsWith("\n")
      ? "\n"
      : "\n\n";
  const inner = text.slice(start, end) || sample;
  const [head, foot] = template.split("{}");
  const selectFrom = start + lead.length + head.length;
  return {
    from: start,
    to: end,
    insert: lead + head + inner + foot + tail,
    selectFrom,
    selectTo: selectFrom + inner.length,
  };
}

export function applyFormat(
  text: string,
  start: number,
  end: number,
  format: Format,
): Edit {
  if (format.kind === "wrap") return wrap(text, start, end, format);
  if (format.kind === "line") return prefixLines(text, start, end, format);
  return insertBlock(text, start, end, format.template, format.sample);
}
