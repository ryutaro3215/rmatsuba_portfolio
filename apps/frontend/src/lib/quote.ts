import type { Memo } from "@mysite/shared";
import { cachedInBuild, getAllMemos } from "./microcms";
import { URL_PATTERN } from "./url";

/** 引用元の情報。サイトを作り直すときに取り、ページには文字と画像だけを載せる */
export type Quote =
  | {
      kind: "x";
      id: string;
      url: string;
      author: string;
      handle: string;
      text: string;
      publishedAt?: string;
      hasMedia: boolean;
    }
  | {
      kind: "page";
      url: string;
      title: string;
      description: string;
      site: string;
      image?: string;
    };

/** quotes の鍵は、本文に書かれた URL そのまま */
export type QuotedMemo = Memo & { quotes: Record<string, Quote> };

const X_POST =
  /^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/(?:i\/web|\w+)\/status\/(\d+)/;

const MAX_QUOTES = 3;
const PARALLEL = 6;
const TIMEOUT_MS = 6000;

const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,
    (all, dec, hex, name) =>
      name
        ? (entities[name.toLowerCase()] ?? all)
        : String.fromCodePoint(dec ? Number(dec) : Number.parseInt(hex, 16)),
  );
}

const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;

async function get(url: string): Promise<Response> {
  const res = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; link-preview)",
      "accept-language": "ja",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`status: ${res.status}`);
  return res;
}

/** X の投稿 ID には投稿時刻が入っている（2010年11月より前の短い ID を除く） */
function toPostedAt(id: string): string | undefined {
  if (id.length < 15) return undefined;
  return new Date(Number(BigInt(id) >> 22n) + 1288834974657).toISOString();
}

export function parseXPost(
  id: string,
  { url, author_name, html }: Record<"url" | "author_name" | "html", string>,
): Quote {
  const paragraph = html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
  const text = decodeEntities(
    paragraph.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, ""),
  );
  const media = /\s*pic\.(?:twitter|x)\.com\/\w+\s*$/;
  return {
    kind: "x",
    id,
    url,
    author: author_name,
    handle: url.match(/\.com\/(\w+)\/status/)?.[1] ?? "",
    text: text.replace(media, "").trim(),
    publishedAt: toPostedAt(id),
    hasMedia: media.test(text),
  };
}

export function parsePage(url: string, html: string): Quote | null {
  const metas = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const attrs = new Map<string, string>();
    for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs.set(m[1].toLowerCase(), decodeEntities(m[2] ?? m[3]).trim());
    }
    const key = attrs.get("property") ?? attrs.get("name");
    const content = attrs.get("content");
    if (key && content && !metas.has(key)) metas.set(key, content);
  }
  const title = metas.get("og:title");
  if (!title) return null;

  const image = metas.get("og:image");
  const description = metas.get("og:description") ?? metas.get("description");
  return {
    kind: "page",
    url,
    title: shorten(title, 100),
    description: shorten((description ?? "").replace(/\s+/g, " "), 100),
    site: metas.get("og:site_name") ?? new URL(url).hostname,
    image: image?.startsWith("https://") ? image : undefined,
  };
}

async function decodeBody(res: Response): Promise<string> {
  const bytes = await res.arrayBuffer();
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 2048));
  const charset =
    /charset=["']?([\w-]+)/i.exec(res.headers.get("content-type") ?? "")?.[1] ??
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  return new TextDecoder(charset ?? "utf-8").decode(bytes);
}

async function loadQuote(url: string): Promise<Quote | null> {
  const id = url.match(X_POST)?.[1];
  if (id) {
    const query = new URLSearchParams({
      url: `https://x.com/i/status/${id}`,
      omit_script: "1",
      dnt: "1",
    });
    const res = await get(`https://publish.x.com/oembed?${query}`);
    return parseXPost(
      id,
      (await res.json()) as Parameters<typeof parseXPost>[1],
    );
  }
  const res = await get(url);
  if (!res.headers.get("content-type")?.includes("html")) return null;
  return parsePage(url, await decodeBody(res));
}

/** 引用元が消えていたり返事がなかったりしても、ビルドは止めずリンクのまま出す */
async function loadQuoteSafely(url: string): Promise<Quote | null> {
  try {
    return await loadQuote(url);
  } catch (e) {
    console.warn(
      `引用元を取れません: ${url}`,
      e instanceof Error ? e.message : e,
    );
    return null;
  }
}

const findUrls = (body: string) =>
  [...new Set(body.split(URL_PATTERN).filter((_, i) => i % 2 === 1))].slice(
    0,
    MAX_QUOTES,
  );

/** つぶやきに、本文の URL が指す投稿や記事の情報を付ける */
export const getQuotedMemos = cachedInBuild(async (): Promise<QuotedMemo[]> => {
  const memos = await getAllMemos();
  const urls = [...new Set(memos.flatMap((memo) => findUrls(memo.body)))];
  const quotes = new Map<string, Quote | null>();
  for (let i = 0; i < urls.length; i += PARALLEL) {
    await Promise.all(
      urls.slice(i, i + PARALLEL).map(async (url) => {
        quotes.set(url, await loadQuoteSafely(url));
      }),
    );
  }
  return memos.map((memo) => ({
    ...memo,
    quotes: Object.fromEntries(
      findUrls(memo.body).flatMap((url) => {
        const quote = quotes.get(url);
        return quote ? [[url, quote]] : [];
      }),
    ),
  }));
});
