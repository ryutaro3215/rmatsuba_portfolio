import { FaGithub } from "react-icons/fa6";
import { FiMail } from "react-icons/fi";
import avatarImg from "../assets/avatar.png";

export function Avatar({ size }: { size: number }) {
  return (
    <img src={avatarImg} alt="" width={size} height={size} className="avatar" />
  );
}

export function SocialLinks() {
  return (
    <div className="social">
      <a href="https://github.com/ryutaro3215" aria-label="GitHub">
        <FaGithub aria-hidden="true" />
      </a>
      <a href="mailto:mrworks15@icloud.com" aria-label="メール">
        <FiMail aria-hidden="true" />
      </a>
    </div>
  );
}

/** 記事の最後に置く書き手の紹介 */
export function AuthorCard() {
  return (
    <aside className="author-card">
      <Avatar size={64} />
      <div>
        <a href="/about" className="author-name">
          松葉隆太郎
        </a>
        <p>
          大学院で経営組織と多様性を研究しています。学んだことと、考えたことを書いています。
        </p>
        <SocialLinks />
      </div>
    </aside>
  );
}
