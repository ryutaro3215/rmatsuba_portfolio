import type { ParsedPost } from "@mysite/shared";
import { importBlogData } from "../app/importBlogData";
import { toArticlePost } from "./article";
import { toBookPost } from "./bookNote";
import { cachedInBuild, getAllArticles, getAllBookNotes } from "./microcms";

/** マークダウンの記事と、microCMS に保存した記事・本の記事を新しい順に並べる */
export const getAllPosts = cachedInBuild(async (): Promise<ParsedPost[]> => {
  const bookPosts = (await getAllBookNotes())
    .map(toBookPost)
    .filter((post) => post !== null);

  const articles = (await getAllArticles()).map(toArticlePost);

  return [...importBlogData(), ...articles, ...bookPosts].sort((a, b) =>
    b.frontMatter.created_at.localeCompare(a.frontMatter.created_at),
  );
});
