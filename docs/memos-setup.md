# つぶやきの設定手順

つぶやきは microCMS に書き、公開するとサイトが自動で作り直される。
設定は最初の1回だけ。

画面の名前は、管理画面を英語で表示したときのもの。

## 1. microCMS に API を作る

1. 管理画面の Contents (API) の「︙」→「Add API」→「Create your own」を選ぶ
2. API 名は `つぶやき`、エンドポイントは `memos`（この名前でないと読み込まれない）
3. 型は「List Format」（リスト形式）
4. フィールドを1つ追加する

| フィールドID | 表示名 | 種類 | 必須 |
|---|---|---|---|
| `body` | 本文 | Text Area（テキストエリア） | はい |

使用中の API キーに `memos` の GET 権限があることも確認する。

## 2. 公開したらサイトを作り直す

サイトは Cloudflare Pages で GitHub と連携して配信している（Workers ではない）。

1. Cloudflare の Workers & Pages でプロジェクトを開き、Settings の「Deploy Hooks」の「＋」からデプロイフックを作る。名前は `microCMS`、ブランチは `main`
2. 発行された URL をコピーする。URL を知っていれば誰でもビルドを起動できるので、リポジトリには書かない
3. microCMS の `memos` の「API Settings」→「Webhook」→「Add」で「Cloudflare」を選ぶ
4. Deploy destination を「Cloudflare Pages」に変え（最初は Workers になっている）、URL を貼る
5. 通知のタイミングは、最初から付いている公開・更新のチェックを残し、次の4つを足して「Save」を押す。この4つがないと、取り下げたり消したりした投稿がサイトに残る
   - Unpublish content or revert it to draft in the editor
   - Unpublish scheduled content
   - Delete published content in the editor
   - Delete published content via API

URL が漏れたときは、Cloudflare でフックを削除して作り直し、Webhook の URL を `memos`、`book-notes`、`articles` のすべてで差し替える。

Cloudflare 側のビルド設定は次のとおり。

| 項目 | 値 |
|---|---|
| Build command | `pnpm run build` |
| Build output | `apps/frontend/dist/client` |
| Production branch | `main` |
| 環境変数 | `VITE_MICROCMS_SERVICE_DOMAIN`、`VITE_MICROCMS_API_KEY`（Production と Preview の両方） |

投稿画面を使うときは、[write-setup.md](write-setup.md) の手順 4 の3つも要る。

API キーを替えるときは、Cloudflare の Production と Preview のほかに `apps/frontend/.env.local` と GitHub Actions の Secrets も直す。

## 3. スマホから書く

[write-setup.md](write-setup.md) の設定をすると、サイトの `/write` からも書ける。以下は microCMS の管理画面で書く場合。

1. スマホのブラウザで microCMS にログインし、`memos` の新規作成画面を開く
2. その画面をホーム画面に追加しておくと、次からすぐ書ける
3. 本文を書いて「公開」を押す。ビルドが終わるとサイトに出る

## 4. 締め切りの通知

週に1つ（記事でもつぶやきでもよい）書くのが約束。`.github/workflows/weekly-output.yml` が日曜 20 時すぎに公開中のサイトを確認し、その週に何も出ていなければ失敗する。

- `main` に入ってから動き始める
- 失敗のメールは、GitHub の Settings → Notifications → Actions で受け取る設定になっている必要がある
- Actions タブの「今週のアウトプット」から手動でも実行できる
- 公開リポジトリでは、60 日間コミットなどの動きがないと GitHub が定期実行を止める。止まったら Actions タブで有効に戻す
