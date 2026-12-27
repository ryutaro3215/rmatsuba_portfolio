// ビルドで出力した HTML から sitemap.xml を作る（pnpm build の最後に動く）
// microCMS の記事も漏れなく載り、noindex のページは載らない

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/client/", import.meta.url));
const escapeXml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const urls = readdirSync(dist, { recursive: true })
  .filter((file) => file.endsWith(".html"))
  .flatMap((file) => {
    const html = readFileSync(dist + file, "utf8");
    const loc = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!loc || /<meta name="robots" content="noindex/.test(html)) return [];
    const lastmod = html.match(
      /<meta property="article:modified_time" content="([^"]+)"/,
    )?.[1];
    return [{ loc, lastmod }];
  })
  .sort((a, b) => a.loc.localeCompare(b.loc));

// 誤って全体を noindex にしたまま公開しないための確認
const required = ["/", "/blogs", "/about"].map(
  (p) => `https://rmatsuba.com${p}`,
);
const missing = required.filter((loc) => !urls.some((url) => url.loc === loc));
if (missing.length > 0) {
  throw new Error(
    `検索に出すはずのページが抜けています: ${missing.join(", ")}`,
  );
}

const entries = urls.map(
  ({ loc, lastmod }) =>
    `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`,
);
writeFileSync(
  `${dist}sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`,
);
console.log(`✓ sitemap.xml に ${urls.length} ページを載せました`);
