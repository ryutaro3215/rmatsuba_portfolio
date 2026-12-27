import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { getAllMemos } from "../../../lib/microcms";

export async function data(pageContext: PageContextServer) {
  const memos = await getAllMemos();
  const memo = memos.find(({ id }) => id === pageContext.routeParams?.id);
  if (!memo) throw render(404, "つぶやきが見つかりませんでした。");
  return memo;
}
