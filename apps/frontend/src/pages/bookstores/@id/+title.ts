import type { Bookstore } from "@mysite/shared";
import type { PageContext } from "vike/types";

export default (pageContext: PageContext) => {
  const data = pageContext.data as Bookstore | undefined;
  return data && `${data.name} | rmatsuba-blog`;
};
