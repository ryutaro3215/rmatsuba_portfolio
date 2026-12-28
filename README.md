# rmatsuba-blog

<https://rmatsuba.com> のソースコード。週に1つ書くことを約束にした、松葉隆太郎のブログ。

目的、ページ構成、機能、仕組みは [docs/overview.md](docs/overview.md) にまとめている。

## 手元で動かす

Node.js 22 と pnpm が要る。コミット時の処理と `make newpost` には Bun も使う。

1. `apps/frontend/.env.local` を作り、microCMS の値を書く。このファイルは Git に入らない

   ```text
   VITE_MICROCMS_SERVICE_DOMAIN=サービスID
   VITE_MICROCMS_API_KEY=読み取り専用のAPIキー
   ```

2. 準備して起動する

   ```bash
   pnpm install
   make typebuild
   pnpm dev
   ```

投稿の受け口（`functions/`）は手元では動かない。`/write` は開けるが、公開はできない。

## コマンド

| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバーを起動する |
| `pnpm build` | サイトを `apps/frontend/dist/client` に書き出す |
| `pnpm check` | 書式と書き方を検査する。`pnpm check:fix` で直す |
| `pnpm typecheck` | 型を検査する |
| `make typebuild` | `packages/shared` を変えたあとに作り直す |
| `make newpost` | 記事のファイルを下書きで作る |

コミットすると、書式と型の検査が動き、変更した記事の更新日が書き換わる。

## 公開

`main` に入ると Cloudflare Pages が自動で公開する。microCMS で公開したときも同じ。

## ドキュメント

- [全体像](docs/overview.md)
- [つぶやきの設定](docs/memos-setup.md)
- [本の記事の設定](docs/book-notes-setup.md)
- [投稿画面の設定](docs/write-setup.md)
