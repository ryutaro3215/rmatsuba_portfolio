import {
  type Env,
  submitPost,
} from "../../apps/frontend/src/server/submitPost";

/** Cloudflare Pages が /api/posts への送信で呼ぶ */
export const onRequestPost = ({
  request,
  env,
}: {
  request: Request;
  env: Env;
}) => submitPost(request, env);
