"use client";

import { useEffect, useRef, useState } from "react";
import { Bubble, Prompts, Sender, Welcome } from "@ant-design/x";
import { Avatar } from "antd";
import type {
  Ingredient,
  NearbyStore,
  ParsedRecipe,
  ProductMatch,
  ShoppingPlan,
  UserLocation,
} from "@/lib/types";
import { MOCK_RECIPE, buildStorePlan } from "@/lib/mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Fallback location (中目黒) when geolocation is denied/unavailable, so the
// demo still shows real nearby stores.
const DEFAULT_CENTER: UserLocation = { lat: 35.6447, lng: 139.6994 };

function getCoords(): Promise<UserLocation> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return resolve(DEFAULT_CENTER);
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(DEFAULT_CENTER),
      { timeout: 5000, maximumAge: 600000 },
    );
  });
}

async function fetchStores(c: UserLocation): Promise<NearbyStore[]> {
  try {
    const res = await fetch("/api/nearby-stores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { stores: NearbyStore[] };
    return data.stores ?? [];
  } catch {
    return [];
  }
}

/** The store we route the whole list to — nearest supermarket, else nearest. */
function pickPrimary(stores: NearbyStore[]): NearbyStore | undefined {
  return stores.find((s) => s.storeType === "supermarket") ?? stores[0];
}

async function fetchProducts(
  ingredients: Ingredient[],
): Promise<Record<string, ProductMatch[]> | undefined> {
  try {
    const res = await fetch("/api/resolve-product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients }),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      products: Record<string, ProductMatch[]>;
    };
    return data.products;
  } catch {
    return undefined;
  }
}
import { IngredientsCard } from "./ingredients-card";
import { StorePlan } from "./store-plan";

type Msg =
  | { id: number; role: "user"; kind: "text"; text: string }
  | { id: number; role: "assistant"; kind: "thinking"; text: string }
  | { id: number; role: "assistant"; kind: "resolving" }
  | { id: number; role: "assistant"; kind: "ingredients"; recipe: ParsedRecipe }
  | {
      id: number;
      role: "assistant";
      kind: "plan";
      plans: ShoppingPlan[];
      stores: NearbyStore[];
      center: UserLocation;
    };

const PROMPT_ITEMS = [
  { key: "sample", icon: "🍳", label: "サンプルで試す" },
  { key: "url", icon: "🔗", label: "URLを貼る" },
  { key: "photo", icon: "📷", label: "写真で読み取る" },
];

const MooncookAvatar = (
  <Avatar style={{ background: "var(--accent-tint)", fontSize: 18 }} size={32}>
    🍊
  </Avatar>
);

export function MooncookChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [resolved, setResolved] = useState(false);
  const idRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const nextId = () => ++idRef.current;
  const isEmpty = messages.length === 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function startFromRecipe(userText: string) {
    if (busy) return;
    setValue("");
    setBusy(true);
    setResolved(false);
    const thinkingId = nextId();
    setMessages((m) => [
      ...m,
      { id: nextId(), role: "user", kind: "text", text: userText },
      {
        id: thinkingId,
        role: "assistant",
        kind: "thinking",
        text: "レシピを読み取っています…",
      },
    ]);

    window.setTimeout(() => {
      setMessages((m) =>
        m
          .filter((x) => x.id !== thinkingId)
          .concat({
            id: nextId(),
            role: "assistant",
            kind: "ingredients",
            recipe: MOCK_RECIPE,
          }),
      );
      setBusy(false);
    }, 1000);
  }

  async function findStores() {
    if (busy || resolved) return;
    setBusy(true);
    setResolved(true);
    const resolvingId = nextId();
    setMessages((m) => [
      ...m,
      { id: resolvingId, role: "assistant", kind: "resolving" },
    ]);

    // real product lookup (Rakuten) + real nearby stores (OSM) + readable delay
    const center = await getCoords();
    const [products, stores] = await Promise.all([
      fetchProducts(MOCK_RECIPE.ingredients),
      fetchStores(center),
      delay(1400),
    ]);

    const primary = pickPrimary(stores);
    const plans = buildStorePlan(MOCK_RECIPE, products, primary);

    setMessages((m) =>
      m
        .filter((x) => x.id !== resolvingId)
        .concat({
          id: nextId(),
          role: "assistant",
          kind: "plan",
          plans,
          stores,
          center,
        }),
    );
    setBusy(false);
  }

  function onPrompt(key: string) {
    if (key === "url") {
      setValue("https://delishkitchen.tv/recipes/143536281731727629");
      return;
    }
    // sample / photo → kick off the demo flow
    startFromRecipe(
      key === "photo"
        ? "📷 レシピの写真を送信"
        : "https://delishkitchen.tv/recipes/143536281731727629",
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        width: "100%",
      }}
    >
      {/* top bar */}
      <header
        style={{
          height: 44,
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "0 16px",
          borderBottom: "1px solid var(--hairline)",
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 18 }}>🍊</span>
        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>
          Mooncook
        </span>
      </header>

      {/* thread — full-width scroll area, content centered in a capped column */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "var(--content-max)",
            margin: "0 auto",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {isEmpty ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 20,
              }}
            >
              <Welcome
                variant="borderless"
                icon={<span style={{ fontSize: 36 }}>🥢</span>}
                title="レシピをお買い物リストに変換します"
                description="作りたい料理のURLか写真を送ってください。材料と調味料を、どのお店で買えるかまでご案内します。"
              />
              <Prompts
                wrap
                items={PROMPT_ITEMS}
                onItemClick={(info) => onPrompt(info.data.key as string)}
                styles={{ item: { borderRadius: 999 } }}
              />
            </div>
          ) : (
            messages.map((msg) => (
              <MessageView
                key={msg.id}
                msg={msg}
                onFindStores={findStores}
                resolved={resolved}
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* sender */}
      <div
        style={{
          padding: 12,
          paddingBottom: "calc(12px + env(safe-area-inset-bottom))",
          borderTop: "1px solid var(--hairline)",
          flexShrink: 0,
          background: "var(--paper)",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "var(--content-max)",
            margin: "0 auto",
          }}
        >
          <Sender
            value={value}
            loading={busy}
            onChange={setValue}
            onSubmit={(text) => text.trim() && startFromRecipe(text.trim())}
            placeholder={
              isEmpty
                ? "レシピのURLを貼るか、写真を添付…"
                : "追加で聞く…（例：もっと安いお店は？）"
            }
          />
        </div>
      </div>
    </div>
  );
}

