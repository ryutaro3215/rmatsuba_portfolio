import type { Bookstore } from "@mysite/shared";

export const BookstoreCard = (data: Bookstore) => (
  <a href={`/bookstores/${data.id}`}>
    {data.images[0] && (
      <img src={data.images[0].url} alt="" loading="lazy" className="photo" />
    )}
    <p className="card-title">{data.name}</p>
    <p className="meta">
      {data.prefecture}・{data.type}
    </p>
  </a>
);
