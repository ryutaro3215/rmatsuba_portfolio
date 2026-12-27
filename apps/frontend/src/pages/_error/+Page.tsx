import { usePageContext } from "vike-react/usePageContext";

const Page = () => {
  const { is404, abortReason } = usePageContext();

  return (
    <div className="article">
      <h1 className="page-title">
        {is404 ? "ページが見つかりません" : "エラーが発生しました"}
      </h1>
      <p className="mb-8">
        {typeof abortReason === "string"
          ? abortReason
          : is404
            ? "URLが変わったか、削除された可能性があります。"
            : "時間をおいて、もう一度お試しください。"}
      </p>
      <a href="/" className="link">
        トップに戻る
      </a>
    </div>
  );
};

export default Page;
