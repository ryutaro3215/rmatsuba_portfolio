import { buildFeed, type FeedItem, toPostSummary } from "../lib/feed";
import { getAllMemos } from "../lib/microcms";
import { getAllPosts } from "../lib/posts";

export type HomeData = { feed: FeedItem[]; builtAt: number };

export async function data(): Promise<HomeData> {
  return {
    feed: buildFeed(
      await getAllMemos(),
      (await getAllPosts()).map(toPostSummary),
    ),
    builtAt: Date.now(),
  };
}
