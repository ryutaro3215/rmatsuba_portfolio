import { useEffect, useState } from "react";
import { useData } from "vike-react/useData";
import { usePageContext } from "vike-react/usePageContext";
import { ArchiveNav, type Filter } from "../../components/ArchiveNav";
import { PostList } from "../../components/PostList";
import { toMonth, toMonthLabel, toTagLabel } from "../../lib/archive";
import { type Category, categories } from "../../lib/category";
import type { PostSummary } from "../../lib/feed";

const Blog = () => {
  const { posts } = useData<{ posts: PostSummary[] }>();
  const { search } = usePageContext().urlParsed;
  const [filter, setFilter] = useState<Filter & { category?: string }>({});

  // 事前生成した HTML と食い違わないよう、URL の絞り込みは表示後に反映する
  useEffect(
    () =>
      setFilter({
        tag: search.tag,
        month: search.month,
        category: search.category,
      }),
    [search.tag, search.month, search.category],
  );

  const { tag, month, category } = filter;
  const shown = posts.filter(
    (post) =>
      (!category || post.category === category) &&
      (!tag || post.tags.includes(tag)) &&
      (!month || toMonth(post.publishedAt) === month),
  );
  const labels = [
    category && categories[category as Category],
    tag && toTagLabel(tag),
    month && toMonthLabel(month),
  ].filter(Boolean);

  return (
    <div className="with-side">
      <div>
        <h1 className="page-title">
          {labels.length > 0 ? `${labels.join("・")}の記事` : "ブログ一覧"}
        </h1>
        <p className="meta list-status">
          {shown.length}本
          {labels.length > 0 && (
            <a href="/blogs" className="link">
              すべての記事を見る
            </a>
          )}
        </p>
        <PostList posts={shown} heading="h2" showCategory />
      </div>
      <aside className="side">
        <ArchiveNav posts={posts} active={filter} />
      </aside>
    </div>
  );
};

export default Blog;
