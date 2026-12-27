import { formatDate } from "../lib/date";
import type { QuotedMemo } from "../lib/quote";
import { MemoText } from "./MemoText";
import { Avatar } from "./Profile";

export function MemoItem({ memo }: { memo: QuotedMemo }) {
  return (
    <article className="memo">
      <Avatar size={40} />
      <div>
        <p className="memo-head">
          <span className="author-name">松葉隆太郎</span>
          <a href={`/memos/${memo.id}`} className="meta">
            <time dateTime={memo.publishedAt}>
              {formatDate(memo.publishedAt)}
            </time>
          </a>
        </p>
        <MemoText body={memo.body} quotes={memo.quotes} />
      </div>
    </article>
  );
}
