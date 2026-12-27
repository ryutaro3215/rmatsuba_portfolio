import type { PageContext } from "vike/types";
import type { BlogDetailData } from "./+data";

export default (pageContext: PageContext) => {
  const data = pageContext.data as BlogDetailData | undefined;
  return data && `${data.frontMatter.title} | rmatsuba-blog`;
};
