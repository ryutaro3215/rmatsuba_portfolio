export const SITE_URL = "https://rmatsuba.com";
export const SITE_NAME = "rmatsuba-blog";

/** 検索エンジンに伝える書き手の情報。どのページでも同じ @id で同一人物だと示す */
export const author = {
  "@type": "Person",
  "@id": `${SITE_URL}/about#person`,
  name: "松葉隆太郎",
  alternateName: ["Ryutaro Matsuba", "rmatsuba"],
  url: `${SITE_URL}/about`,
  sameAs: ["https://github.com/ryutaro3215"],
};

/** 構造化データ。本文由来の「<」で script が途中で閉じないように置き換える */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD は文字列で埋め込む必要がある
      dangerouslySetInnerHTML={{ __html: json.replaceAll("<", "\\u003c") }}
    />
  );
}
