/**
 * Rakuten Ichiba Item Search API client — real packaged-product lookup.
 * (New Rakuten platform, API version 2026-04-01.)
 *
 * Solves the core need: "what brand / what does it look like" for a seasoning.
 * Returns a representative real product (photo + name + reference price + shop).
 *
 * Auth (all from .env.local):
 *   - RAKUTEN_APP_ID      Application ID (UUID) → query param `applicationId`   [required]
 *   - RAKUTEN_ACCESS_KEY  Access Key (pk_…)      → request header `accessKey`    [required]
 *   - RAKUTEN_REFERER     must EXACTLY match an entry in the app's
 *                         "Allowed websites" → request header `Referer`.
 *                         We call server-side, so we forge it; the domain need
 *                         not be real/owned/live, only match the registration.
 * Without app id + access key, callers should fall back to mock data.
 */
import type { ProductMatch } from "./types";

const ENDPOINT =
  "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260401";

/** 調味料 (seasonings) genre — keeps seasoning lookups on-topic. */
const GENRE_SEASONING = "100300";
/** Excluded at query level: gift/furusato/bulk noise. */
const NG_KEYWORD = "ふるさと納税 セット 詰め合わせ 業務用 まとめ買い";

/** formatVersion=2 → flat items. */
interface RakutenItemV2 {
  itemName: string;
  itemPrice: number;
  itemUrl: string;
  shopName?: string;
  mediumImageUrls?: string[];
  reviewAverage?: number;
  reviewCount?: number;
  itemCaption?: string;
  affiliateUrl?: string;
}

export function hasRakutenKey(): boolean {
  return Boolean(process.env.RAKUTEN_APP_ID && process.env.RAKUTEN_ACCESS_KEY);
}

function referer(): string {
  return process.env.RAKUTEN_REFERER || "https://moonya.dev/";
}

/**
 * Search a representative real product for an ingredient keyword.
 * `candidates` controls how many real options to return (for a "pick the one
 * you recognize" UI). Returns [] on missing creds / no result / error.
 */
export async function searchProducts(
  keyword: string,
  candidates = 1,
): Promise<ProductMatch[]> {
  const appId = process.env.RAKUTEN_APP_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  if (!appId || !accessKey) return [];

  // First constrain to the 調味料 genre; if that yields nothing, retry broader.
  const items =
    (await fetchItems(keyword, candidates, GENRE_SEASONING)) ??
    (await fetchItems(keyword, candidates, undefined));
  if (!items) return [];

  // prefer a normal single retail product over bulk / furusato / multipacks
  const isJunk = (name: string) =>
    /ふるさと納税|業務用|まとめ買い|セット|ケース|×\s*\d|\d+\s*本|\d+\s*個入|詰め合わせ/.test(
      name,
    );
  const ranked = [
    ...items.filter((i) => !isJunk(i.itemName)),
    ...items.filter((i) => isJunk(i.itemName)),
  ];

  // de-dupe near-identical listings (same product, different shops)
  const seen = new Set<string>();
  const unique = ranked.filter((i) => {
    const sig = cleanName(i.itemName).slice(0, 12);
    if (seen.has(sig)) return false;
    seen.add(sig);
    return true;
  });

  return unique.slice(0, candidates).map((item) => ({
    ingredientName: keyword,
    brand: guessBrand(item.itemName),
    productName: cleanName(item.itemName),
    janCode: null,
    imageUrl: upgradeImage(item.mediumImageUrls?.[0] ?? null),
    referencePriceYen: item.itemPrice ?? null,
    source: "rakuten",
    sourceUrl: item.itemUrl ?? null,
    shopName: item.shopName ?? null,
    reviewAverage: item.reviewAverage ?? null,
    reviewCount: item.reviewCount ?? null,
    caption: item.itemCaption
      ? item.itemCaption.replace(/\s+/g, " ").slice(0, 60)
      : null,
  }));
}

/** One Item Search call. Returns null on error/no-result (so caller can retry). */
async function fetchItems(
  keyword: string,
  candidates: number,
  genreId?: string,
): Promise<RakutenItemV2[] | null> {
  const appId = process.env.RAKUTEN_APP_ID!;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY!;
  const pool = Math.min(Math.max(candidates * 6, 12), 30);

  const params = new URLSearchParams({
    applicationId: appId,
    keyword,
    NGKeyword: NG_KEYWORD,
    hits: String(pool),
    imageFlag: "1", // only items with images
    availability: "1", // in stock
    sort: "standard", // relevance/popularity blend → on-topic items
    formatVersion: "2", // flat items, mediumImageUrls as string[]
  });
  if (genreId) params.set("genreId", genreId);

  const ref = referer();
  let origin: string;
  try {
    origin = new URL(ref).origin;
  } catch {
    origin = ref;
  }

  try {
    const res = await fetch(`${ENDPOINT}?${params}`, {
      headers: { accessKey, Referer: ref, Origin: origin },
      next: { revalidate: 60 * 60 }, // catalog is stable; cache 1h
    });
    if (!res.ok) return null;
    // Even with formatVersion=2 the top key is `Items` (capital) and items are
    // flat (no `.Item` wrapper); mediumImageUrls is a string[].
    const data: { Items?: RakutenItemV2[] } = await res.json();
    const items = data.Items ?? [];
    return items.length ? items : null;
  } catch {
    return null;
  }
}

/** Rakuten thumbnails come with a `?_ex=128x128` suffix; bump to a crisper size. */
function upgradeImage(url: string | null): string | null {
  if (!url) return null;
  return url.replace(/_ex=\d+x\d+/, "_ex=256x256");
}

/** Item names are noisy ("【送料無料】かどや 純正ごま油 200g ..."). Trim for display. */
function cleanName(name: string): string {
  return name
    .replace(/【[^】]*】/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

/** Best-effort brand guess: first token of the cleaned name. */
function guessBrand(name: string): string | null {
  const cleaned = cleanName(name);
  const first = cleaned.split(/[\s　]/)[0];
  return first && first.length <= 8 ? first : null;
}
