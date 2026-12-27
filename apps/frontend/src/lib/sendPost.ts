import { type Kind, kinds, type Values } from "./submission";

export type SendResult =
  | { state: "done"; href: string }
  /** canContinue: ほかの投稿なら送れる見込みがあるか */
  | { state: "error"; message: string; canContinue: boolean };

/** 投稿を /api/posts（functions/api/posts.ts）へ送る */
export async function sendPost(
  kind: Kind,
  values: Values,
): Promise<SendResult> {
  let res: Response;
  try {
    res = await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, values }),
      // ログインが切れていると、Access がログイン画面へ転送しようとする
      redirect: "manual",
    });
  } catch {
    return {
      state: "error",
      message:
        "通信が途切れました。二重に投稿しないよう、microCMS で届いていないか確かめてください。",
      canContinue: false,
    };
  }
  if (res.type === "opaqueredirect") {
    return {
      state: "error",
      message:
        "ログインが切れています。このページを開き直してログインしてください。",
      canContinue: false,
    };
  }
  const body = await res.json().catch(() => null);
  if (res.ok && body?.id) {
    const page = (kind === "article" && values.slug) || body.id;
    return { state: "done", href: `${kinds[kind].path}/${page}` };
  }
  return {
    state: "error",
    message: body?.message ?? `投稿できませんでした（${res.status}）。`,
    canContinue: res.status === 400 || res.status === 409,
  };
}
