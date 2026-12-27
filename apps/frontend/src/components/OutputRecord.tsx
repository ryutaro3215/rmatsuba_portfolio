import { useEffect, useState } from "react";
import type { FeedItem } from "../lib/feed";
import { toOutputSummary } from "../lib/weeks";
import { MonthBoard } from "./MonthBoard";

type Props = { feed: FeedItem[]; builtAt: number };

/**
 * 事前生成した HTML と揃えて表示したあと、見ている時点の時刻に直す。
 * サイトを作り直さなくても、書かない日数は増えていく。
 */
function useNow(builtAt: number): number {
  const [now, setNow] = useState(builtAt);
  useEffect(() => setNow(Date.now()), []);
  return now;
}

function toStatus(feed: FeedItem[], now: number): string | null {
  const summary = toOutputSummary(feed, now);
  if (!summary) return null;
  const { thisWeek, streak, daysSinceLast } = summary;
  return thisWeek > 0
    ? `今週は${thisWeek}つ書いた${streak > 1 ? `（${streak}週連続）` : ""}`
    : `最後に書いてから${daysSinceLast}日`;
}

/** 右欄が記事の後ろに回る狭い画面でだけ、紹介文の下に出す1行 */
export function OutputStatus({ feed, builtAt }: Props) {
  const status = toStatus(feed, useNow(builtAt));
  if (!status) return null;
  return (
    <a href="#record" className="output-status">
      {status}
    </a>
  );
}

/** 週に1つ書く約束を守れているかを、訪れた人全員に見せる */
export function OutputRecord({ feed, builtAt }: Props) {
  const now = useNow(builtAt);
  const status = toStatus(feed, now);
  if (!status) return null;

  return (
    // data-last-output は、締め切りの通知（scripts/check_weekly_output.mjs）が読む
    <section
      id="record"
      className="side-section"
      data-last-output={feed[0].publishedAt}
    >
      <h2>執筆の記録</h2>
      <p className="meta record-status">{status}</p>
      <MonthBoard items={feed} now={now} />
    </section>
  );
}
