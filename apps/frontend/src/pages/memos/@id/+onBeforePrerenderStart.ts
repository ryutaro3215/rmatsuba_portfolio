import { getAllMemos } from "../../../lib/microcms";

export async function onBeforePrerenderStart() {
  const memos = await getAllMemos();
  return memos.map((memo) => `/memos/${memo.id}`);
}
