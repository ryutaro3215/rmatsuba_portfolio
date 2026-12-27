import { categories } from "../lib/category";
import { formatDate } from "../lib/date";
import type { PostSummary } from "../lib/feed";

export function PostList({
  posts,
  heading: Heading = "h3",
  showCategory = false,
}: {
  posts: PostSummary[];
  /** 記事名の見出しの階層。すぐ上の見出しの1つ下にする */
  heading?: "h2" | "h3";
  /** 日付の前にジャンル名を出す */
  showCategory?: boolean;
}) {
  return (
    <div className="feed">
      {posts.map((post) => (
        <article key={post.slug} className="post-row">
          <Heading className="post-title">
            <a href={`/blogs/${post.slug}`}>{post.title}</a>
          </Heading>
          <p className="meta post-meta">
            {showCategory && <span>{categories[post.category]}</span>}
            <time dateTime={post.publishedAt}>
              {formatDate(post.publishedAt)}
            </time>
          </p>
          {post.excerpt && <p className="post-excerpt">{post.excerpt}</p>}
        </article>
      ))}
    </div>
  );
}
