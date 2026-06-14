"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Card, Checkbox, Tag } from "antd";
import type {
  NearbyStore,
  ProductMatch,
  ShoppingItem,
  ShoppingPlan,
  UserLocation,
} from "@/lib/types";
import { ingredientEmoji } from "@/lib/mock";

const storeIcon: Record<ShoppingPlan["store"]["storeType"], string> = {
  supermarket: "🏬",
  convenience: "🏪",
  drugstore: "💊",
  other: "🛒",
};

function yen(n: number | null): string {
  return n == null ? "—" : `¥${n.toLocaleString("ja-JP")}`;
}

/** Keyboard activation (Enter/Space) for the div-based interactive rows, so
 *  desktop keyboard / screen-reader users can operate them like buttons. */
function keyActivate(fn: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };
}

export function StorePlan({
  plans,
  stores = [],
  center,
}: {
  plans: ShoppingPlan[];
  stores?: NearbyStore[];
  center?: UserLocation;
}) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  // which candidate index is chosen per item key (default 0)
  const [selected, setSelected] = useState<Record<string, number>>({});

  const toggle = (key: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

  const select = (key: string, idx: number) =>
    setSelected((prev) => ({ ...prev, [key]: idx }));

  const itemKey = (storeId: string, it: ShoppingItem) =>
    `${storeId}:${it.ingredient.name}`;

  // the currently-chosen product for an item (candidate selection)
  const chosen = (storeId: string, it: ShoppingItem) => {
    const idx = selected[itemKey(storeId, it)] ?? 0;
    return it.candidates?.[idx] ?? it.product;
  };

  const { grandTotal, remaining, storeCount } = useMemo(() => {
    let total = 0;
    let rem = 0;
    for (const plan of plans) {
      for (const it of plan.items) {
        const key = itemKey(plan.store.placeId, it);
        const idx = selected[key] ?? 0;
        const price =
          (it.candidates?.[idx] ?? it.product)?.referencePriceYen ?? 0;
        total += price;
        if (!checked.has(key)) rem += price;
      }
    }
    return { grandTotal: total, remaining: rem, storeCount: plans.length };
  }, [plans, checked, selected]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <p
        style={{
          margin: 0,
          fontSize: 16,
          fontWeight: 700,
          color: "var(--ink)",
        }}
      >
        お店ごとのお買い物リスト
      </p>
      {plans.map((plan) => {
        const subtotal = plan.items.reduce(
          (s, it) =>
            s + (chosen(plan.store.placeId, it)?.referencePriceYen ?? 0),
          0,
        );
        const hasEstimate = plan.items.some(
          (it) => chosen(plan.store.placeId, it)?.source === "estimate",
        );
        return (
          <Card
            key={plan.store.placeId}
            styles={{ body: { padding: 0 } }}
            style={{
              borderRadius: 16,
              borderColor: "var(--hairline)",
              overflow: "hidden",
              background: "var(--surface)",
            }}
          >
            {/* store header bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                background: "var(--accent-tint)",
              }}
            >
              <span style={{ fontSize: 18 }}>
                {storeIcon[plan.store.storeType]}
              </span>
              <span
                style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}
              >
                {plan.store.name}
              </span>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: 12,
                  color: "var(--ink-muted)",
                }}
                className="tabular"
              >
                {plan.store.distanceMeters != null
                  ? `${plan.store.distanceMeters}m · 徒歩${Math.max(
                      1,
                      Math.round(plan.store.distanceMeters / 80),
                    )}分`
                  : ""}
              </span>
            </div>

            {/* items */}
            <div>
              {plan.items.map((it) => {
                const key = itemKey(plan.store.placeId, it);
                return (
                  <ItemRow
                    key={key}
                    item={it}
                    selectedIndex={selected[key] ?? 0}
                    done={checked.has(key)}
                    onToggle={() => toggle(key)}
                    onSelect={(i) => select(key, i)}
                  />
                );
              })}
            </div>

            {/* subtotal */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 14px",
                borderTop: "1px solid var(--hairline)",
                background: "var(--surface-sunken)",
              }}
            >
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                小計
              </span>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: 16,
                  fontWeight: 700,
                  color: "var(--ink)",
                }}
                className="tabular"
              >
                {yen(subtotal)}
                {hasEstimate ? "〜" : ""}
              </span>
            </div>
          </Card>
        );
      })}
      {/* nearby stores + real OSM map */}
      <NearbyStores stores={stores} center={center} />

      {/* overall total */}
      <Card
        styles={{ body: { padding: "14px 16px" } }}
        style={{
          borderRadius: 16,
          borderColor: "var(--accent)",
          background: "var(--accent-tint)",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
            合計目安
          </span>
          <Tag
            variant="filled"
            style={{
              background: "var(--surface)",
              color: "var(--ink-muted)",
              fontSize: 11,
              margin: 0,
            }}
          >
            {storeCount}店
          </Tag>
          <span
            style={{
              marginLeft: "auto",
              fontSize: 22,
              fontWeight: 800,
              color: "var(--accent)",
            }}
            className="tabular"
          >
            {yen(remaining)}
            <span style={{ fontSize: 13, fontWeight: 500 }}>〜</span>
          </span>
        </div>
        {remaining !== grandTotal && (
          <div
            style={{
              marginTop: 4,
              fontSize: 12,
              color: "var(--ink-muted)",
              textAlign: "right",
            }}
            className="tabular"
          >
            全{yen(grandTotal)} のうち購入済みを除く
          </div>
        )}
        <div style={{ marginTop: 6, fontSize: 11, color: "var(--ink-muted)" }}>
          ※価格は楽天の参考価格です。実際の店頭価格と異なる場合があります。
        </div>
      </Card>
    </div>
  );
}

