import type { NextRequest } from "next/server";
import type { Ingredient, ProductMatch } from "@/lib/types";
import { searchProducts, hasRakutenKey } from "@/lib/rakuten";
import { MOCK_PRODUCTS } from "@/lib/mock";

/**
 * Step ③ (seasoning path): ingredient → a real packaged product
 * (brand + photo + reference price) via Rakuten, with mock fallback.
 *
 * Body: { ingredients: Ingredient[] }
 * Returns: { products: Record<name, ProductMatch>, source: "rakuten" | "mock" }
 */
export async function POST(request: NextRequest) {
  let ingredients: Ingredient[] = [];
  try {
    ({ ingredients = [] } = await request.json());
  } catch {
    /* empty body → empty result */
  }

  const useReal = hasRakutenKey();
  // candidates per ingredient — seasonings get up to 3 real options to pick from
  const products: Record<string, ProductMatch[]> = {};
  const mockFor = (name: string) => {
    const m = MOCK_PRODUCTS[name];
    if (m) products[name] = [m];
  };

  // produce: estimate only (no API call)
  for (const ing of ingredients.filter((i) => i.kind !== "seasoning")) {
    mockFor(ing.name);
  }

  // seasonings: real lookup, SEQUENTIAL to respect Rakuten's ~1 req/sec limit.
  // (cached for 1h, so repeat runs are instant and never rate-limited.)
  const seasonings = ingredients.filter((i) => i.kind === "seasoning");
  for (let i = 0; i < seasonings.length; i++) {
    const ing = seasonings[i];
    if (useReal) {
      const matches = await searchProducts(ing.name, 3);
      if (matches.length) products[ing.name] = matches;
      else mockFor(ing.name);
      if (i < seasonings.length - 1) await sleep(1000);
    } else {
      mockFor(ing.name);
    }
  }

  return Response.json({ products, source: useReal ? "rakuten" : "mock" });
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
