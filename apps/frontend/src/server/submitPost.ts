import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  findProblems,
  isKind,
  kinds,
  toContent,
  type Values,
} from "../lib/submission";

/** Cloudflare Pages に登録する値。書き込み用の鍵には VITE_ を付けない（付けると公開されうる） */
export type Env = {
  VITE_MICROCMS_SERVICE_DOMAIN?: string;
  MICROCMS_WRITE_KEY?: string;
  /** 例: https://example.cloudflareaccess.com */
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
};

export const reply = (
  status: number,
  body: { id: string } | { url: string } | { message: string },
) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Cloudflare Access を通ってきた送信か確かめる。Access は独自ドメインにしか
 * 掛からず、pages.dev の URL からは素通りできるので、ここでも必ず確かめる。
 */
export async function isSignedIn(
  request: Request,
  issuer: string,
  audience: string,
): Promise<boolean> {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return false;
  let keySet = keySets.get(issuer);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
    keySets.set(issuer, keySet);
  }
  try {
    await jwtVerify(token, keySet, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return true;
  } catch (e) {
    console.warn("ログインの確認に失敗:", e instanceof Error ? e.message : e);
    return false;
  }
}

/** ほかのサイトのページから、ログイン中のブラウザを使って送られるのを防ぐ */
export const isSameOrigin = (request: Request) =>
  request.headers.get("origin") === new URL(request.url).origin;

const isJson = (request: Request) =>
  request.headers.get("content-type")?.startsWith("application/json");

export async function submitPost(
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
  if (
    !isSameOrigin(request) ||
    !isJson(request) ||
    !(await isSignedIn(request, team, aud))
  ) {
    return reply(403, { message: "ログインを確認できませんでした。" });
  }

  const input = (await request.json().catch(() => null)) as {
    kind?: unknown;
    values?: unknown;
  } | null;
  if (!isKind(input?.kind) || !isValues(input.values)) {
    return reply(400, { message: "送られた内容の形が正しくありません。" });
  }
  const { kind, values } = input as { kind: typeof input.kind; values: Values };
  const problems = Object.values(findProblems(kind, values));
  if (problems.length > 0) return reply(400, { message: problems.join(" ") });

  const isDraft = kind === "article" && values.draft === "true";
  let res: Response;
  try {
    res = await fetch(
      `https://${domain}.microcms.io/api/v1/${kinds[kind].endpoint}${isDraft ? "?status=draft" : ""}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-microcms-api-key": key,
        },
        body: JSON.stringify(toContent(kind, values)),
      },
    );
  } catch {
    return reply(502, {
      message:
        "microCMS から返事がありませんでした。二重に投稿しないよう、microCMS で届いていないか確かめてください。",
    });
  }
  if (!res.ok) {
    console.error("microCMS への保存に失敗:", res.status, await res.text());
    if (res.status === 400 && kind === "article" && values.slug) {
      return reply(409, {
        message:
          "microCMS に受け付けられませんでした。同じ URL の記事がないか確かめてください。",
      });
    }
    return reply(502, {
      message: `microCMS に保存できませんでした（${res.status}）。`,
    });
  }
  const { id } = (await res.json()) as { id: string };
  return reply(201, { id });
}

export function isValues(value: unknown): value is Values {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.values(value).every((v) => typeof v === "string")
  );
}
