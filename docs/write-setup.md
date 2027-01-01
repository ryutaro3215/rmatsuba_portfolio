# 投稿画面の設定手順

`https://rmatsuba.com/write` から、つぶやき・本・長い記事を書いて公開できる。
開くには Cloudflare Access でのログインが要る。書いたものは microCMS に保存され、公開するとサイトが自動で作り直される。

設定は最初の1回だけ。先に [memos-setup.md](memos-setup.md) と [book-notes-setup.md](book-notes-setup.md) を済ませ、このコードを `main` に入れておく。

画面の名前は変わることがある。見当たらないときは近い名前を探す。

## 1. microCMS に長い記事の API を作る

1. 管理画面で新しい API を作る。API 名は `記事`、エンドポイントは `articles`（この名前でないと読み込まれない）
2. 型は「List Format」（リスト形式）
3. 項目の定義画面で `apps/frontend/src/data/articles.schema.json` を読み込む
4. 今使っている API キーに `articles` の GET 権限があることを確かめる
5. `memos` と同じ Webhook を `articles` にも登録する

投稿画面は API を使って公開する。3つの API（`memos`、`book-notes`、`articles`）すべての Webhook で、**API による公開**の通知にもチェックを入れる。入っていないと、投稿してもサイトが作り直されない。

無料の Hobby プランで作れる API は5つまで。

## 2. 書き込み用の API キーを作る

1. microCMS で API キーを新しく作る。今のキーは読み取り専用のままにし、書き込みの権限を足さない
2. `memos`、`book-notes`、`articles` の **POST だけ**を許可する
3. 記事に画像を入れるために、同じキーのマネジメント API の権限で「メディアのアップロード」だけを許可する

このキーがあれば誰でも投稿できる。リポジトリにも `.env.local` にも書かず、手順 4 で Cloudflare にだけ登録する。

## 3. Cloudflare Access でログインを付ける

1. Cloudflare の Zero Trust → Access → Applications で、「Self-hosted」のアプリケーションを作る
2. 守る場所を3つ登録する。すべて**同じアプリケーション**に入れる
   - `rmatsuba.com` のパス `write`（下の階層の `/write/files` もログイン画面が出るか、あとで確かめる）
   - `rmatsuba.com` のパス `api/posts`
   - `rmatsuba.com` のパス `api/images`（抜けていると、画像を送れない）
3. ポリシーは Allow にし、Include は「Emails」で自分のメールアドレスだけにする。「Everyone」にすると誰でも投稿できてしまう
4. 作ったアプリケーションの **AUD タグ**と、Zero Trust のチームのドメイン（`https://チーム名.cloudflareaccess.com`）を控える

## 4. Cloudflare Pages に値を登録する

プロジェクトの Settings → Variables and Secrets で、Production に次の3つを足す。

| 名前 | 値 | 種類 |
|---|---|---|
| `MICROCMS_WRITE_KEY` | 手順 2 のキー | Secret |
| `ACCESS_TEAM_DOMAIN` | `https://チーム名.cloudflareaccess.com`（末尾に `/` を付けない） | Text |
| `ACCESS_AUD` | 手順 3 の AUD タグ | Text |

登録したあと、もう一度デプロイすると有効になる。

## 5. 下書きの保存場所を作る

書きかけをどの端末からでも開けるように、Cloudflare の D1（データベース）に保存する。

1. Cloudflare の管理画面の「Storage & databases」→「D1 SQL database」で、データベースを作る。名前は `rmatsuba-blog-drafts`
2. Workers & Pages でこのサイトのプロジェクトを開き、Settings →「Bindings」→「Add」→「D1 database」を選ぶ
3. Variable name は `DRAFTS_DB`（この名前でないと読み込まれない）、データベースは 1 で作ったものを選び、Production に保存する
4. もう一度デプロイする

中の表は、最初に使うときに自動で作られる。ログインの設定は変えなくてよい（手順 3 の `api/posts` に含まれる）。

## 6. 確かめる

