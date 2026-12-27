import vikeReact from "vike-react/config";

export default {
  extends: [vikeReact],
  title: "rmatsuba-blog | 松葉隆太郎のブログ",
  description:
    "松葉隆太郎のブログ。大学院で経営組織と多様性を研究しながら、学んだことと考えたことを毎週書いています。",
  lang: "ja",
  // Cloudflare Pages では about/index.html だと /about/ へ転送される。about.html として
  // 出力し、リンク・canonical・サイトマップの URL と実際の URL を揃える
  prerender: { noExtraDir: true, parallel: 5 },
};
