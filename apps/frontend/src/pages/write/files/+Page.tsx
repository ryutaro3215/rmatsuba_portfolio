import { type ChangeEvent, useState } from "react";
import { useData } from "vike-react/useData";
import { formatDate } from "../../../lib/date";
import {
  hasLocalImage,
  parseMdFile,
  readSources,
  toZip,
} from "../../../lib/mdFile";
import { type SendResult, sendPost } from "../../../lib/sendPost";
import { findProblems, type Values } from "../../../lib/submission";
import type { FilesData } from "./+data";

type Row = {
  key: string;
  name: string;
  values: Values;
  /** 取り込めない理由 */
  blocked?: string;
  /** 取り込めるが、知っておいてほしいこと */
  notes: string[];
  selected: boolean;
  result?: SendResult;
};

/** microCMS への書き込みは1秒に5回まで */
const INTERVAL_MS = 300;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Export({ posts }: FilesData) {
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([toZip(posts)], { type: "application/zip" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `rmatsuba-blog-${new Date().toLocaleDateString("sv-SE")}.zip`;
    link.click();
    // すぐ消すと、保存が始まる前に無効になるブラウザがある
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <section>
      <h2 className="section-title">書き出す</h2>
      <p>
        {`公開中の記事${posts.length}本を、1本ずつの .md にして ZIP にまとめます。本の記事も含みます。つぶやきと、サイトにまだ出ていない記事は含みません。`}
      </p>
      <button
        type="button"
        className="button"
        disabled={posts.length === 0}
        onClick={download}
      >
        すべて書き出す
      </button>
    </section>
  );
}

function toRows(
  sources: { name: string; text: string }[],
  posts: FilesData["posts"],
): Row[] {
  const slugs = new Set(posts.map((post) => post.frontMatter.slug));
  const titles = new Set(posts.map((post) => post.frontMatter.title));

  return sources.map(({ name, text }, i) => {
    const key = `${i}-${name}`;
    let values: Values;
    try {
      values = parseMdFile({ name, text });
    } catch {
      return {
        key,
        name,
        values: { title: name },
        blocked: "先頭の設定（--- で囲まれた部分）を読めません。",
        notes: [],
        selected: false,
      };
    }

    const problems = findProblems("article", values);
    const labels: Values = { title: "題名: ", body: "本文: " };
    const [problem] = Object.entries(problems).map(
      ([id, message]) => (labels[id] ?? "") + message,
    );
    const isTaken = values.slug !== "" && slugs.has(values.slug);
    const blocked = isTaken ? "同じ URL の記事がすでにあります。" : problem;
    if (values.slug) slugs.add(values.slug);

    const hasSameTitle = titles.has(values.title);
    const notes = [
      values.draft ? "下書きとして保存します。" : "",
      values.date ? "" : "日付がないので、今日の記事になります。",
      hasSameTitle && !blocked ? "同じ題名の記事がすでにあります。" : "",
      hasLocalImage(values.body)
        ? "端末の中の画像は取り込めず、表示されません。"
        : "",
    ].filter(Boolean);

    return {
      key,
      name,
      values,
      blocked,
      notes: blocked ? [] : notes,
      selected: !blocked && !hasSameTitle,
    };
  });
}

function ImportRow({
  row,
  onToggle,
}: {
  row: Row;
  onToggle: (selected: boolean) => void;
}) {
  const { values, result, blocked } = row;
  return (
    <li>
      <label className="import-row">
        <input
          type="checkbox"
          checked={row.selected}
          disabled={Boolean(blocked) || result?.state === "done"}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <span>
          <span className="import-title">{values.title}</span>
          <span className="meta">
            {row.name}
            {!blocked && values.date && ` ・ ${formatDate(values.date)}`}
          </span>
          {row.notes.map((note) => (
            <span key={note} className="meta">
              {note}
            </span>
          ))}
          {blocked && <span className="meta">{blocked}</span>}
          {result?.state === "error" && (
            <span className="field-problem">{result.message}</span>
          )}
        </span>
      </label>
      {result?.state === "done" && (
        <span className="meta">
          {values.draft ? "下書きに保存しました" : "取り込みました"}
        </span>
      )}
    </li>
  );
}

function Import({ posts }: FilesData) {
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const chosen = rows.filter((row) => row.selected);

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = [...(input.files ?? [])];
    if (files.length === 0) return;
    try {
      const sources = await readSources(files);
      setRows(toRows(sources, posts));
      setMessage(
        sources.length === 0 ? ".md ファイルがありませんでした。" : "",
      );
    } catch {
      setRows([]);
      setMessage("ZIP を開けませんでした。");
    }
    // 同じファイルを直して選び直せるようにする
    input.value = "";
  };

  const update = (key: string, change: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...change } : row)),
    );

  const submit = async () => {
    setSending(true);
    let done = 0;
    let stopped = false;
    for (const row of chosen) {
      setMessage(`${done + 1} / ${chosen.length}本目を送っています…`);
      const result = await sendPost("article", row.values);
      update(row.key, { result, selected: result.state !== "done" });
      if (result.state === "done") done++;
      else if (!result.canContinue) {
        stopped = true;
        break;
      }
      await wait(INTERVAL_MS);
    }
    setSending(false);
    setMessage(
      [
        `${done}本を取り込みました。`,
        done > 0 ? "公開した記事がサイトに出るまで数分かかります。" : "",
        stopped ? "途中で止まりました。残りは送っていません。" : "",
      ].join(""),
    );
  };

  return (
    <section>
      <h2 className="section-title">取り込む</h2>
      <p>
        {
          ".md か、.md をまとめた ZIP を選びます。複数選べます。元の日付とタグを保ったまま公開します。すでにある記事は上書きしません。"
        }
      </p>
      <input
        type="file"
        aria-label="取り込むファイル"
        className="file-input"
        multiple
        accept=".md,.markdown,.zip,text/markdown,application/zip"
        disabled={sending}
        onChange={choose}
      />
      {rows.length > 0 && (
        <>
          <ul className="import-list">
            {rows.map((row) => (
              <ImportRow
                key={row.key}
                row={row}
                onToggle={(selected) =>
                  !sending && update(row.key, { selected })
                }
              />
            ))}
          </ul>
          <button
            type="button"
            className="button button-main"
            disabled={sending || chosen.length === 0}
            onClick={submit}
          >
            選んだ{chosen.length}本を取り込む
          </button>
        </>
      )}
      <output className="write-result">{message}</output>
    </section>
  );
}

const Files = () => {
  const { posts } = useData<FilesData>();
  return (
    <div className="article text">
      <h1 className="page-title">記事の取り込みと書き出し</h1>
      <p>
        <a href="/write" className="link">
          投稿画面へ戻る
        </a>
      </p>
      <Export posts={posts} />
      <Import posts={posts} />
    </div>
  );
};

export default Files;
