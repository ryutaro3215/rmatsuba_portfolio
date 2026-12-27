import { useState } from "react";
import { useData } from "vike-react/useData";
import { ArchiveNav } from "../components/ArchiveNav";
import { MemoItem } from "../components/MemoItem";
import { OutputRecord, OutputStatus } from "../components/OutputRecord";
import { PostList } from "../components/PostList";
import { Avatar, SocialLinks } from "../components/Profile";
import { type Category, categories } from "../lib/category";
import type { PostSummary } from "../lib/feed";
import type { HomeData } from "./+data";

/** トップページでの見出し。考えごとは「その他」として出す */
const headings: Record<Category, string> = { ...categories, essay: "その他" };

const POSTS_PER_CATEGORY = 5;
/** つぶやきの最初の件数と、「もっと見る」で増える件数 */
const MEMO_PAGE_SIZE = 3;

const Home = () => {
  const { feed, builtAt } = useData<HomeData>();
  const [memoLimit, setMemoLimit] = useState(MEMO_PAGE_SIZE);

  const posts = feed.filter(
    (item): item is { kind: "post" } & PostSummary => item.kind === "post",
  );
  const memos = feed.filter((item) => item.kind === "memo");

  return (
    <div className="with-side">
      <div>
        <section className="intro">
          <h1>大学院生の学びと考えごと</h1>
          <p>研究とか本とか、AIのこととか</p>
          <OutputStatus feed={feed} builtAt={builtAt} />
        </section>

        {memos.length > 0 && (
          <section aria-labelledby="memos">
            <div className="home-heading">
              <h2 id="memos">つぶやき</h2>
            </div>
            <div className="feed">
              {memos.slice(0, memoLimit).map((memo) => (
                <MemoItem key={memo.id} memo={memo} />
              ))}
            </div>
            {memos.length > memoLimit && (
              <button
                type="button"
                className="button"
                onClick={() => setMemoLimit(memoLimit + MEMO_PAGE_SIZE)}
              >
                もっと見る
              </button>
            )}
          </section>
        )}

        {(Object.keys(categories) as Category[]).map((category) => {
          const inCategory = posts.filter((p) => p.category === category);
          return (
            <section key={category} aria-labelledby={category}>
              <div className="home-heading">
                <h2 id={category}>{headings[category]}</h2>
                {inCategory.length > POSTS_PER_CATEGORY && (
                  <a href={`/blogs?category=${category}`} className="link">
                    {inCategory.length}本すべて見る
                  </a>
                )}
              </div>
              {inCategory.length === 0 ? (
                <p className="meta">まだ記事はありません。</p>
              ) : (
                <PostList
                  posts={inCategory.slice(0, POSTS_PER_CATEGORY)}
                  showCategory={headings[category] !== categories[category]}
                />
              )}
            </section>
          );
        })}
      </div>

      <aside className="side">
        <OutputRecord feed={feed} builtAt={builtAt} />
        <section className="side-section side-author">
          <Avatar size={64} />
          <div>
            <a href="/about" className="author-name">
              松葉隆太郎
            </a>
            <p className="meta">
              早稲田大学大学院
              <br />
              商学研究科 修士1年
            </p>
            <SocialLinks />
          </div>
        </section>
        <ArchiveNav posts={posts} />
      </aside>
    </div>
  );
};

export default Home;
