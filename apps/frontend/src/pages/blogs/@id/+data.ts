import type { FrontMatter } from "@mysite/shared";
import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { type PostSummary, toPostSummary } from "../../../lib/feed";
import { toDescription, toExcerpt } from "../../../lib/markdown";
import { getAllPosts } from "../../../lib/posts";
import { type Root, renderMarkdown } from "../../../lib/renderMarkdown";

const RELATED_COUNT = 3;

export type BlogDetailData = {
  frontMatter: FrontMatter;
  description: string;
  content: Root;
  related: PostSummary[];
};

export async function data(
  pageContext: PageContextServer,
): Promise<BlogDetailData> {
  const slug = pageContext.routeParams?.id;
  const posts = await getAllPosts();
  const post = posts.find((p) => p.frontMatter.slug === slug);
  if (!post) throw render(404, "記事が見つかりませんでした。");

  // タグが多く重なる記事を先に出す。同じ数なら新しい順のまま
  const { tags } = post.frontMatter;
  const countShared = (p: PostSummary) =>
    p.tags.filter((tag) => tags.includes(tag)).length;
  const related = posts
    .filter((p) => p !== post)
    .map(toPostSummary)
    .sort((a, b) => countShared(b) - countShared(a))
    .slice(0, RELATED_COUNT);

  return {
    frontMatter: post.frontMatter,
    description: toExcerpt(post.body, 120) || toDescription(post.body, 120),
    content: await renderMarkdown(post.body, post.frontMatter.title),
    related,
  };
}
