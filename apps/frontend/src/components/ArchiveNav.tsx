import { type Entry, toArchiveIndex } from "../lib/archive";
import type { PostSummary } from "../lib/feed";

export type Filter = { tag?: string; month?: string };

function EntryList({
  entries,
  param,
  active,
}: {
  entries: Entry[];
  param: keyof Filter;
  active?: string;
}) {
  return (
    <ul className={param === "tag" ? "tag-list" : "month-list"}>
      {entries.map(({ value, label, count }) => (
        <li key={value}>
          <a
            href={`/blogs?${new URLSearchParams({ [param]: value })}`}
            aria-current={active === value ? "true" : undefined}
          >
            {label}
            <span className="entry-count">{count}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** 記事をタグ別・月別に探す欄 */
export function ArchiveNav({
  posts,
  active = {},
}: {
  posts: PostSummary[];
  active?: Filter;
}) {
  const { tags, months } = toArchiveIndex(posts);

  return (
    <>
      <nav className="side-section" aria-labelledby="side-tags">
        <h2 id="side-tags">タグ</h2>
        <EntryList entries={tags} param="tag" active={active.tag} />
      </nav>
      <nav className="side-section" aria-labelledby="side-months">
        <h2 id="side-months">アーカイブ</h2>
        <EntryList entries={months} param="month" active={active.month} />
      </nav>
    </>
  );
}
