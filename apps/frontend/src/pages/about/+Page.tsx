import { Avatar } from "../../components/Profile";
import { techs } from "../../data/tech";

const techCategories = [
  { title: "言語", key: "Languages" },
  { title: "フレームワーク", key: "Frameworks / Libraries" },
  { title: "インフラ・環境", key: "Infrastructure / Environments" },
  { title: "ツール", key: "Tooling / Workflows" },
];

const About = () => {
  return (
    <div className="article text">
      <h1 className="page-title">自己紹介</h1>
      <div className="mb-8">
        <Avatar size={128} />
      </div>
      <p>
        松葉隆太郎です。東京理科大学経営学部経営学科を経て、早稲田大学大学院商学研究科の修士1年です。
      </p>
      <p>
        趣味は読書と書店巡り、Official髭男dism、美味しいものを食べること。好奇心が強く、気になったことを片端から調べてしまいます。
      </p>
      <p>
        このサイトは、自分の思考と学びを書き残す場所です。スピノザの「馬鹿にしたり嘆いたり疑ったりせずに、ただありのままを理解する」という言葉を大切にしています。
      </p>

      <h2 id="research" className="section-title">
        研究
      </h2>
      <p>専門は経営学、なかでも経営組織・経営管理・経営戦略論です。</p>
      <p>
        卒業研究では、個人内の多様性（イントラパーソナルダイバーシティ）と認知的柔軟性の関連を扱いました。大学院では、このテーマを発展させて研究しています。
      </p>

      <h2 id="coding" className="section-title">
        プログラミング
      </h2>
      <p>
        エンジニア養成機関の
        <a href="https://42tokyo.jp/" className="link">
          42 Tokyo
        </a>
        を卒業しました。完全初学者からC言語を通じてコンピュータサイエンスの基礎を学び、基本情報技術者試験にも合格しています。個人ではTypeScriptを中心としたWeb技術やRustを勉強しています。
      </p>
      <dl className="facts">
        {techCategories.map(({ title, key }) => (
          <div key={key} className="contents">
            <dt>{title}</dt>
            <dd>
              {techs
                .filter((tech) => tech.category === key)
                .map((tech) => tech.name)
                .join("、")}
            </dd>
          </div>
        ))}
      </dl>

      <h2 id="books" className="section-title">
        読書
      </h2>
      <p>
        読書にハマったのは大学に入ってから。気になった本を片っ端から買っては読んでいたら、4年で350冊くらいになっていました。よく読むのは経営学、歴史、思想・哲学、コンピュータサイエンス。新書が好きで、特に岩波新書と講談社現代新書をよく手に取ります。
      </p>
    </div>
  );
};

export default About;