type Item = ShoppingItem;

/**
 * One ingredient row.
 *
 * Seasonings with real (Rakuten) matches render as a *brand list*: every
 * candidate brand is laid out and selectable, so the user picks the brand they
 * recognize first. 楽天 is demoted to a small per-brand "参考価" reference link —
 * not the primary action. Where to physically buy lives in the nearby-stores
 * map below (no per-store product link exists for JP supermarkets today).
 *
 * Produce / estimate-only items keep the compact single row.
 */
function ItemRow({
  item,
  selectedIndex,
  done,
  onToggle,
  onSelect,
}: {
  item: Item;
  selectedIndex: number;
  done: boolean;
  onToggle: () => void;
  onSelect: (index: number) => void;
}) {
  const { ingredient } = item;
  const list = item.candidates?.length
    ? item.candidates
    : item.product
      ? [item.product]
      : [];
  // brand-list mode: a seasoning with real Rakuten options to choose between
  const brandList =
    ingredient.kind === "seasoning" && list[0]?.source === "rakuten";

  if (!brandList) {
    return (
      <SimpleRow
        item={item}
        product={list[selectedIndex] ?? item.product}
        done={done}
        onToggle={onToggle}
      />
    );
  }

  return (
    <div style={{ borderTop: "1px solid var(--hairline)" }}>
      {/* ingredient header — tap to mark as purchased */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={done}
        onClick={onToggle}
        onKeyDown={keyActivate(onToggle)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px 6px",
          cursor: "pointer",
        }}
      >
        <Checkbox checked={done} />
        <span style={{ fontSize: 16, width: 22, textAlign: "center" }}>
          {ingredientEmoji(ingredient.name)}
        </span>
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "var(--ink)",
            textDecoration: done ? "line-through" : "none",
          }}
        >
          {ingredient.name}
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 12,
            color: "var(--ink-muted)",
          }}
          className="tabular"
        >
          用量 {ingredient.amount ?? "適量"}
        </span>
      </div>

      {/* brand candidates — pick the one you recognize */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          padding: "0 14px 12px 46px",
          opacity: done ? 0.5 : 1,
          filter: done ? "grayscale(1)" : "none",
          transition: "opacity .15s ease",
        }}
      >
        {list.map((c, i) => (
          <BrandOption
            key={i}
            product={c}
            selected={i === selectedIndex}
            onPick={() => onSelect(i)}
          />
        ))}
      </div>
    </div>
  );
}

