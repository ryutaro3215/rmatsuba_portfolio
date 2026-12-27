import type { Bookstore } from "@mysite/shared";
import { useData } from "vike-react/useData";
import { JsonLd, SITE_URL } from "../../../lib/seo";

export default function Head() {
  const store = useData<Bookstore>();
  if (!store) return null;

  const description = store.features.slice(0, 120);
  const image = store.images[0]?.url;

  return (
    <>
      <meta name="description" content={description} />
      <meta property="og:description" content={description} />
      {image && <meta property="og:image" content={image} />}
      <JsonLd
        data={{
          "@type": "BookStore",
          name: store.name,
          description,
          url: `${SITE_URL}/bookstores/${store.id}`,
          image,
          address: {
            "@type": "PostalAddress",
            addressCountry: "JP",
            addressRegion: store.prefecture,
            streetAddress: store.address,
          },
        }}
      />
    </>
  );
}
