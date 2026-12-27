import { author, JsonLd } from "../../lib/seo";

export default function Head() {
  return <JsonLd data={{ "@type": "ProfilePage", mainEntity: author }} />;
}
