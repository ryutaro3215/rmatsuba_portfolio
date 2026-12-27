# 本の記事の設定手順

本について書くときは、決まった3つの問いに答える。すべて埋めて公開すると、1本の記事になってサイトに出る。

| 問い | 最低文字数 |
|---|---|
| 一文でいうと、どんな本か | 30字 |
| 残った一節と、残った理由 | 合わせて80字 |
| 読んで変わったこと | 80字 |

「残った一節と、残った理由」は、一節のあとを1行空けて理由を書く。空行より前だけが引用として表示される。

ほかに書名と著者が必須。

## 1. microCMS に API を作る（最初の1回だけ）

1. 管理画面の Contents (API) の「︙」→「Add API」→「Create your own」を選ぶ
2. API 名は `本の記事`、エンドポイントは `book-notes`（この名前でないと読み込まれない）
3. 型は「List Format」（リスト形式）
4. 項目の定義画面（Define API Schema）で、「To import files, click here」から `apps/frontend/src/data/book-notes.schema.json` を選ぶ
5. 5つの項目がすべて必須（Required field）になっているか確認し、「Create」を押す。最低文字数もファイルから入る（各項目の「Detailed Settings」で見られる）

使用中の API キーに `book-notes` の GET 権限があることも確認する。
作れる API の数には契約プランごとの上限がある。

公開時にサイトを作り直す Webhook は、[memos-setup.md](memos-setup.md) の手順 2 と同じものを `book-notes` にも登録する。

## 2. 書く

`book-notes` に新しいコンテンツを作り、上から順に埋めて公開する。本文ではマークダウンも使える。

サイト側でも同じ条件を確認している。足りない項目がある本は記事にならず、項目名がビルドのログに出る。

## 3. 問いを変える

`book-notes.schema.json` の `name` が、microCMS の項目名と記事の見出しになる。変えたら、microCMS の API スキーマも同じ内容に直す。
問いを増やすときは、`apps/frontend/src/lib/bookNote.ts` の `FieldId` にも足す。
