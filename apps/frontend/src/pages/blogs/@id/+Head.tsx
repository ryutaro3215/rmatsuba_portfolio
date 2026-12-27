import { useData } from "vike-react/useData";
import { toTagLabel } from "../../../lib/archive";
import { author, JsonLd, SITE_URL } from "../../../lib/seo";
import type { BlogDetailData } from "./+data";

export default function Head() {
  const post = useData<BlogDetailData>();
  if (!post) return null;

  const { frontMatter: fm, description } = post;
  const url = `${SITE_URL}/blogs/${fm.slug}`;
  const tags = fm.tags.map(toTagLabel);

  return (
    <>
      <meta property="article:published_time" content={fm.created_at} />
      <meta property="article:modified_time" content={fm.updated_at} />
      {tags.map((tag) => (
        <meta key={tag} property="article:tag" content={tag} />
      ))}
      <JsonLd
        data={{
          "@type": "BlogPosting",
          headline: fm.title,
          description,
          url,
          mainEntityOfPage: url,
          inLanguage: "ja",
          datePublished: fm.created_at,
          dateModified: fm.updated_at,
          keywords: tags,
          author,
          publisher: author,
        }}
      />
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "ブログ一覧",
              item: `${SITE_URL}/blogs`,
            },
            { "@type": "ListItem", position: 2, name: fm.title },
          ],
        }}
      />
    </>
  );
}
