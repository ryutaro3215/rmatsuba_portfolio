import { formatDateTime } from "../lib/date";
import type { DraftRef, DraftSummary } from "../lib/drafts";
import { kinds } from "../lib/submission";

type Props = {
  drafts: DraftSummary[];
  /** 一覧を読めなかった理由 */
  problem: string;
  opened?: DraftRef;
  disabled: boolean;
  onOpen: (draft: DraftSummary) => void;
  onRemove: (draft: DraftSummary) => void;
  onNew: () => void;
};

/** 保存した下書きの一覧。どの端末で保存したものも並ぶ */
export function DraftList({
  drafts,
  problem,
  opened,
  disabled,
  onOpen,
  onRemove,
  onNew,
}: Props) {
  if (problem) {
    return (
      <p className="meta">{`下書きの一覧を読み込めませんでした。${problem}`}</p>
    );
  }
  if (drafts.length === 0 && !opened) return null;

  return (
    <div className="drafts">
      <details>
        <summary>{`下書き（${drafts.length}）`}</summary>
        <ul>
          {drafts.map((draft) => {
            const name = draft.title || "題名なし";
            // 開いたあとにほかの端末で保存されていれば、開き直せるようにする
            const isOpen =
              draft.id === opened?.id && draft.savedAt === opened.savedAt;
            return (
              <li key={draft.id}>
                <button
                  type="button"
                  className="draft-open"
                  disabled={disabled || isOpen}
                  onClick={() => onOpen(draft)}
                >
                  <span className="draft-title">{name}</span>
                  <span className="meta">
                    {`${kinds[draft.kind].label} ・ ${formatDateTime(draft.savedAt)}`}
                    {isOpen && " ・ 開いています"}
                  </span>
                </button>
                <button
                  type="button"
                  className="link"
                  aria-label={`${name}を消す`}
                  disabled={disabled}
                  onClick={() => onRemove(draft)}
                >
                  消す
                </button>
              </li>
            );
          })}
        </ul>
      </details>
      {opened && (
        <button
          type="button"
          className="link"
          disabled={disabled}
          onClick={onNew}
        >
          新しく書く
        </button>
      )}
    </div>
  );
}
