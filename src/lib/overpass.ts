/**
 * Nearby store lookup via OpenStreetMap Overpass API — free, no key, no billing.
 * Finds supermarkets / convenience stores / drugstores around a coordinate.
 */
import type { NearbyStore } from "./types";

// Overpass mirrors — tried in order; a busy/blocking instance falls through.
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Overpass asks every client to identify itself with a User-Agent.
const USER_AGENT =
  "Mooncook/0.1 (recipe shopping assistant; contact prj@3plusx.jp)";

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function storeType(tags: Record<string, string>): NearbyStore["storeType"] {
  const shop = tags.shop;
  if (shop === "supermarket") return "supermarket";
  if (shop === "convenience") return "convenience";
  if (shop === "chemist" || tags.amenity === "pharmacy") return "drugstore";
  return "other";
}

/** Haversine distance in meters. */
function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/**
 * Find nearby grocery-ish stores. Returns nearest-first, named only.
 * @param radius meters (default 1000)
 */
export async function findNearbyStores(
  lat: number,
  lng: number,
  radius = 1000,
): Promise<NearbyStore[]> {
  const query = `
    [out:json][timeout:25];
    (
      node[shop=supermarket](around:${radius},${lat},${lng});
      node[shop=convenience](around:${radius},${lat},${lng});
      node[shop=chemist](around:${radius},${lat},${lng});
    );
    out body 60;
  `;

  let elements: OverpassElement[] | null = null;
  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
        body: `data=${encodeURIComponent(query)}`,
        next: { revalidate: 60 * 30 },
      });
      if (!res.ok) continue;
      const data: { elements?: OverpassElement[] } = await res.json();
      elements = data.elements ?? [];
      break;
    } catch {
      // try next mirror
    }
  }
  if (elements === null) return [];

  const stores = elements
    .map((el): NearbyStore | null => {
      const elat = el.lat ?? el.center?.lat;
      const elng = el.lon ?? el.center?.lon;
      const name = el.tags?.name;
      if (elat == null || elng == null || !name) return null;
      return {
        placeId: `osm-${el.id}`,
        name,
        storeType: storeType(el.tags ?? {}),
        lat: elat,
        lng: elng,
        distanceMeters: distanceMeters({ lat, lng }, { lat: elat, lng: elng }),
        address: el.tags?.["addr:full"] ?? null,
      };
    })
    .filter((s): s is NearbyStore => s !== null)
    .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));

  return stores;
}
