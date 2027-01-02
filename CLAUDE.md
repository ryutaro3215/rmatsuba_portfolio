# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal blog (rmatsuba-blog, https://rmatsuba.com) built to keep its author publishing at least once a week. Turborepo monorepo with pnpm workspaces. Purpose, pages and features are described in `docs/overview.md`; update it when any of them change.

## Monorepo Structure

- **`apps/frontend`** — Vike (vike-react) SSG/prerendered app (Vite + React 19 + Tailwind CSS v4). Uses React Compiler via babel-plugin-react-compiler. File-based routing under `src/pages/` with `+Page.tsx` / `+config.ts` / `+data.ts` / `+Head.tsx` conventions. (`react-router` remains a dependency but is no longer used.)
- **`packages/shared`** (`@mysite/shared`) — Shared Zod schemas and TypeScript types (Book, FrontMatter/ParsedPost, Tech). Must be built before frontend can consume it.

## Commands

```bash
pnpm dev              # Start all workspaces in dev mode (Vite dev server for frontend)
pnpm build            # Build all workspaces (turbo)
pnpm check            # Lint + format check via Biome (runs on whole repo)
pnpm check:fix        # Auto-fix lint + format issues
pnpm typecheck        # TypeScript type-check all workspaces

# Shared package — rebuild after changing schemas/types
make typebuild        # or: cd packages/shared && pnpm build

# Blog post management (requires bun)
make newpost          # Interactive: prompts for title/slug, creates markdown in apps/frontend/contents/posts/
```

## Pre-commit Hooks (Husky)

Runs `pnpm check`, `pnpm typecheck`, then `bun run apps/frontend/scripts/update_post.ts` on every commit.

## Architecture Details

### Blog Content Pipeline

Blog posts are markdown files in `apps/frontend/contents/posts/` with YAML front matter (title, emoji, date, created_at, updated_at, draft, slug, tags). Posts are imported at build time via Vite's `import.meta.glob` (eager, raw) in `apps/frontend/src/app/importBlogData.tsx`, parsed with `yaml` library, and validated against `FrontMatterSchema` from `@mysite/shared`. Rendered with react-markdown + remark-gfm + remark-math + rehype-katex. LaTeX delimiters (`\(…\)`, `\[…\]`, bare `\begin{align}`, one-line `$$…$$`) are first normalised by `src/lib/mathSyntax.ts`. Code is highlighted by rehype-starry-night plus `src/lib/highlightShell.ts` (command names and options); the `pl-*` colours are in `src/style.css`.

Posts with `draft: true` are shown only in dev. Markdown is converted to a hast tree in `+data.ts` (`src/lib/renderMarkdown.ts`) so the body is included in the prerendered HTML.

### Memos（つぶやき）

Short posts live in the microCMS `memos` API (`body` only) and are fetched at build time via `getAllMemos()` in `src/lib/microcms.ts`. URLs in the body become quote cards: `getQuotedMemos()` in `src/lib/quote.ts` fetches X posts (oEmbed, no key) and other pages' OG tags during the build, and falls back to a plain link when that fails. X images cannot be fetched without a key, so posts with media are swapped for X's official embed in the browser when scrolled near (`src/components/XEmbed.tsx`); the text card stays if that fails. X's embed crops single images wider than 2:1 inside its own iframe, which our CSS cannot change. Setup steps: `docs/memos-setup.md`.

### Book posts

Book articles are written in the microCMS `book-notes` API, whose required questions and minimum lengths come from `apps/frontend/src/data/book-notes.schema.json` (the same file is imported into microCMS to create the API; keep both in sync). `src/lib/bookNote.ts` turns an entry into a `ParsedPost` with one heading per question, and skips entries that miss any required item. `getAllPosts()` in `src/lib/posts.ts` merges them with the markdown posts and microCMS articles. Setup steps: `docs/book-notes-setup.md`.

### Write page（投稿画面）

