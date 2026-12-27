import type { Bookstore, Memo } from "@mysite/shared";
import { createClient } from "microcms-js-sdk";
import type { MicroCMSArticle } from "./article";
import type { MicroCMSBookNote } from "./bookNote";

function getClient() {
  return createClient({
    serviceDomain: import.meta.env.VITE_MICROCMS_SERVICE_DOMAIN ?? "",
    apiKey: import.meta.env.VITE_MICROCMS_API_KEY ?? "",
  });
}

type MicroCMSBookstore = {
  id: string;
  name: string;
  address: string;
  prefecture?: string[];
  nearestStation: string;
  type?: string[];
  features: string;
  rating?: string[];
  images?: { url: string }[];
  mapUrl: string;
};

function normalizeBookstore(raw: MicroCMSBookstore): Bookstore {
  return {
    id: raw.id,
    name: raw.name,
    address: raw.address,
    prefecture: raw.prefecture?.[0] ?? "",
    nearestStation: raw.nearestStation,
    type: (raw.type?.[0] ?? "新本屋") as Bookstore["type"],
    features: raw.features,
    rating: raw.rating?.[0] ? Number(raw.rating[0]) : 3,
    images: raw.images ?? [],
    mapUrl: raw.mapUrl ?? "",
  };
}

export async function getAllBookstores(): Promise<Bookstore[]> {
  return (await fetchAll<MicroCMSBookstore>("bookstores")).map(
    normalizeBookstore,
  );
}

export async function getBookstoreById(id: string): Promise<Bookstore> {
  const raw = await getClient().getListDetail<MicroCMSBookstore>({
    endpoint: "bookstores",
    contentId: id,
  });
  return normalizeBookstore(raw);
}

// --- Memos（つぶやき） ---

type MicroCMSMemo = {
  id: string;
  body: string;
  publishedAt?: string;
  createdAt: string;
};

function normalizeMemo(raw: MicroCMSMemo): Memo {
  return {
    id: raw.id,
    body: raw.body,
    publishedAt: raw.publishedAt ?? raw.createdAt,
  };
}

/** API の全件を取る */
async function fetchAll<T>(endpoint: string): Promise<T[]> {
  const limit = 100;
  let offset = 0;
  const allContents: T[] = [];

  while (true) {
    let res: { contents: T[]; totalCount: number };
    try {
      res = await getClient().getList<T>({
        endpoint,
        queries: { limit, offset, orders: "-publishedAt" },
      });
    } catch (e) {
      // API がない間だけ空として扱う。それ以外の失敗は、書いたものが
      // 消えたまま公開されないようにビルドごと止める。
      if (e instanceof Error && /status: 404/.test(e.message)) {
        console.warn(
          `microCMS に ${endpoint} API がないため、0件として扱います。`,
        );
        return [];
      }
      throw e;
    }
    allContents.push(...res.contents);
    if (offset + limit >= res.totalCount) break;
    offset += limit;
  }

  return allContents;
}

/** 複数のページから呼ばれるので、ビルド中は取得結果を使い回す */
export function cachedInBuild<T>(load: () => Promise<T>): () => Promise<T> {
  let cache: Promise<T> | undefined;
  return () => {
    if (!import.meta.env.PROD) return load();
    cache ??= load();
    return cache;
  };
}

export const getAllMemos = cachedInBuild(async () =>
  (await fetchAll<MicroCMSMemo>("memos")).map(normalizeMemo),
);

// --- Articles（長い記事） ---

export const getAllArticles = cachedInBuild(() =>
  fetchAll<MicroCMSArticle>("articles"),
);

// --- Book notes（本の記事） ---

export const getAllBookNotes = cachedInBuild(() =>
  fetchAll<MicroCMSBookNote>("book-notes"),
);
