import "katex/dist/katex.min.css";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { type FormEvent, useEffect, useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useData } from "vike-react/useData";
import { DraftList } from "../../components/DraftList";
import { MarkdownEditor } from "../../components/MarkdownEditor";
import { XPostWhenLive } from "../../components/XPost";
import { splitTags } from "../../lib/article";
import { toBookTitle } from "../../lib/bookNote";
import {
  type DraftRef,
  type DraftSummary,
  deleteDraft,
  listDrafts,
  loadDraft,
  saveDraft,
} from "../../lib/drafts";
import type { Root } from "../../lib/renderMarkdown";
import { type SendResult, sendPost } from "../../lib/sendPost";
import {
  type Field,
  findProblems,
  genres,
  type Kind,
  kinds,
  type Values,
} from "../../lib/submission";
import type { WriteData } from "./+data";

type Drafts = Record<Kind, Values>;
type Result = { state: "idle" | "sending" } | SendResult;

/** 開いている下書きと、最後に保存したときの中身 */
type Opened = Partial<Record<Kind, DraftRef & { values: Values }>>;

const STORAGE_KEY = "write-drafts";
const OPENED_KEY = "write-opened";
const emptyDrafts: Drafts = { memo: {}, book: {}, article: { genre: "study" } };

function readStorage<T extends object>(key: string, fallback: T): T {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    return { ...fallback, ...stored };
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 保存できない設定のブラウザでも、書いて送ることはできる
  }
}

/** X に投稿するときの題名。つぶやきは投稿の対象にしない */
function toPostTitle(kind: Kind, values: Values): string {
  const title = values.title?.trim() ?? "";
  if (kind === "memo") return "";
  return kind === "book" ? toBookTitle(title, values.author.trim()) : title;
}

const isSame = (a: Values, b: Values) =>
  Object.keys({ ...a, ...b }).every((id) => (a[id] ?? "") === (b[id] ?? ""));

function FieldInput({
  field,
  value,
  problem,
  onChange,
}: {
  field: Field;
  value: string;
  problem?: string;
  onChange: (value: string) => void;
}) {
  const id = `field-${field.id}`;
  const props = {
    id,
    value,
    "aria-invalid": Boolean(problem),
    "aria-describedby": `${id}-note`,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  const { length } = value.trim();

  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      {field.hint && <p className="meta">{field.hint}</p>}
      {field.markdown ? (
        <MarkdownEditor {...props} data-long />
      ) : field.multiline ? (
        <textarea {...props} />
      ) : (
        <input type="text" autoComplete="off" {...props} />
      )}
      <p id={`${id}-note`} className="meta field-note">
        <span className="field-problem">{problem}</span>
        {field.multiline && (
          <span>
            {field.min > 1 ? `${length} / ${field.min}字` : `${length}字`}
          </span>
        )}
      </p>
    </div>
  );
}

