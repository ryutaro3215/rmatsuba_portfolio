import { useState } from "react";
import { toMonth, toMonthLabel } from "../lib/archive";
import { formatDate } from "../lib/date";
import type { FeedItem } from "../lib/feed";
import { shiftMonth, toMonthDays } from "../lib/weeks";

/** 色の濃さ。0 は書かなかった日、4 が最も濃い */
const toLevel = (count: number) => Math.min(count, 4);

/** 記事のある日はその月のアーカイブ、つぶやきだけの日は最初のつぶやきへ */
function toHref(items: FeedItem[]): string {
  const post = items.find((item) => item.kind === "post");
  if (post) return `/blogs?month=${toMonth(post.publishedAt)}`;
  const memo = items.find((item) => item.kind === "memo");
  return `/memos/${memo?.id}`;
}

/** 1マスが1日、1行が1週間（月曜はじまり）の1か月分の記録 */
export function MonthBoard({ items, now }: { items: FeedItem[]; now: number }) {
  const current = toMonth(new Date(now).toISOString());
  const oldest = toMonth(items[items.length - 1].publishedAt);
  const [selected, setSelected] = useState<string | null>(null);
  const month = selected ?? current;
  const { blanks, days } = toMonthDays(items, month);

  return (
    <div className="month-board">
      <div className="month-nav">
        <button
          type="button"
          aria-label="前の月"
          disabled={month <= oldest}
          onClick={() => setSelected(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <span aria-live="polite">{toMonthLabel(month)}</span>
        <button
          type="button"
          aria-label="次の月"
          disabled={month >= current}
          onClick={() => setSelected(shiftMonth(month, 1))}
        >
          ›
        </button>
      </div>
      {/* 同じ記事へは一覧から行けるので、キーボードと読み上げからは外す */}
      <div className="month-grid" aria-hidden="true">
        {["月", "火", "水", "木", "金", "土", "日"].map((name, i) => (
          <span
            key={name}
            className="month-weekday"
            style={i === 0 ? { gridColumnStart: 1 } : undefined}
          >
            {name}
          </span>
        ))}
        {days.map((day, i) => {
          const style = i === 0 ? { gridColumnStart: blanks + 1 } : undefined;
          return day.items.length === 0 ? (
            <span
              key={day.date}
              className="month-day"
              data-level={0}
              style={style}
            />
          ) : (
            // biome-ignore lint/a11y/useAnchorContent: 一覧に同じ記事へのリンクがある
            <a
              key={day.date}
              href={toHref(day.items)}
              tabIndex={-1}
              className="month-day"
              data-level={toLevel(day.items.length)}
              style={style}
              title={`${formatDate(day.items[0].publishedAt)}に${day.items.length}つ書いた`}
            />
          );
        })}
      </div>
    </div>
  );
}
