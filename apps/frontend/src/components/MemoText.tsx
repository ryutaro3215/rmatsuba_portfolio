import { Fragment } from "react";

const URL_PATTERN = /(https?:\/\/[\w/:%#$&?()~.=+-]+)/;

/** つぶやき本文。改行を保ち、URL だけリンクにする */
export function MemoText({ body }: { body: string }) {
  return (
    <p className="memo-body">
      {body.split(URL_PATTERN).map((part, i) =>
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
  );
}
