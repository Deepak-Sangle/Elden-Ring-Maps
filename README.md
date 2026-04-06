# Elden Ring Maps

A Next.js app that parses Elden Ring `.sl2` save files and displays your inventory organized by category, with map metadata and item images.

## What it does

Drop your `.sl2` save file into the app and it will:

- Parse your character's inventory from the binary save data
- Resolve item names and categories from the base game and DLC
- Display items grouped by category with images and map info
- Persist your data locally via IndexedDB

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3006](http://localhost:3006) in your browser.

## Stack

- Next.js / React / TypeScript
- Framer Motion, idb-keyval, Lucide React

## Save File Parsing

The app reads `.sl2` files via a `POST /api/upload` endpoint. It supports up to 10 character slots and handles both base game and DLC inventory formats.

```ts
// Response shape
{
  playerName: string;
  inventory: { name, id, category, group, imageUrl }[];
  slotsAvailable: string[];
}
```
