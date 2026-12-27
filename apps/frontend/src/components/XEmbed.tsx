import { type ReactNode, useEffect, useRef, useState } from "react";

type Widgets = {
  createTweet: (
    id: string,
    target: HTMLElement,
    options: Record<string, string | boolean>,
  ) => Promise<HTMLElement | undefined>;
};

let loading: Promise<Widgets> | undefined;

/** X 公式の埋め込みプログラム。1ページで1回だけ読み込む */
function loadWidgets(): Promise<Widgets> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://platform.x.com/widgets.js";
    script.async = true;
    script.onload = () => {
      const { twttr } = window as unknown as {
        twttr?: { ready: (done: (api: { widgets: Widgets }) => void) => void };
      };
      if (twttr) twttr.ready(({ widgets }) => resolve(widgets));
      else reject(new Error("X の埋め込みを使えません"));
    };
    script.onerror = () => reject(new Error("X の埋め込みを読めません"));
    document.head.append(script);
  });
  return loading;
}

/**
 * 画像や動画のある X の投稿。画像は鍵なしではビルド時に取れないので、
 * 画面に近づいたら公式の埋め込みに替える。出せない間は children を見せる
 */
export function XEmbed({ id, children }: { id: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const box = target.current;
    if (!root.current || !box) return;
    let active = true;

    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const widgets = await loadWidgets();
          if (!active) return;
          const embed = await widgets.createTweet(id, box, {
            theme:
              document.documentElement.dataset.theme === "light"
                ? "light"
                : "dark",
            lang: "ja",
            dnt: true,
            conversation: "none",
          });
          if (active && embed) setShown(true);
        } catch {
          // 広告ブロックなどで読めないときは、文字のカードのままにする
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(root.current);
    return () => {
      active = false;
      observer.disconnect();
      box.replaceChildren();
    };
  }, [id]);

  return (
    <div ref={root}>
      {!shown && children}
      <div ref={target} className={shown ? "x-embed" : "x-embed-loading"} />
    </div>
  );
}
