import type { ParsedPost } from "@mysite/shared";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { isSlug, type Values } from "./submission";

/** 記事を contents/posts/ と同じ形の .md にする */
export function toMdFile({ frontMatter, body }: ParsedPost): string {
  const { title, emoji, date, created_at, updated_at, draft, slug, tags } =
    frontMatter;
  const yaml = stringifyYaml(
    { title, emoji, date, created_at, updated_at, draft, slug, tags },
    {
      defaultStringType: "QUOTE_DOUBLE",
      defaultKeyType: "PLAIN",
      lineWidth: 0,
    },
  );
  return `---\n${yaml}---\n\n${body.trim()}\n`;
}

export function toZip(posts: ParsedPost[]): Uint8Array<ArrayBuffer> {
  const files = posts.map((post) => [
    `${post.frontMatter.slug}.md`,
    strToU8(toMdFile(post)),
  ]);
  return new Uint8Array(zipSync(Object.fromEntries(files)));
}

export type MdSource = { name: string; text: string };

const isMd = (path: string) =>
  /\.(md|markdown)$/i.test(path) && !/(^|\/)(__MACOSX\/|\.)/.test(path);

/** 選ばれた .md と .zip から、マークダウンのファイルだけを取り出す */
export async function readSources(files: File[]): Promise<MdSource[]> {
  const sources: MdSource[] = [];
  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: ({ name }) => isMd(name),
      });
      for (const [path, bytes] of Object.entries(entries)) {
        sources.push({
          name: path.split("/").at(-1) ?? path,
          text: strFromU8(bytes),
        });
      }
    } else if (isMd(file.name)) {
      sources.push({ name: file.name, text: await file.text() });
    }
  }
  return sources;
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

const toText = (value: unknown) =>
  value === null || value === undefined ? "" : String(value).trim();

/** .md を投稿画面と同じ形の入力にする。ほかのアプリで書いた、設定のない .md も受け付ける */
export function parseMdFile({ name, text }: MdSource): Values {
  const source = text.replace(/^\uFEFF/, "");
  const match = source.match(FRONT_MATTER);
  const parsed: unknown = match ? parseYaml(match[1]) : null;
  const meta = (
    typeof parsed === "object" && parsed !== null ? parsed : {}
  ) as Record<string, unknown>;
  const body = source.slice(match?.[0].length ?? 0).trim();
  const baseName = name.replace(/\.[^.]+$/, "");
  const tags = Array.isArray(meta.tags)
    ? meta.tags.map(toText).join(",")
    : toText(meta.tags);

  return {
    title:
      toText(meta.title) || body.match(/^#\s+(.+)$/m)?.[1].trim() || baseName,
    body,
    tags: tags.replace(/(^|[,，、]\s*)#/g, "$1"),
    genre: "study",
    slug: toText(meta.slug) || (isSlug(baseName) ? baseName : ""),
    date: toText(meta.created_at) || toText(meta.date),
    draft: meta.draft === true ? "true" : "",
  };
}

/** 端末の中の画像は一緒に取り込めないので、使っている記事を見分ける */
export const hasLocalImage = (body: string) =>
  /!\[\[|!\[[^\]]*\]\((?!https?:)/.test(body);
