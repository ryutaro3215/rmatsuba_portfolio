import { formatDate } from "../lib/date";
import type { Quote } from "../lib/quote";
import { XEmbed } from "./XEmbed";

export function QuoteCard({ quote }: { quote: Quote }) {
  if (quote.kind === "x") {
    const card = (
      <a href={quote.url} className="quote">
        <span className="quote-text">
          <span className="meta">
            <b>{quote.author}</b> @{quote.handle}
          </span>
          {quote.text && <span className="quote-post">{quote.text}</span>}
          <span className="meta">
            {[
              "X",
              quote.publishedAt && formatDate(quote.publishedAt),
              quote.hasMedia && "画像・動画あり",
            ]
              .filter(Boolean)
              .join(" ・ ")}
          </span>
        </span>
      </a>
    );
    return quote.hasMedia ? <XEmbed id={quote.id}>{card}</XEmbed> : card;
  }
  return (
    <a href={quote.url} className="quote">
      <span className="quote-text">
        <b className="quote-title">{quote.title}</b>
        {quote.description && (
          <span className="meta quote-description">{quote.description}</span>
        )}
        <span className="meta">{quote.site}</span>
      </span>
      {quote.image && (
        <img
          src={quote.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
    </a>
  );
}