`/write` posts memos, book notes and long articles (microCMS `articles` API, schema in `src/data/articles.schema.json`, read by `src/lib/article.ts`). The form and the server share their rules in `src/lib/submission.ts`. `functions/api/posts.ts` (Cloudflare Pages Function, must stay at the repo root) calls `src/server/submitPost.ts`, which verifies the Cloudflare Access JWT itself because Access does not cover `pages.dev`, then saves with `MICROCMS_WRITE_KEY` (never give it a `VITE_` prefix). The article body uses `src/components/MarkdownEditor.tsx` (toolbar and shortcuts defined in `src/lib/mdInsert.ts`); images are resized in the browser (`src/lib/uploadImage.ts`) and stored in microCMS through `functions/api/images.ts` → `src/server/submitImage.ts`, with the same login check. Drafts are saved to Cloudflare D1 (binding `DRAFTS_DB`) through `functions/api/posts/drafts.ts` → `src/server/drafts.ts`, kept under `api/posts` so the existing Access path covers it; saves are rejected when another device changed the draft (`savedAt` mismatch). After an article or book note is published, the page polls its URL and then shows a link to X's post screen (`src/components/XPost.tsx`, also on every post page; no X API key involved). `vike dev`/`preview` do not run the functions. `/write/files` exports every published post as a zip of `.md` files and imports `.md`/`.zip` into `articles` (`src/lib/mdFile.ts`); imported posts keep their original `slug` and `date`, so they do not count as this week's output. Setup steps: `docs/write-setup.md`.

### Weekly output

The site publicly commits to one output (post or memo) per week, Monday–Sunday JST. `src/lib/weeks.ts` groups the feed by week; the home page (`OutputRecord`) shows a one-month activity board and days since the last output using the visitor's clock. `.github/workflows/weekly-output.yml` runs `scripts/check_weekly_output.mjs` on Sunday evening, which reads `data-last-output` from the live home page and fails (→ GitHub notification) if nothing was published that week.

### Static Data

Tech data lives as a typed array in `apps/frontend/src/data/tech.ts`.

### Routing

Vike file-based routing under `apps/frontend/src/pages/`. Routes: `/` (Home: ブログの説明、記事を研究・本・勉強・その他（考えごと）に分けた一覧（`src/lib/category.ts` がタグから決める）、右欄に執筆の記録 `OutputRecord`・最新のつぶやき・タグ別・月別), `/memos/@id`, `/write`, `/about`, `/blogs`, `/blogs/@id` (post detail by slug), `/bookstores`, `/bookstores/@id`, `/my-video-stats/terms`, `/my-video-stats/privacy`, plus `_error`. `prerender.noExtraDir` outputs `about.html` rather than `about/index.html`, because Cloudflare Pages redirects the latter to a trailing-slash URL. Canonical/OG tags are set once in `src/pages/+Head.tsx` (structured data helpers in `src/lib/seo.tsx`); `scripts/make_sitemap.mjs` runs at the end of the build and lists every HTML page that has a canonical and no `noindex` (memos, `/write` and `/my-video-stats/*` are `noindex`). Detail pages use `+data.ts` (loads the entity, throws `render(404)` if missing) and `+onBeforePrerenderStart.ts` (enumerates static paths for prerendering). All pages wrapped in `src/pages/+Layout.tsx` (Header + main + Footer); per-page `<head>` via `+Head.tsx` / `+config.ts` / `useConfig`.

### Shared Package

`@mysite/shared` exports Zod schemas with inferred types. When modifying schemas, run `make typebuild` to regenerate `dist/` before the frontend can pick up changes.

## Code Style

- **Biome** for formatting and linting (not ESLint/Prettier for formatting). Indent: spaces, quotes: double.
- `useSortedClasses` rule enforced — Tailwind classes must be sorted.
- Biome organizes imports automatically.
- Language: codebase uses Japanese for UI text and comments.