function MessageView({
  msg,
  onFindStores,
  resolved,
}: {
  msg: Msg;
  onFindStores: () => void;
  resolved: boolean;
}) {
  if (msg.role === "user") {
    return (
      <Bubble
        placement="end"
        variant="filled"
        content={msg.text}
        styles={{ content: { background: "var(--accent)", color: "#fff" } }}
      />
    );
  }

  if (msg.kind === "thinking") {
    return (
      <Bubble placement="start" avatar={MooncookAvatar} loading content="" />
    );
  }

  if (msg.kind === "resolving") {
    return (
      <Bubble
        placement="start"
        avatar={MooncookAvatar}
        variant="filled"
        content="resolving"
        contentRender={() => <ResolvingSteps />}
      />
    );
  }

  if (msg.kind === "ingredients") {
    return (
      <Bubble
        placement="start"
        avatar={MooncookAvatar}
        variant="borderless"
        content="ingredients"
        contentRender={() => (
          <div style={{ maxWidth: "var(--ingredients-max)" }}>
            <IngredientsCard
              recipe={msg.recipe}
              onFindStores={onFindStores}
              done={resolved}
            />
          </div>
        )}
      />
    );
  }

  // plan
  return (
    <Bubble
      placement="start"
      avatar={MooncookAvatar}
      variant="borderless"
      content="plan"
      contentRender={() => (
        <div style={{ maxWidth: "var(--plan-max)" }}>
          <StorePlan
            plans={msg.plans}
            stores={msg.stores}
            center={msg.center}
          />
        </div>
      )}
    />
  );
}

function ResolvingSteps() {
  const steps = ["材料を確認", "商品を特定", "近くのお店を確認"];
  return (
    <div style={{ fontSize: 14 }}>
      <div style={{ marginBottom: 6, color: "var(--ink)" }}>
        商品とお店を探しています…
      </div>
      {steps.map((s, i) => (
        <div
          key={s}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            color: i === 2 ? "var(--ink)" : "var(--ink-muted)",
            fontSize: 13,
            padding: "1px 0",
          }}
        >
          <span
            style={{ color: i < 2 ? "var(--produce)" : "var(--ink-muted)" }}
          >
            {i < 2 ? "✓" : "…"}
          </span>
          {s}
        </div>
      ))}
    </div>
  );
}
