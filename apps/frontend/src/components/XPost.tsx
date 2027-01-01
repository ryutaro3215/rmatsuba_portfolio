import { useEffect, useState } from "react";
import { FaXTwitter } from "react-icons/fa6";
import { SITE_URL } from "../lib/seo";

type Props = { title: string; path: string };

/** 題名と URL を入れた X の投稿画面を開く。送るかどうかは X の画面で決める */
export function XPostLink({ title, path }: Props) {
  const text = encodeURIComponent(title);
  const url = encodeURIComponent(SITE_URL + path);
  return (
    <a
      href={`https://x.com/intent/tweet?text=${text}&url=${url}`}
      target="_blank"
      rel="noopener"
      className="button x-post"
    >
      <FaXTwitter aria-hidden="true" />
      Xに投稿
    </a>
  );
}

const INTERVAL_MS = 10_000;

/**
 * 公開した記事がサイトに出るのを待って、投稿のリンクを出す。
 * X は投稿されたときにページを読むので、早すぎるとカードが付かない
 */
export function XPostWhenLive({ title, path }: Props) {
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (live) return;
    const check = async () => {
      const res = await fetch(path, {
        method: "HEAD",
        cache: "no-store",
      }).catch(() => null);
      if (res?.ok) setLive(true);
    };
    const timer = setInterval(check, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [live, path]);

  return live ? (
    <>
      <p>サイトに出ました。</p>
      <XPostLink title={title} path={path} />
    </>
  ) : (
    <p className="meta">
      このまま待つと、サイトに出たあとに「Xに投稿」が表示されます。
    </p>
  );
}
