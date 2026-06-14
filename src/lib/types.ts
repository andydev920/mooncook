/**
 * Mooncook domain types — the contract that flows through the agent pipeline:
 *   recipe parse → normalize/classify → resolve (product / store) → aggregate
 *
 * Japan-only product. Names/units are Japanese (材料・調味料・本・個・大さじ…).
 */

/** Whether an item is fresh produce or a packaged/branded good. */
export type IngredientKind = "produce" | "seasoning";

/** One line item extracted from a recipe (step ①). */
export interface Ingredient {
  /** As written on the recipe, e.g. "オクラ", "ごま油". */
  name: string;
  /** Amount as written, e.g. "5本", "大さじ1", "適量". null when unspecified. */
  amount: string | null;
  /** produce vs seasoning — drives which resolver runs (step ②). */
  kind: IngredientKind;
  /** Normalized canonical name for lookup, e.g. "ごま油" → "ごま油(sesame oil)". */
  canonical?: string;
}

/** Structured recipe after parsing (step ①). */
export interface ParsedRecipe {
  title: string | null;
  servings: string | null; // e.g. "2人分"
  sourceUrl: string | null;
  ingredients: Ingredient[];
}

/**
 * A concrete purchasable product matched to an ingredient (step ③, seasoning path).
 * Sourced from EC catalog APIs (楽天 / Yahoo!ショッピング / Amazon), so price is a
 * *reference* (online) price, not a verified in-store shelf price.
 */
export interface ProductMatch {
  ingredientName: string;
  brand: string | null;
  productName: string;
  janCode: string | null; // Japanese barcode, when known
  imageUrl: string | null;
  referencePriceYen: number | null;
  source: "rakuten" | "yahoo" | "amazon" | "estimate";
  sourceUrl: string | null;
  /** Extra detail for the "what should I buy / what does it look like" card. */
  shopName?: string | null;
  reviewAverage?: number | null; // 0–5
  reviewCount?: number | null;
  caption?: string | null; // short product description
}

/** A nearby retail location (step ③, location path — Google Maps Places). */
export interface NearbyStore {
  placeId: string;
  name: string;
  storeType: "supermarket" | "convenience" | "drugstore" | "other";
  lat: number;
  lng: number;
  distanceMeters: number | null;
  address: string | null;
}

/** One purchasable line in a store plan. */
export interface ShoppingItem {
  ingredient: Ingredient;
  /** The default / currently-chosen product (candidates[0]). null for unmatched. */
  product: ProductMatch | null;
  /** Real product options for the user to pick from (seasonings). */
  candidates?: ProductMatch[];
}

/** Final per-store shopping plan (step ④). */
export interface ShoppingPlan {
  store: NearbyStore;
  items: ShoppingItem[];
  estimatedTotalYen: number | null;
}

/** User location passed from the browser (Geolocation API). */
export interface UserLocation {
  lat: number;
  lng: number;
}
