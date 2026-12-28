import type { Kind, Values } from "./submission";

/** savedAt は、ほかの端末で書き換えられていないかを確かめるのにも使う */
export type DraftRef = { id: string; savedAt: string };
export type DraftSummary = DraftRef & { kind: Kind; title: string };
export type Draft = DraftRef & { kind: Kind; values: Values };

type Outcome<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

/** /api/posts/drafts（functions/api/posts/drafts.ts）を呼ぶ */
async function call<T>(
  method: string,
  { query = {}, body }: { query?: Record<string, string>; body?: object } = {},
): Promise<Outcome<T>> {
  const fail = (status: number, message: string) =>
    ({ ok: false, status, message }) as const;
  let res: Response;
  try {
    res = await fetch(`/api/posts/drafts?${new URLSearchParams(query)}`, {
      method,
      headers: body && { "content-type": "application/json" },
      body: body && JSON.stringify(body),
      // ログインが切れていると、Access がログイン画面へ転送しようとする
      redirect: "manual",
    });
  } catch {
    return fail(0, "通信が途切れました。");
  }
  if (res.type === "opaqueredirect") {
    return fail(
      0,
      "ログインが切れています。このページを開き直してログインしてください。",
    );
  }
  const data = await res.json().catch(() => null);
  return res.ok && data
    ? { ok: true, data }
    : fail(res.status, data?.message ?? `失敗しました（${res.status}）。`);
}

export const listDrafts = () => call<{ drafts: DraftSummary[] }>("GET");

export const loadDraft = (id: string) => call<Draft>("GET", { query: { id } });

/** ref を渡すと、その下書きに上書きする。なければ新しく作る */
export const saveDraft = (kind: Kind, values: Values, ref?: DraftRef) =>
  call<DraftRef>("PUT", {
    body: { id: ref?.id, savedAt: ref?.savedAt, kind, values },
  });

export const deleteDraft = ({ id, savedAt }: DraftRef) =>
  call<{ id: string }>("DELETE", { query: { id, savedAt } });
