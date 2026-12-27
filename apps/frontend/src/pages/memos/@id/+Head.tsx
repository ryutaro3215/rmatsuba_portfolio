/** つぶやきは1ページの中身が短く、検索の入口には向かないので、記事だけを検索に出す */
export default function Head() {
  return <meta name="robots" content="noindex, follow" />;
}
