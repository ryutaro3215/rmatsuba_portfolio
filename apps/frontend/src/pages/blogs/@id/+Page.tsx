import "katex/dist/katex.min.css";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useConfig } from "vike-react/useConfig";
import { useData } from "vike-react/useData";
import { PostList } from "../../../components/PostList";
import { AuthorCard, Avatar } from "../../../components/Profile";
import { XPostLink } from "../../../components/XPost";
import { toTagLabel } from "../../../lib/archive";
import { formatDate } from "../../../lib/date";
import type { BlogDetailData } from "./+data";

const BlogDetail = () => {
  const post = useData<BlogDetailData>();
  const config = useConfig();
  if (!post) return null;

  const { frontMatter: fm, description, content, related } = post;
  config({ description });

  const created = formatDate(fm.created_at);
  const updated = formatDate(fm.updated_at);

  return (
    <>
      <article className="article">
        <h1 className="article-title">{fm.title}</h1>
        <div className="byline">
          <Avatar size={40} />
          <div>
            <a href="/about" className="author-name">
              松葉隆太郎
            </a>
            <p className="meta">
              <time dateTime={fm.created_at}>{created}</time>
              {updated !== created && `（${updated} 更新）`}
            </p>
          </div>
        </div>
        <div className="prose">
          {toJsxRuntime(content, { Fragment, jsx, jsxs })}
        </div>
        <p className="chips mt-14">
          {fm.tags.map((tag) => (
            <a key={tag} href={`/blogs?${new URLSearchParams({ tag })}`}>
              {toTagLabel(tag)}
            </a>
          ))}
        </p>
        <XPostLink title={fm.title} path={`/blogs/${fm.slug}`} />
        <AuthorCard />
      </article>

      {related.length > 0 && (
        <section className="page-wide related">
          <h2 className="section-title">ほかの記事</h2>
          <PostList posts={related} showCategory />
        </section>
      )}
    </>
  );
};

export default BlogDetail;
