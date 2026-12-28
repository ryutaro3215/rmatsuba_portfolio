import {
  type DraftEnv,
  handleDrafts,
} from "../../../apps/frontend/src/server/drafts";

/**
 * Cloudflare Pages が /api/posts/drafts への送信で呼ぶ。
 * api/posts の下に置き、投稿と同じ Access のログインで守る。
 */
export const onRequest = ({
  request,
  env,
}: {
  request: Request;
  env: DraftEnv;
}) => handleDrafts(request, env);
