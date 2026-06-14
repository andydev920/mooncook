import type { NextRequest } from "next/server";
import { findNearbyStores } from "@/lib/overpass";

/**
 * Step ③ (location path): user coords → real nearby stores via OpenStreetMap.
 * Body: { lat: number, lng: number, radius?: number }
 * Returns: { stores: NearbyStore[] }  (empty if none/none-found → caller falls back to mock)
 */
export async function POST(request: NextRequest) {
  try {
    const { lat, lng, radius } = await request.json();
    if (typeof lat !== "number" || typeof lng !== "number") {
      return Response.json({ stores: [] });
    }
    const stores = await findNearbyStores(lat, lng, radius ?? 1000);
    return Response.json({ stores });
  } catch {
    return Response.json({ stores: [] });
  }
}
