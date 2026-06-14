/**
 * Mock data for the v1 frontend demo (no real APIs yet).
 * Drives the full flow visually: recipe → products → by-store shopping plan.
 * Recipe: オクラとミニトマトの和え物 (2人分) — matches the source screenshot.
 */
import type {
  Ingredient,
  NearbyStore,
  ParsedRecipe,
  ProductMatch,
  ShoppingPlan,
} from "./types";

/** Emoji shown as the produce avatar / product fallback thumbnail. */
export const INGREDIENT_EMOJI: Record<string, string> = {
  オクラ: "🥬",
  ミニトマト: "🍅",
  みょうが: "🌿",
  ごま油: "🫗",
  しょうゆ: "🍶",
  酢: "🍶",
  塩: "🧂",
  白いりごま: "⚪",
};

export const MOCK_RECIPE: ParsedRecipe = {
  title: "オクラとミニトマトの和え物",
  servings: "2人分",
  sourceUrl: "https://delishkitchen.tv/recipes/143536281731727629",
  ingredients: [
    { name: "オクラ", amount: "5本", kind: "produce" },
    { name: "ミニトマト", amount: "5個", kind: "produce" },
    { name: "みょうが", amount: "1本", kind: "produce" },
    { name: "ごま油", amount: "大さじ1", kind: "seasoning" },
    { name: "しょうゆ", amount: "小さじ1", kind: "seasoning" },
    { name: "酢", amount: "小さじ1", kind: "seasoning" },
    { name: "塩", amount: "適量", kind: "seasoning" },
    { name: "白いりごま", amount: "適量", kind: "seasoning" },
  ],
};

const STORE_GYOMU: NearbyStore = {
  placeId: "mock-gyomu",
  name: "業務スーパー 中目黒店",
  storeType: "supermarket",
  lat: 35.644,
  lng: 139.699,
  distanceMeters: 340,
  address: "東京都目黒区",
};

const STORE_SEVEN: NearbyStore = {
  placeId: "mock-seven",
  name: "セブン-イレブン",
  storeType: "convenience",
  lat: 35.646,
  lng: 139.7,
  distanceMeters: 120,
  address: "東京都目黒区",
};

export const MOCK_STORES: NearbyStore[] = [STORE_SEVEN, STORE_GYOMU];

/** ingredient name → matched product (seasonings get EC SKUs; produce gets an estimate). */
const PRODUCT: Record<string, ProductMatch> = {
  ごま油: {
    ingredientName: "ごま油",
    brand: "かどや",
    productName: "純正ごま油 200g",
    janCode: "4901005412019",
    imageUrl: null,
    referencePriceYen: 321,
    source: "rakuten",
    sourceUrl: null,
  },
  白いりごま: {
    ingredientName: "白いりごま",
    brand: "真誠",
    productName: "いりごま 白 60g",
    janCode: null,
    imageUrl: null,
    referencePriceYen: 192,
    source: "rakuten",
    sourceUrl: null,
  },
  しょうゆ: {
    ingredientName: "しょうゆ",
    brand: "キッコーマン",
    productName: "濃口しょうゆ 1L",
    janCode: "4901515112119",
    imageUrl: null,
    referencePriceYen: 298,
    source: "yahoo",
    sourceUrl: null,
  },
  酢: {
    ingredientName: "酢",
    brand: "ミツカン",
    productName: "穀物酢 500ml",
    janCode: null,
    imageUrl: null,
    referencePriceYen: 158,
    source: "yahoo",
    sourceUrl: null,
  },
  塩: {
    ingredientName: "塩",
    brand: "伯方塩業",
    productName: "伯方の塩 240g",
    janCode: null,
    imageUrl: null,
    referencePriceYen: 138,
    source: "yahoo",
    sourceUrl: null,
  },
  // produce → rough reference estimate (no brand/SKU)
  オクラ: estimate("オクラ", 150),
  ミニトマト: estimate("ミニトマト", 298),
  みょうが: estimate("みょうが", 98),
};

function estimate(name: string, yen: number): ProductMatch {
  return {
    ingredientName: name,
    brand: null,
    productName: name,
    janCode: null,
    imageUrl: null,
    referencePriceYen: yen,
    source: "estimate",
    sourceUrl: null,
  };
}

/** Which store each ingredient is assigned to in the demo plan. */
const ASSIGNMENT: Record<string, NearbyStore> = {
  オクラ: STORE_GYOMU,
  ミニトマト: STORE_GYOMU,
  みょうが: STORE_GYOMU,
  ごま油: STORE_GYOMU,
  白いりごま: STORE_GYOMU,
  しょうゆ: STORE_SEVEN,
  酢: STORE_SEVEN,
  塩: STORE_SEVEN,
};

/** Mock product matches, keyed by ingredient name (fallback when no real API key). */
export const MOCK_PRODUCTS: Record<string, ProductMatch> = PRODUCT;

/**
 * Build the by-store shopping plan from a parsed recipe (step ④).
 * `products` injects candidate lists (e.g. Rakuten) per ingredient; falls back
 * to a single mock product. The first candidate is the default selection.
 */
export function buildStorePlan(
  recipe: ParsedRecipe,
  products: Record<string, ProductMatch[]> = {},
  primaryStore?: NearbyStore,
): ShoppingPlan[] {
  const toItem = (ingredient: ParsedRecipe["ingredients"][number]) => {
    const mock = PRODUCT[ingredient.name];
    const candidates = products[ingredient.name] ?? (mock ? [mock] : []);
    return { ingredient, product: candidates[0] ?? null, candidates };
  };
  const sumItems = (items: ShoppingPlan["items"]) =>
    items.reduce((s, it) => s + (it.product?.referencePriceYen ?? 0), 0);

  // Real store known → one honest group: "go to this store, buy everything"
  // (we can't know exact shelf stock, so we don't split items across stores).
  if (primaryStore) {
    const items = recipe.ingredients.map(toItem);
    return [{ store: primaryStore, items, estimatedTotalYen: sumItems(items) }];
  }

  // Demo fallback: mock multi-store split.
  const byStore = new Map<string, ShoppingPlan>();
  for (const ingredient of recipe.ingredients) {
    const store = ASSIGNMENT[ingredient.name] ?? STORE_GYOMU;
    let plan = byStore.get(store.placeId);
    if (!plan) {
      plan = { store, items: [], estimatedTotalYen: 0 };
      byStore.set(store.placeId, plan);
    }
    plan.items.push(toItem(ingredient));
  }

  for (const plan of byStore.values()) {
    plan.estimatedTotalYen = plan.items.reduce(
      (sum, it) => sum + (it.product?.referencePriceYen ?? 0),
      0,
    );
  }

  // nearest store first
  return [...byStore.values()].sort(
    (a, b) => (a.store.distanceMeters ?? 0) - (b.store.distanceMeters ?? 0),
  );
}

export function ingredientEmoji(name: string): string {
  return INGREDIENT_EMOJI[name] ?? "🛒";
}

export type { Ingredient };
