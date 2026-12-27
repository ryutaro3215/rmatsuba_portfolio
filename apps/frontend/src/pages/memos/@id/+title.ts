import type { Memo } from "@mysite/shared";
import type { PageContext } from "vike/types";

export default (pageContext: PageContext) => {
  const data = pageContext.data as Memo | undefined;
  return (
    data && `${data.body.replace(/\s+/g, " ").slice(0, 30)} | rmatsuba-blog`
  );
};