function ArticleTags({
  values,
  onChange,
}: {
  values: Values;
  onChange: (id: string, value: string) => void;
}) {
  const { tags } = useData<WriteData>();
  const text = values.tags ?? "";
  const selected = splitTags(text);
  const toggle = (value: string) =>
    onChange(
      "tags",
      (selected.includes(value)
        ? selected.filter((tag) => tag !== value)
        : [...selected, value]
      ).join(", "),
    );

  return (
    <>
      <fieldset className="field">
        <legend>ジャンル</legend>
        <div className="chips">
          {genres.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={(values.genre ?? "study") === value}
              onClick={() => onChange("genre", value)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="field-tags">タグ</label>
        <p className="meta">なくてもかまいません。「,」で区切ります。</p>
        <input
          id="field-tags"
          type="text"
          autoComplete="off"
          value={text}
          onChange={(e) => onChange("tags", e.target.value)}
        />
        <div className="chips chips-small">
          {tags.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={selected.includes(label)}
              onClick={() => toggle(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

const Write = () => {
  const [kind, setKind] = useState<Kind>("memo");
  const [drafts, setDrafts] = useState(emptyDrafts);
  const [problems, setProblems] = useState<Values>({});
  const [result, setResult] = useState<Result>({ state: "idle" });
  const [publishedTitle, setPublishedTitle] = useState("");
  const [preview, setPreview] = useState<Root | null>(null);

  const [opened, setOpened] = useState<Opened>({});
  const [list, setList] = useState<DraftSummary[]>([]);
  const [listProblem, setListProblem] = useState("");
  const [draftWork, setDraftWork] = useState<"saving" | "loading" | null>(null);
  const [draftNote, setDraftNote] = useState({ text: "", isError: false });

  const refreshList = async () => {
    const res = await listDrafts();
    if (res.ok) setList(res.data.drafts);
    setListProblem(res.ok ? "" : res.message);
  };

  // 書きかけは端末にも残す。事前生成した HTML と揃えるため、表示後に読み込む
  // biome-ignore lint/correctness/useExhaustiveDependencies: 開いたときに1回だけ読み込む
  useEffect(() => {
    setDrafts(readStorage(STORAGE_KEY, emptyDrafts));
    setOpened(readStorage<Opened>(OPENED_KEY, {}));
    refreshList();
  }, []);

  const values = drafts[kind];
  const sending = result.state === "sending";
  const hasUnsaved = (target: Kind) =>
    !isSame(drafts[target], opened[target]?.values ?? emptyDrafts[target]);

  const keep = (target: Kind, next: Values) => {
    const all = { ...drafts, [target]: next };
    setDrafts(all);
    writeStorage(STORAGE_KEY, all);
  };

  const keepOpened = (target: Kind, next: Opened[Kind]) => {
    const all = { ...opened, [target]: next };
    setOpened(all);
    writeStorage(OPENED_KEY, all);
  };

  const showDraftError = (text: string) =>
    setDraftNote({ text, isError: true });

  const change = (id: string, value: string) => {
    keep(kind, { ...values, [id]: value });
    setResult({ state: "idle" });
    setDraftNote({ text: "", isError: false });
    setPreview(null);
    if (problems[id]) setProblems({ ...problems, [id]: "" });
  };

  const selectKind = (next: Kind) => {
    setKind(next);
    setProblems({});
    setResult({ state: "idle" });
    setDraftNote({ text: "", isError: false });
    setPreview(null);
  };

  // 保存を待つあいだも書き進められるよう、送った時点の中身を「保存済み」とする
  const storeDraft = async () => {
    setDraftWork("saving");
    const res = await saveDraft(kind, values, opened[kind]);
    if (res.ok) {
      keepOpened(kind, { ...res.data, values });
      setDraftNote({ text: "下書きを保存しました。", isError: false });
    } else {
      showDraftError(res.message);
      // 元の下書きとのつながりを切り、次は新しい下書きとして保存する
      if (res.status === 409) keepOpened(kind, undefined);
    }
    await refreshList();
    setDraftWork(null);
  };

  const canDiscard = (target: Kind) =>
    !hasUnsaved(target) ||
    window.confirm(
      `「${kinds[target].label}」に、下書きに保存していない書きかけがあります。消してよいですか？`,
    );

  const openDraft = async ({ id, kind: target }: DraftSummary) => {
    if (!canDiscard(target)) return;
    setDraftWork("loading");
    const res = await loadDraft(id);
    if (res.ok) {
      const { values: loaded, savedAt } = res.data;
      keep(target, loaded);
      keepOpened(target, { id, savedAt, values: loaded });
      selectKind(target);
    } else {
      showDraftError(res.message);
      await refreshList();
    }
    setDraftWork(null);
  };

  const startNew = () => {
    if (!canDiscard(kind)) return;
    keep(kind, emptyDrafts[kind]);
    keepOpened(kind, undefined);
    selectKind(kind);
  };

  const removeDraft = async (draft: DraftSummary) => {
    const name = draft.title || "題名なし";
    if (!window.confirm(`下書き「${name}」を消しますか？元に戻せません。`))
      return;
    setDraftWork("loading");
    const res = await deleteDraft(draft);
    if (!res.ok) showDraftError(res.message);
    else if (opened[draft.kind]?.id === draft.id)
      keepOpened(draft.kind, undefined);
    await refreshList();
    setDraftWork(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || draftWork) return;
    const found = findProblems(kind, values);
    setProblems(found);
    const [first] = Object.keys(found);
    if (first) {
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    setResult({ state: "sending" });
    const sent = await sendPost(kind, values);
    if (sent.state === "done") {
      setPublishedTitle(toPostTitle(kind, values));
      keep(kind, emptyDrafts[kind]);
      setPreview(null);
      const draft = opened[kind];
      if (draft) {
        keepOpened(kind, undefined);
        const res = await deleteDraft(draft);
        if (!res.ok)
          showDraftError(`公開した下書きが残っています。${res.message}`);
        await refreshList();
      }
    }
    setResult(sent);
  };

  const showPreview = async () => {
    // 変換ライブラリは大きいので、押されたときだけ読み込む
    const { renderMarkdown } = await import("../../lib/renderMarkdown");
    setPreview(await renderMarkdown(values.body ?? "", values.title ?? ""));
  };

  return (
    <form className="article write" onSubmit={submit} noValidate>
      <h1 className="page-title">投稿する</h1>
      <fieldset disabled={sending || draftWork === "loading"}>
        <DraftList
          drafts={list}
          problem={listProblem}
          opened={opened[kind]}
          disabled={draftWork !== null}
          onOpen={openDraft}
          onRemove={removeDraft}
          onNew={startNew}
        />
        <div className="chips">
          {(Object.keys(kinds) as Kind[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === kind}
              onClick={() => selectKind(key)}
            >
              {kinds[key].label}
            </button>
          ))}
        </div>
        {kinds[kind].fields.map((field) => (
          <FieldInput
            key={`${kind}-${field.id}`}
            field={field}
            value={values[field.id] ?? ""}
            problem={problems[field.id]}
            onChange={(value) => change(field.id, value)}
          />
        ))}
        {kind === "article" && (
          <ArticleTags values={values} onChange={change} />
        )}
        <div className="write-actions">
          {kind === "article" && (
            <button
              type="button"
              className="button"
              disabled={!values.body?.trim()}
              onClick={showPreview}
            >
              仕上がりを見る
            </button>
          )}
          <button
            type="button"
            className="button"
            disabled={draftWork !== null || !hasUnsaved(kind)}
            onClick={storeDraft}
          >
            {draftWork === "saving"
              ? "保存しています…"
              : opened[kind] && !hasUnsaved(kind)
                ? "保存済み"
                : "下書きを保存"}
          </button>
          <button
            type="submit"
            className="button button-main"
            disabled={draftWork !== null}
          >
            {sending ? "公開しています…" : "公開する"}
          </button>
        </div>
      </fieldset>
      <output
        className="write-result"
        data-state={draftNote.isError ? "error" : "idle"}
      >
        {draftNote.text}
      </output>
      <output className="write-result" data-state={result.state}>
        {result.state === "done" && (
          <>
            公開しました。サイトに出るまで数分かかります。{" "}
            <a href={result.href} className="link">
              できあがるページ
            </a>
          </>
        )}
        {result.state === "error" && result.message}
      </output>
      {result.state === "done" && publishedTitle && (
        <XPostWhenLive title={publishedTitle} path={result.href} />
      )}
      {preview && (
        <section aria-label="仕上がり" className="write-preview">
          <h2 className="article-title">{values.title}</h2>
          <div className="prose">
            {toJsxRuntime(preview, { Fragment, jsx, jsxs })}
          </div>
        </section>
      )}
      <p className="write-files">
        <a href="/write/files" className="link">
          記事をまとめて取り込む・書き出す
        </a>
      </p>
    </form>
  );
};

export default Write;
