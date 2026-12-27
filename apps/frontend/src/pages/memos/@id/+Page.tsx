import { useConfig } from "vike-react/useConfig";
import { useData } from "vike-react/useData";
import { MemoItem } from "../../../components/MemoItem";
import type { QuotedMemo } from "../../../lib/quote";

const MemoDetail = () => {
  const memo = useData<QuotedMemo>();
  const config = useConfig();
  if (!memo) return null;

  config({
    description: memo.body.slice(0, 160),
  });

  return (
    <div className="article">
      <h1 className="sr-only">つぶやき</h1>
      <MemoItem memo={memo} />
      <a href="/" className="button">
        ほかのつぶやきを見る
      </a>
    </div>
  );
};

export default MemoDetail;
