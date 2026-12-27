import type { Root } from "./renderMarkdown";

type Element = Extract<Root["children"][number], { type: "element" }>;
type Node = Element["children"][number];

const SHELL = /^language-(bash|sh|shell|zsh|console|shell-session)$/;
/** 画面の写し。$ で始まる行だけがコマンドで、ほかは出力 */
const SESSION = /^language-(console|shell-session)$/;
/** このあとに続く語は、行の途中でもコマンド名になる */
const SEPARATOR = /^(&&|\|\|?|;)$/;
const COMMAND = /^(\s*(?:\$\s+)?)([\w./~-]+)(?=\s|$)/;
const OPTION = /(?<=^|\s)--?[A-Za-z][\w-]*/g;

const classesOf = (node: Element) =>
  Array.isArray(node.properties.className) ? node.properties.className : [];

const mark = (value: string, className: string): Element => ({
  type: "element",
  tagName: "span",
  properties: { className: [className] },
  children: [{ type: "text", value }],
});

function splitOptions(text: string): Node[] {
  const nodes: Node[] = [];
  let from = 0;
  for (const match of text.matchAll(OPTION)) {
    if (match.index > from) {
      nodes.push({ type: "text", value: text.slice(from, match.index) });
    }
    nodes.push(mark(match[0], "pl-c1"));
    from = match.index + match[0].length;
  }
  if (from < text.length) nodes.push({ type: "text", value: text.slice(from) });
  return nodes;
}

function textOf(node: Node): string {
  if (node.type === "text") return node.value;
  return node.type === "element" ? node.children.map(textOf).join("") : "";
}

function highlight(code: Element, isSession: boolean) {
  // 次の語がコマンド名になる位置か
  let expectsCommand = true;
  let previous = "";

  code.children = code.children.flatMap((node) => {
    if (node.type !== "text") {
      const text = textOf(node);
      if (SEPARATOR.test(text.trim())) expectsCommand = true;
      else if (text.trim()) expectsCommand = false;
      previous = text;
      return [node];
    }
    const nodes: Node[] = [];
    for (const [i, line] of node.value.split("\n").entries()) {
      if (i > 0) {
        // 行末の \ は、次の行へ続く印
        expectsCommand = !/\\\s*$/.test(previous);
        nodes.push({ type: "text", value: "\n" });
      }
      previous = line;
      if (isSession && !/^\s*\$\s/.test(line)) {
        nodes.push({ type: "text", value: line });
        continue;
      }
      const command = expectsCommand ? line.match(COMMAND) : null;
      if (command) {
        if (command[1]) nodes.push({ type: "text", value: command[1] });
        nodes.push(mark(command[2], "pl-en"));
      }
      nodes.push(...splitOptions(line.slice(command?.[0].length ?? 0)));
      if (line.trim()) expectsCommand = false;
    }
    return nodes;
  });
}

/** starry-night が印を付けない、シェルのコマンド名とオプションに印を足す */
export function rehypeShellCommands() {
  const visit = (node: Root | Element) => {
    for (const child of node.children) {
      if (child.type !== "element") continue;
      const classes = classesOf(child).map(String);
      if (child.tagName === "code" && classes.some((c) => SHELL.test(c))) {
        highlight(
          child,
          classes.some((c) => SESSION.test(c)),
        );
      } else visit(child);
    }
  };
  return (tree: Root) => visit(tree);
}
