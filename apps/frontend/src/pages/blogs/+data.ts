import { type PostSummary, toPostSummary } from "../../lib/feed";
import { getAllPosts } from "../../lib/posts";

export async function data(): Promise<{ posts: PostSummary[] }> {
  return { posts: (await getAllPosts()).map(toPostSummary) };
}
