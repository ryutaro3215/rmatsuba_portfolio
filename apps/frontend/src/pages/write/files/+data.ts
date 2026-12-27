import type { ParsedPost } from "@mysite/shared";
import { getAllPosts } from "../../../lib/posts";

export type FilesData = { posts: ParsedPost[] };

/** 書き出しに使う全記事。どれも公開中の内容なので、ページに含めてよい */
export async function data(): Promise<FilesData> {
  const posts = await getAllPosts();
  return { posts: posts.filter((post) => !post.frontMatter.draft) };
}