/** One selectable brand candidate. 楽天 link is a small secondary reference. */
function BrandOption({
  product,
  selected,
  onPick,
}: {
  product: ProductMatch;
  selected: boolean;
  onPick: () => void;
}) {
  const hasPhoto = Boolean(product.imageUrl);
  return (
    <div
      role="radio"
      tabIndex={0}
      aria-checked={selected}
      aria-label={product.productName}
      onClick={(e) => {
        e.stopPropagation();
        onPick();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onPick();
        }
      }}
      style={{
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
        padding: 8,
        borderRadius: 12,
        border: `1px solid ${selected ? "var(--accent)" : "var(--hairline)"}`,
        background: selected ? "var(--accent-tint)" : "var(--surface)",
        cursor: "pointer",
        transition: "border-color .12s ease, background .12s ease",
      }}
    >
      {/* radio indicator */}
      <span
        style={{
          width: 18,
          height: 18,
          flexShrink: 0,
          marginTop: 22,
          borderRadius: 999,
          border: `2px solid ${selected ? "var(--accent)" : "var(--hairline)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {selected ? (
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: "var(--accent)",
            }}
          />
        ) : null}
      </span>

      {/* thumbnail */}
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 10,
          flexShrink: 0,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: hasPhoto ? "1px solid var(--hairline)" : "none",
          background: hasPhoto ? "var(--surface)" : "var(--seasoning-tint)",
        }}
      >
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl!}
            alt={product.productName}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        ) : (
          <span style={{ fontSize: 22 }}>🧂</span>
        )}
      </div>

      {/* brand details */}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontSize: 13,
            lineHeight: 1.35,
            color: "var(--ink)",
            fontWeight: selected ? 600 : 400,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {product.productName}
        </div>

        <div
          style={{
            marginTop: 2,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            fontSize: 11,
            color: "var(--ink-muted)",
          }}
        >
          {product.reviewCount ? (
            <span className="tabular" style={{ color: "var(--seasoning)" }}>
              ★ {product.reviewAverage?.toFixed(2)}（{product.reviewCount}件）
            </span>
          ) : null}
          {product.shopName ? (
            <span
              style={{
                maxWidth: 140,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              🏬 {product.shopName}
            </span>
          ) : null}
        </div>

        {product.sourceUrl ? (
          <a
            href={product.sourceUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              display: "inline-block",
              marginTop: 4,
              fontSize: 11,
              color: "var(--ink-muted)",
              textDecoration: "underline",
            }}
          >
            楽天で参考価を見る ↗
          </a>
        ) : null}
      </div>

      {/* price */}
      <div style={{ flexShrink: 0, marginTop: 18 }}>
        {product.referencePriceYen != null ? (
          <Tag
            variant="filled"
            className="tabular"
            style={{
              margin: 0,
              fontSize: 14,
              fontWeight: 700,
              color: "var(--price)",
              background: "var(--price-bg)",
            }}
          >
            {yen(product.referencePriceYen)}
          </Tag>
        ) : (
          <span style={{ fontSize: 11, color: "var(--ink-muted)" }}>
            価格未定
          </span>
        )}
      </div>
    </div>
  );
}

/** Compact single row — produce and estimate-only items. */
function SimpleRow({
  item,
  product,
  done,
  onToggle,
}: {
  item: Item;
  product: ProductMatch | null | undefined;
  done: boolean;
  onToggle: () => void;
}) {
  const { ingredient } = item;
  const isSeasoning = ingredient.kind === "seasoning";
  const hasPhoto = Boolean(product?.imageUrl);

  return (
    <div style={{ borderTop: "1px solid var(--hairline)" }}>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={done}
        onClick={onToggle}
        onKeyDown={keyActivate(onToggle)}
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          padding: "10px 14px",
          cursor: "pointer",
          opacity: done ? 0.5 : 1,
          transition: "opacity .15s ease",
        }}
      >
        <Checkbox checked={done} />

        {/* thumbnail */}
        <div
          style={{
            width: isSeasoning ? 48 : 32,
            height: isSeasoning ? 48 : 32,
            borderRadius: isSeasoning ? 12 : 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: isSeasoning ? 24 : 18,
            flexShrink: 0,
            overflow: "hidden",
            border: hasPhoto ? "1px solid var(--hairline)" : "none",
            background: hasPhoto
              ? "var(--surface)"
              : isSeasoning
                ? "var(--seasoning-tint)"
                : "var(--produce-tint)",
            filter: done ? "grayscale(1)" : "none",
          }}
        >
          {hasPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product!.imageUrl!}
              alt={product!.productName}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : (
            ingredientEmoji(ingredient.name)
          )}
        </div>

        {/* details */}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 14,
              lineHeight: 1.35,
              color: "var(--ink)",
              textDecoration: done ? "line-through" : "none",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {isSeasoning && product ? product.productName : ingredient.name}
          </div>
          <div
            style={{
              marginTop: 2,
              fontSize: 12,
              color: "var(--ink-muted)",
            }}
            className="tabular"
          >
            用量 {ingredient.amount ?? "適量"}
            {product?.source === "estimate" ? " · 目安" : ""}
          </div>
        </div>

        {/* price */}
        <div style={{ flexShrink: 0 }}>
          {product?.referencePriceYen != null ? (
            <Tag
              variant="filled"
              className="tabular"
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 700,
                color: "var(--price)",
                background: "var(--price-bg)",
              }}
            >
              {yen(product.referencePriceYen)}
            </Tag>
          ) : (
            <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
              価格未定
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** OpenStreetMap embed centered on the user with a marker (free, no key). */
function osmEmbed(c: UserLocation): string {
  const d = 0.005; // ~500m half-span
  const bbox = `${c.lng - d},${c.lat - d},${c.lng + d},${c.lat + d}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${c.lat},${c.lng}`;
}

/** Real nearby stores (OpenStreetMap) + map — where to physically buy. */
function NearbyStores({
  stores,
  center,
}: {
  stores: NearbyStore[];
  center?: UserLocation;
}) {
  const top = stores.slice(0, 6);
  return (
    <Card
      styles={{ body: { padding: 14 } }}
      style={{
        borderRadius: 16,
        borderColor: "var(--hairline)",
        background: "var(--surface)",
      }}
    >
      <p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>
        近くで買えるお店{stores.length ? `（${stores.length}件）` : ""}
      </p>

      {center ? (
        <iframe
          title="近くのお店の地図"
          src={osmEmbed(center)}
          loading="lazy"
          style={{
            width: "100%",
            height: 160,
            border: "1px solid var(--hairline)",
            borderRadius: 12,
          }}
        />
      ) : null}

      {top.length ? (
        <div
          style={{
            marginTop: 8,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {top.map((s) => (
            <div
              key={s.placeId}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span style={{ fontSize: 15 }}>{storeIcon[s.storeType]}</span>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 13,
                  color: "var(--ink)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {s.name}
              </span>
              <span
                className="tabular"
                style={{ fontSize: 12, color: "var(--ink-muted)" }}
              >
                {s.distanceMeters}m
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ marginTop: 8, fontSize: 12, color: "var(--ink-muted)" }}>
          近くのお店が見つかりませんでした。
        </p>
      )}
    </Card>
  );
}
