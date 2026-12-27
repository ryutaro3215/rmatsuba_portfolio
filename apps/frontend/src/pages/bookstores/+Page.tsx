import type { Bookstore } from "@mysite/shared";
import { useData } from "vike-react/useData";
import { BookstoreCard } from "../../components/BookstoreCard";

const Bookstores = () => {
  const { bookstores } = useData<{ bookstores: Bookstore[] }>();

  return (
    <div className="page-wide">
      <h1 className="page-title">訪れた書店</h1>
      <div className="store-grid">
        {bookstores.map((store) => (
          <BookstoreCard key={store.id} {...store} />
        ))}
      </div>
    </div>
  );
};

export default Bookstores;
