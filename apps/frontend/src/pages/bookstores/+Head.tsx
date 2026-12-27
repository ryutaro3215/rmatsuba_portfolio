import type { Bookstore } from "@mysite/shared";
import { useData } from "vike-react/useData";

/** 書店が1軒も登録されていないあいだは、空のページを検索に出さない */
export default function Head() {
  const { bookstores } = useData<{ bookstores: Bookstore[] }>();
  if (bookstores.length > 0) return null;
  return <meta name="robots" content="noindex" />;
}
