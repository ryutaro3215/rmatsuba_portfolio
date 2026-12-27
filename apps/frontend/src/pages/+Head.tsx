import { usePageContext } from "vike-react/usePageContext";
import favicon from "../assets/favicon.png";
import { author, JsonLd, SITE_NAME, SITE_URL } from "../lib/seo";

export default function Head() {
  const { urlPathname, is404, abortStatusCode } = usePageContext();
  const isHome = urlPathname === "/";
  const isError = Boolean(is404 || abortStatusCode);
  const url = SITE_URL + (isHome ? "/" : urlPathname.replace(/\/$/, ""));
  const isDetail = /^\/(blogs|memos|bookstores)\/./.test(urlPathname);

  return (
    <>
      {isError ? (
        <meta name="robots" content="noindex" />
      ) : (
        <>
          <link rel="canonical" href={url} />
          <meta property="og:url" content={url} />
          <meta property="og:type" content={isDetail ? "article" : "website"} />
        </>
      )}
      <link rel="icon" href={favicon} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600;700&family=Noto+Sans+Mono&display=swap"
      />

      {/* サイト全体のデフォルト OG / Twitter */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={SITE_URL + favicon} />
      <meta property="og:locale" content="ja_JP" />
      <meta name="twitter:card" content="summary" />
      <meta name="author" content={author.name} />
      {isHome && (
        <JsonLd
          data={{
            "@type": "WebSite",
            name: SITE_NAME,
            url,
            inLanguage: "ja",
            author,
          }}
        />
      )}

      <script
        // biome-ignore lint: This code is intentionally written in a way that it can set the theme before React hydration to prevent a flash of incorrect theme.
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              try {
                var stored = localStorage.getItem('theme');
                var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                var theme = stored === 'light' || stored === 'dark'
                  ? stored
                  : (prefersDark ? 'dark' : 'light');
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            })();
          `,
        }}
      />
    </>
  );
}