1. ログインしていないブラウザで `/write` を開き、ログイン画面が出ることを確かめる
2. ログインしてつぶやきを1つ公開し、数分後にサイトに出ることを確かめる
3. 記事を書きかけで「下書きを保存」し、別の端末の `/write` で「下書き」から開けることを確かめる
4. スマホでは `/write` をホーム画面に追加しておくと、すぐ書ける

## 記事の書式と画像

記事の本文欄の上に、書式のボタンが並ぶ。ボタンに書いてあるキーを押しても同じ動きをする（Windows では ⌘ が Ctrl になる）。

- 文字を選んで押すと、その文字に書式が付く。もう一度押すと外れる（表、区切り線、独立した数式、コードの囲みは外れない）
- 入れたものは ⌘Z で取り消せる
- 画像は「画像」ボタンか ⌘I で選ぶ。本文欄への貼り付けでも入る。入れたあと、選ばれた状態の「画像の説明」を書き換える
- 画像は長い辺を 1600px に縮めて送る。撮影場所などの情報はこのとき消える。動く GIF だけは元のまま送る
- 送った画像は microCMS に残る。記事を公開しなくても、URL を知っていれば見られる

## 記事をまとめて取り込む・書き出す

`/write/files` を開く（投稿画面の下にリンクがある）。

**書き出し**：公開中の記事をすべて `.md` にして、1つの ZIP で保存する。`contents/posts/` と同じ形式なので、そのままリポジトリに置くこともできる。中身は、最後にサイトを作り直した時点のもの。つぶやきは含まない。

**取り込み**：`.md` か ZIP を選ぶと一覧が出る。選んだものが microCMS の `articles` に入り、公開される。

| 先頭の設定 | 使われ方 |
|---|---|
| `title` | 題名。なければ最初の `#` 見出し、それもなければファイル名 |
| `created_at` か `date` | 記事の日付。なければ取り込んだ日 |
| `slug` | URL。なければ、半角英数字だけのファイル名 |
| `tags` | タグ |
| `draft: true` | 公開せず、microCMS に下書きとして保存する |

- 同じ URL の記事があれば取り込まない。上書きはしない
- 端末の中の画像は取り込めない
- 1本公開するごとにサイトの作り直しが1回動く。大量に取り込むときは、Cloudflare Pages の月ごとのビルド回数の上限に気をつける

## 使うときの決まり

- 「下書きを保存」を押すと、どの端末の `/write` からでも「下書き」の一覧から続きを書ける。何本でも残せる
- 押さなくても、書きかけはその端末のブラウザに1種類につき1つ残る。ほかの端末からは見えない
- 同じ下書きをほかの端末で先に保存していたら、上書きせずに知らせる。もう一度押すと、別の下書きになる
- 公開すると、その下書きは一覧から消える
- 公開したあと画面を開いたまま待つと、サイトに出たところで「Xに投稿」が表示される。公開直後に投稿すると X のカードが付かないことがあるため、待ってから出している
- 公開したあとの修正と削除は microCMS の管理画面で行う
- つぶやきに X の投稿や note の記事などの URL を貼ると、引用カードになる（1つのつぶやきに3つまで）。情報はサイトを作り直すたびに取り直すので、元の投稿が消えるとリンクだけに戻る。画像や動画のある X の投稿は、読む人の画面で X 公式の埋め込みに替わる
- 画像を入れられるのは記事だけ。つぶやきと本には入れられない

## 仕組み

`functions/api/posts.ts` が送信を受け、`apps/frontend/src/server/submitPost.ts` でログインと内容を確かめてから microCMS に保存する。Access は独自ドメインにしか掛からず、`pages.dev` の URL では働かないため、コード側でも必ずログインを確かめている。値が1つでも足りなければ投稿を受け付けない。

下書きは `functions/api/posts/drafts.ts` → `apps/frontend/src/server/drafts.ts` が D1 に出し入れする。読むときも、投稿と同じようにログインを確かめる。

`functions/` はリポジトリの一番上に置く。Cloudflare Pages の Root directory を変えると読み込まれなくなる。
