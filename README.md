# Mooncook 🌙🍳

**日本語** | [English](#english) | [中文](#中文)

レシピを「どこで何を買えばいいか」に変えるAIエージェント。

レシピのURLやスクリーンショットから、買うべき商品・参考価格・近くのどの店で買えるかをまとめた
買い物リストを自動で作成します。

## できること

1. チャットにレシピのURLを貼るか、スクリーンショットをアップロードします。
2. Mooncook が材料・調味料を構造化されたリストとして抽出します。
3. 各アイテムについて、具体的な商品・参考価格・近くで買える店舗を見つけます。
4. 店舗ごとにまとめた買い物リスト（写真・価格・地図付き）が手に入ります。

## 技術スタック

- **Next.js 16**（App Router, Turbopack）+ **React 19** + **TypeScript**
- **Ant Design X**（会話型UI）+ **Tailwind CSS 4**
- **pnpm**

## セットアップ

```bash
# 依存パッケージのインストール
pnpm install

# 開発サーバーの起動
pnpm dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## コマンド

```bash
pnpm dev      # 開発サーバー（Turbopack）
pnpm build    # 本番ビルド
pnpm start    # 本番ビルドの起動
```

> ⚠️ この Next.js は従来バージョンと互換性のない変更があります。コードを書く前に `AGENTS.md` を確認してください。

---

## English

[日本語](#mooncook-) | **English** | [中文](#中文)

An AI agent that turns a recipe into "what to buy and where."

From a recipe URL or screenshot, Mooncook automatically builds a shopping list with the
specific products to buy, reference prices, and which nearby store to get them at.

### What it does

1. Paste a recipe URL or upload a screenshot in chat.
2. Mooncook extracts a structured list of ingredients and seasonings.
3. For each item it finds a specific product, a reference price, and nearby stores.
4. You get a shopping list grouped by store, with photos, prices, and a map.

### Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Ant Design X** (conversational UI) + **Tailwind CSS 4**
- **pnpm**

### Getting started

```bash
# install dependencies
pnpm install

# start the dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Commands

```bash
pnpm dev      # dev server (Turbopack)
pnpm build    # production build
pnpm start    # serve production build
```

> ⚠️ This Next.js has breaking changes vs. older versions. Read `AGENTS.md` before writing code.

---

## 中文

[日本語](#mooncook-) | [English](#english) | **中文**

把菜谱变成「该买什么、去哪买」的 AI 智能体。

只需提供菜谱链接或截图，Mooncook 会自动生成一份购物清单：具体该买的商品、参考价格，
以及附近哪家店能买到。

### 功能

1. 在对话中粘贴菜谱链接，或上传截图。
2. Mooncook 提取出结构化的食材与调味料清单。
3. 为每一项找到具体商品、参考价格，以及附近可购买的店铺。
4. 你会得到一份按店铺分组的购物清单（含图片、价格和地图）。

### 技术栈

- **Next.js 16**（App Router, Turbopack）+ **React 19** + **TypeScript**
- **Ant Design X**（对话式 UI）+ **Tailwind CSS 4**
- **pnpm**

### 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev
```

在浏览器中打开 [http://localhost:3000](http://localhost:3000)。

### 命令

```bash
pnpm dev      # 开发服务器（Turbopack）
pnpm build    # 生产构建
pnpm start    # 启动生产构建
```

> ⚠️ 此 Next.js 与旧版本存在不兼容的破坏性改动。写代码前请先阅读 `AGENTS.md`。
