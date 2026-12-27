import { getAllPosts } from "../../../lib/posts";

export async function onBeforePrerenderStart() {
  const posts = await getAllPosts();
  return posts.map((post) => `/blogs/${post.frontMatter.slug}`);
}
