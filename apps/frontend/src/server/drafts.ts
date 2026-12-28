import type { Draft, DraftSummary } from "../lib/drafts";
import { isKind, type Values } from "../lib/submission";
import { type Env, isSameOrigin, isSignedIn, isValues } from "./submitPost";

/** Cloudflare D1 のうち、ここで使う部分だけの型 */
type Result = { results: unknown[]; meta: { changes: number } };
type Statement = {
  bind(...values: string[]): Statement;
  all(): Promise<Result>;
};
type Database = { prepare(sql: string): Statement };

export type DraftEnv = Env & { DRAFTS_DB?: Database };

/** D1 の1行の上限（2MB）に余裕をもたせる */
const MAX_LENGTH = 500_000;

const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  saved_at TEXT NOT NULL
)`;

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

const conflict = (message: string) => reply(409, { message });

/** 一覧に出す名前。題名がなければ本文の書き出し */
const toTitle = (values: Values) =>
  (values.title || values.body || "").trim().split("\n")[0].slice(0, 60);

/** 書きかけの一覧・読み出し・保存・削除。読むだけでも必ずログインを確かめる */
export async function handleDrafts(
  request: Request,
  env: DraftEnv,
): Promise<Response> {
  const { DRAFTS_DB: db, ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud } = env;
  if (!db || !team || !aud) {
    return reply(500, {
      message:
        "下書きの保存場所が設定されていません。docs/write-setup.md を確認してください。",
    });
  }
  const isRead = request.method === "GET";
  if (
    !(isRead || isSameOrigin(request)) ||
    !(await isSignedIn(request, team, aud))
  ) {
    return reply(403, { message: "ログインを確認できませんでした。" });
  }

  /** 表がまだなければ作ってから実行する */
  const run = async (sql: string, ...values: string[]) => {
    await db.prepare(CREATE_TABLE).all();
    return db
      .prepare(sql)
      .bind(...values)
      .all();
  };

  try {
    const query = new URL(request.url).searchParams;
    switch (request.method) {
      case "GET": {
        const id = query.get("id");
        return id ? await read(run, id) : await list(run);
      }
      case "PUT":
        return await save(run, await request.json().catch(() => null));
      case "DELETE":
        return await remove(
          run,
          query.get("id") ?? "",
          query.get("savedAt") ?? "",
        );
      default:
        return reply(405, { message: "この操作はできません。" });
    }
  } catch (e) {
    console.error("下書きの処理に失敗:", e instanceof Error ? e.message : e);
    return reply(502, { message: "下書きの保存場所につながりませんでした。" });
  }
}

type Run = (sql: string, ...values: string[]) => Promise<Result>;

async function list(run: Run): Promise<Response> {
  const { results } = await run(
    "SELECT id, kind, title, saved_at AS savedAt FROM drafts ORDER BY saved_at DESC",
  );
  return reply(200, { drafts: results as DraftSummary[] });
}

async function read(run: Run, id: string): Promise<Response> {
  const { results } = await run(
    "SELECT id, kind, content, saved_at AS savedAt FROM drafts WHERE id = ?",
    id,
  );
  const [row] = results as (Omit<Draft, "values"> & { content: string })[];
  if (!row) return reply(404, { message: "この下書きはもうありません。" });
  const { content, ...rest } = row;
  return reply(200, { ...rest, values: JSON.parse(content) });
}

async function save(run: Run, input: unknown): Promise<Response> {
  const { id, savedAt, kind, values } = (input ?? {}) as Record<
    string,
    unknown
  >;
  if (!isKind(kind) || !isValues(values)) {
    return reply(400, { message: "送られた内容の形が正しくありません。" });
  }
  const content = JSON.stringify(values);
  if (content.length > MAX_LENGTH) {
    return reply(400, { message: "長すぎて下書きに保存できません。" });
  }
  const now = new Date().toISOString();

  if (typeof id !== "string" || typeof savedAt !== "string") {
    const newId = crypto.randomUUID();
    await run(
      "INSERT INTO drafts (id, kind, title, content, saved_at) VALUES (?, ?, ?, ?, ?)",
      newId,
      kind,
      toTitle(values),
      content,
      now,
    );
    return reply(201, { id: newId, savedAt: now });
  }

  // 開いたときから変わっていなければ上書きする。ほかの端末で書いた分は消さない
  const { meta } = await run(
    "UPDATE drafts SET title = ?, content = ?, saved_at = ? WHERE id = ? AND saved_at = ? AND kind = ?",
    toTitle(values),
    content,
    now,
    id,
    savedAt,
    kind,
  );
  return meta.changes > 0
    ? reply(200, { id, savedAt: now })
    : conflict(
        "ほかの端末で書き換えられたか、消された下書きです。もう一度押すと、新しい下書きとして保存します。",
      );
}

async function remove(
  run: Run,
  id: string,
  savedAt: string,
): Promise<Response> {
  const { meta } = await run(
    "DELETE FROM drafts WHERE id = ? AND saved_at = ?",
    id,
    savedAt,
  );
  return meta.changes > 0
    ? reply(200, { id })
    : conflict("ほかの端末で書き換えられたか、すでに消された下書きです。");
}
