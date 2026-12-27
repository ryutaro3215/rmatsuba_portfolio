import { common } from "@wooorm/starry-night";
import sourceDockerfile from "@wooorm/starry-night/source.dockerfile";
import sourceToml from "@wooorm/starry-night/source.toml";
import sourceTsx from "@wooorm/starry-night/source.tsx";
import type { toJsxRuntime } from "hast-util-to-jsx-runtime";
import rehypeKatex from "rehype-katex";
import rehypeStarryNight from "rehype-starry-night";
import remarkCodeTitles from "remark-flexible-code-titles";
import remarkGfm from "remark-gfm";
import { remarkAlert } from "remark-github-blockquote-alert";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { rehypeShellCommands } from "./highlightShell";
import { normalizeMath } from "./mathSyntax";

type Nodes = Parameters<typeof toJsxRuntime>[0];
export type Root = Extract<Nodes, { type: "root" }>;
type RootContent = Root["children"][number];

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkAlert)
  .use(remarkCodeTitles, {
    titleTagName: "span",
    containerClassName: "remark-code-container",
    titleClassName: "remark-code-title",
  })
  .use(remarkRehype)
  .use(rehypeKatex)
  .use(rehypeStarryNight, {
    // 標準の言語に、記事で使いそうなものを足す
    grammars: [...common, sourceDockerfile, sourceToml, sourceTsx],
  })
  .use(rehypeShellCommands);

function textOf(node: RootContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

/**
 * 本文を HTML の構文木に変換する。+data.ts から呼び、事前生成した HTML に
 * 本文が含まれるようにする（変換ライブラリもブラウザに送られない）。
 */
export async function renderMarkdown(
  body: string,
  title: string,
): Promise<Root> {
  const tree = (await processor.run(
    processor.parse(normalizeMath(body)),
  )) as Root;

  // 本文の先頭がタイトルと同じ見出しなら、ページの見出しと重複するので除く
  const first = tree.children.findIndex((node) => node.type === "element");
  const node = tree.children[first];
  if (
    node?.type === "element" &&
    /^h[12]$/.test(node.tagName) &&
    textOf(node).trim().startsWith(title.trim())
  ) {
    tree.children.splice(first, 1);
  }

  // 位置情報は表示に使わないので落としてデータを軽くする
  return JSON.parse(
    JSON.stringify(tree, (key, value) =>
      key === "position" ? undefined : value,
    ),
  );
}
