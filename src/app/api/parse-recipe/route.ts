import type { NextRequest } from "next/server";
import type { ParsedRecipe } from "@/lib/types";

/**
 * Step ① of the agent pipeline: recipe (URL or image) → structured ingredients.
 *
 * STUB: returns a fixed demo recipe so the end-to-end UI flow works. The real
 * implementation will:
 *   - URL:   fetch + parse the page (recipe sites often expose schema.org/Recipe
 *            JSON-LD) and fall back to an LLM extraction on the cleaned HTML.
 *   - image: send to a vision model and extract 材料/調味料.
 * Route handlers are not cached by default (good — every parse is request-time).
 */
export async function POST(request: NextRequest) {
  let url: string | undefined;
  try {
    ({ url } = await request.json());
  } catch {
    // no/invalid body → fall through to the demo response
  }

  // TODO(v1): real parse. For now return the okra/tomato/myoga demo recipe.
  const demo: ParsedRecipe = {
    title: "オクラとミニトマトの和え物",
    servings: "2人分",
    sourceUrl: url ?? null,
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

  return Response.json(demo);
}
