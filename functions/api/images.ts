import { submitImage } from "../../apps/frontend/src/server/submitImage";
import type { Env } from "../../apps/frontend/src/server/submitPost";

/** Cloudflare Pages が /api/images への送信で呼ぶ */
export const onRequestPost = ({
  request,
  env,
}: {
  request: Request;
  env: Env;
}) => submitImage(request, env);
