"use client";

import { Button, Card, Tag } from "antd";
import type { ParsedRecipe } from "@/lib/types";
import { ingredientEmoji } from "@/lib/mock";

export function IngredientsCard({
  recipe,
  onFindStores,
  done,
}: {
  recipe: ParsedRecipe;
  onFindStores: () => void;
  done: boolean;
}) {
  const produce = recipe.ingredients.filter((i) => i.kind === "produce");
  const seasoning = recipe.ingredients.filter((i) => i.kind === "seasoning");

  return (
    <Card
      styles={{ body: { padding: 16 } }}
      style={{
        borderRadius: 16,
        borderColor: "var(--hairline)",
        background: "var(--surface)",
      }}
    >
      <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>
        {recipe.title}
      </div>
      <div
        style={{ marginTop: 2, fontSize: 12, color: "var(--ink-muted)" }}
        className="tabular"
      >
        {recipe.servings} · {recipe.ingredients.length}品目
      </div>

      <Section
        label="材料"
        color="var(--produce)"
        count={produce.length}
        items={produce}
      />
      <Section
        label="☆調味料"
        color="var(--seasoning)"
        count={seasoning.length}
        items={seasoning}
      />

      <Button
        type="primary"
        block
        size="large"
        onClick={onFindStores}
        disabled={done}
        style={{ marginTop: 16, height: 46, borderRadius: 12, fontWeight: 600 }}
      >
        {done ? "お店を表示しました" : "お店ごとに探す →"}
      </Button>
    </Card>
  );
}

function Section({
  label,
  color,
  count,
  items,
}: {
  label: string;
  color: string;
  count: number;
  items: ParsedRecipe["ingredients"];
}) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color }}>{label}</span>
        <Tag
          variant="filled"
          style={{
            margin: 0,
            fontSize: 11,
            color: "var(--ink-muted)",
            background: "var(--surface-sunken)",
          }}
        >
          {count}
        </Tag>
      </div>
      <div style={{ marginTop: 6 }}>
        {items.map((it, idx) => (
          <div
            key={idx}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 0",
              borderTop: idx === 0 ? "none" : "1px solid var(--hairline)",
            }}
          >
            <span style={{ fontSize: 16, width: 22, textAlign: "center" }}>
              {ingredientEmoji(it.name)}
            </span>
            <span style={{ fontSize: 14, color: "var(--ink)" }}>{it.name}</span>
            <span
              style={{
                marginLeft: "auto",
                fontSize: 13,
                color: "var(--ink-muted)",
              }}
              className="tabular"
            >
              {it.amount ?? "適量"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
