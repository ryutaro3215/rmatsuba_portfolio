const Privacy = () => {
  return (
    <div className="article text">
      <h1 className="page-title">My Video Stats プライバシーポリシー</h1>
      <p className="meta">最終更新日: 2027年1月2日</p>
      <p>
        My Video
        Stats（以下「本ツール」）は、松葉隆太郎が自分のTikTok動画の統計を記録するために作った、個人用のデスクトップツールです。
      </p>
      <h2 className="section-title">取得する情報</h2>
      <p>
        TikTokの認可画面で許可されたアカウントについて、次の情報を取得します。
      </p>
      <ul className="mb-4 list-disc pl-6">
        <li>プロフィール: ユーザーを識別するID、表示名、アイコン画像のURL</li>
        <li>アカウントの統計: フォロワー数、フォロー数、いいね数、動画数</li>
        <li>
          公開動画:
          動画ID、タイトル、説明、投稿日時、長さ、画面サイズ、動画とカバー画像のURL、埋め込み用の情報、再生数、いいね数、コメント数、シェア数
        </li>
      </ul>
      <p>
        APIに接続するためのアクセストークンも保存します。TikTokのパスワードは取得しません。
      </p>
      <h2 className="section-title">使い道</h2>
      <p>
        アカウントと動画の数字の推移を、開発者本人が記録し、分析するためだけに使います。
      </p>
      <h2 className="section-title">保存場所と共有</h2>
      <p>
        取得した情報は、開発者本人のコンピュータに保存します。本ツールには、取得した情報をTikTok以外の外部に送る機能はありません。第三者への販売や提供もしません。
      </p>
      <h2 className="section-title">保存期間と削除</h2>
      <p>
        情報は、本人が削除するまで保存します。保存したファイルを消せば削除できます。
      </p>
      <h2 className="section-title">認可の取り消し</h2>
      <p>
        TikTokアプリの設定から、本ツールへのアクセス許可をいつでも取り消せます。取り消しても、保存済みの情報は自動では消えません。
      </p>
      <h2 className="section-title">変更</h2>
      <p>内容を変えるときは、このページを更新します。</p>
      <h2 className="section-title">連絡先</h2>
      <p>
        <a href="/" className="link">
          トップページ
        </a>
        に記載の連絡先までお願いします。
      </p>
    </div>
  );
};

export default Privacy;
