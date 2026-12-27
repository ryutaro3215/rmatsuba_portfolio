import type { Bookstore } from "@mysite/shared";
import { useData } from "vike-react/useData";

const BookstoreDetail = () => {
  const store = useData<Bookstore>();
  if (!store) return null;

  return (
    <div className="article">
      <h1 className="page-title">{store.name}</h1>
      <div className="mb-8 grid gap-4">
        {store.images.map((img, i) => (
          <img
            key={img.url}
            src={img.url}
            alt={`${store.name}の写真 ${i + 1}`}
            loading={i === 0 ? "eager" : "lazy"}
            className="photo"
          />
        ))}
      </div>
      <dl className="facts">
        <dt>住所</dt>
        <dd>{store.address}</dd>
        <dt>最寄り駅</dt>
        <dd>{store.nearestStation}</dd>
        <dt>種別</dt>
        <dd>{store.type}</dd>
        <dt>おすすめ度</dt>
        <dd>5段階中 {store.rating}</dd>
      </dl>
      <p className="memo-body mb-8">{store.features}</p>
      {store.mapUrl && (
        <iframe
          src={store.mapUrl}
          title={`${store.name}の地図`}
          width="100%"
          height="360"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}
    </div>
  );
};

export default BookstoreDetail;
