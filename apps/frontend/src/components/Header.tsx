import { usePageContext } from "vike-react/usePageContext";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { to: "/blogs", label: "ブログ一覧" },
  { to: "/about", label: "自己紹介" },
];

export function Header() {
  const { pathname } = usePageContext().urlParsed;
  const isCurrent = (to: string) =>
    pathname === to || pathname.startsWith(`${to}/`);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a href="/" className="site-name">
          rmatsuba-blog
        </a>
        <nav className="site-nav" aria-label="メインメニュー">
          {navItems.map((item) => (
            <a
              key={item.to}
              href={item.to}
              aria-current={isCurrent(item.to) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
