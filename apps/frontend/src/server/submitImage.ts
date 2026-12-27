import { type Env, isSameOrigin, isSignedIn, reply } from "./submitPost";

/** microCMS の API で送れる上限 */
const MAX_BYTES = 5 * 1024 * 1024;

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
};

/** 記事に入れる画像を microCMS に置き、その URL を返す */
export async function submitImage(
  request: Request,
  env: Env,
): Promise<Response> {
  const {
    VITE_MICROCMS_SERVICE_DOMAIN: domain,
    MICROCMS_WRITE_KEY: key,
    ACCESS_TEAM_DOMAIN: team,
    ACCESS_AUD: aud,
  } = env;
  if (!domain || !key || !team || !aud) {
    return reply(500, {
      message:
        "Cloudflare の環境変数が足りません。docs/write-setup.md を確認してください。",
    });
  }
  if (!isSameOrigin(request) || !(await isSignedIn(request, team, aud))) {
    return reply(403, { message: "ログインを確認できませんでした。" });
  }

  const type = request.headers.get("content-type") ?? "";
  if (!Object.hasOwn(extensions, type)) {
    return reply(400, { message: "この種類の画像は送れません。" });
  }
  const image = await request.arrayBuffer();
  if (image.byteLength === 0 || image.byteLength > MAX_BYTES) {
    return reply(400, { message: "画像は1枚 5MB までです。" });
  }

  const form = new FormData();
  form.append(
    "file",
    new Blob([image], { type }),
    `${crypto.randomUUID()}.${extensions[type]}`,
  );
  let res: Response;
  try {
    res = await fetch(`https://${domain}.microcms-management.io/api/v1/media`, {
      method: "POST",
      headers: { "x-microcms-api-key": key },
      body: form,
    });
  } catch {
    return reply(502, { message: "microCMS から返事がありませんでした。" });
  }
  if (!res.ok) {
    console.error("microCMS への画像の保存に失敗:", res.status);
    return reply(502, {
      message: `microCMS に画像を保存できませんでした（${res.status}）。`,
    });
  }
  const { url } = (await res.json()) as { url: string };
  return reply(201, { url });
}
