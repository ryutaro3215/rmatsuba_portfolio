import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { getQuotedMemos } from "../../../lib/quote";

export async function data(pageContext: PageContextServer) {
  const memos = await getQuotedMemos();
  const memo = memos.find(({ id }) => id === pageContext.routeParams?.id);
  if (!memo) throw render(404, "つぶやきが見つかりませんでした。");
  return memo;
}
