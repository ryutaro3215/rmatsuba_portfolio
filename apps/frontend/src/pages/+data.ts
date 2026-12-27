import { buildFeed, type FeedItem, toPostSummary } from "../lib/feed";
import { getAllPosts } from "../lib/posts";
import { getQuotedMemos } from "../lib/quote";

export type HomeData = { feed: FeedItem[]; builtAt: number };

export async function data(): Promise<HomeData> {
  return {
    feed: buildFeed(
      await getQuotedMemos(),
      (await getAllPosts()).map(toPostSummary),
    ),
    builtAt: Date.now(),
  };
}
