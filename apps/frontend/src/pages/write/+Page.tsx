import "katex/dist/katex.min.css";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { type FormEvent, useEffect, useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useData } from "vike-react/useData";
import { MarkdownEditor } from "../../components/MarkdownEditor";
import { splitTags } from "../../lib/article";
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

const STORAGE_KEY = "write-drafts";
const emptyDrafts: Drafts = { memo: {}, book: {}, article: { genre: "study" } };

function loadDrafts(): Drafts {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { ...emptyDrafts, ...saved };
  } catch {
    return emptyDrafts;
  }
}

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
  const [preview, setPreview] = useState<Root | null>(null);

  // 書きかけは端末に残す。事前生成した HTML と揃えるため、表示後に読み込む
  useEffect(() => setDrafts(loadDrafts()), []);

  const values = drafts[kind];
  const sending = result.state === "sending";

  const save = (next: Values) => {
    const all = { ...drafts, [kind]: next };
    setDrafts(all);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
      // 保存できない設定のブラウザでも、書いて送ることはできる
    }
  };

  const change = (id: string, value: string) => {
    save({ ...values, [id]: value });
    setResult({ state: "idle" });
    setPreview(null);
    if (problems[id]) setProblems({ ...problems, [id]: "" });
  };

  const selectKind = (next: Kind) => {
    setKind(next);
    setProblems({});
    setResult({ state: "idle" });
    setPreview(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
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
      save(emptyDrafts[kind]);
      setPreview(null);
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
      <fieldset disabled={sending}>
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
          <button type="submit" className="button button-main">
            {sending ? "公開しています…" : "公開する"}
          </button>
        </div>
      </fieldset>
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
