import { Fragment } from "react";
import type { Quote } from "../lib/quote";
import { URL_PATTERN } from "../lib/url";
import { QuoteCard } from "./QuoteCard";

/**
 * つぶやき本文。改行を保ち、URL はリンクにする。引用カードを出せる URL は、
 * 1行に URL だけなら文字を省き、文の途中ならリンクも残す
 */
export function MemoText({
  body,
  quotes,
}: {
  body: string;
  quotes: Record<string, Quote>;
}) {
  const text = body
    .split("\n")
    .filter((line) => !quotes[line.trim()])
    .join("\n")
    .trim();

  return (
    <>
      {text && (
        <p className="memo-body">
          {text.split(URL_PATTERN).map((part, i) =>
            // split の捕捉グループは必ず奇数番目に入る
            i % 2 === 1 ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: 並びは本文ごとに固定
              <a key={i} href={part} className="link">
                {part}
              </a>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: 並びは本文ごとに固定
              <Fragment key={i}>{part}</Fragment>
            ),
          )}
        </p>
      )}
      {Object.entries(quotes).map(([url, quote]) => (
        <QuoteCard key={url} quote={quote} />
      ))}
    </>
  );
}
