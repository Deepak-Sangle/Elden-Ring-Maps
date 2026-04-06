# Elden Ring Maps — Agent Reference

## What This Is

A Next.js app that parses Elden Ring `.sl2` save files to extract a player's inventory, then displays items organized by category with map metadata (images, groups, locations).

## Tech Stack

- Next.js 16 / React 19 / TypeScript
- Framer Motion (animations), idb-keyval (IndexedDB), Lucide React (icons)
- AWS S3 SDK (tile storage scripts only)
- Runs on port 3006 (`npm run dev`)

---

## Data Flow

```
User drops .sl2 file
  → POST /api/upload (FormData)
  → Binary parse: validate BND4 header, extract 10 character slots at fixed offsets
  → Pattern match (0xb0ad0100...) to locate inventory bytes
  → Split into 8-byte (base) or 16-byte (DLC) chunks, reverse bytes → item IDs
  → Lookup IDs in all_items.json + dlc_items.json
  → Enrich with map_info_complete.json (category, group, imageUrl)
  → Return { playerName, inventory[], slotsAvailable[] }
  → Frontend stores in IndexedDB ("eldenRingSave") for persistence
  → Render grouped: group → category → items[]
```

---

## Key Files

| File                               | Role                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| `src/app/api/upload/route.ts`      | Core binary parser + item resolver                                                 |
| `src/app/page.tsx`                 | Main UI: drag-drop upload, grouped inventory display                               |
| `src/data/all_items.json`          | Base game item dictionary: `{ [itemType]: { [hexId]: { name, class/category } } }` |
| `src/data/dlc_items.json`          | DLC item additions, merged over base at runtime                                    |
| `src/data/map_info_complete.json`  | Map metadata: locations, categories, groups, icons, image URLs                     |
| `src/data/item_dict_template.json` | Template structure for item types (armament, armor, ashesOfWar, magic, etc.)       |
| `src/data/altered_armor.json`      | Altered armor variant mappings                                                     |
| `src/data/unobtainable.json`       | Items excluded from display                                                        |
| `src/scripts/generate-tiles.ts`    | Generates map tile URLs for zoom levels 9–16                                       |
| `src/scripts/store-tiles.ts`       | Downloads MapGenie tiles → uploads to Cloudflare R2 (S3)                           |

---

## API

### `POST /api/upload`

- Body: `multipart/form-data` with `file` (.sl2) and optional `slotIndex` (default 0)
- Returns:

```ts
{
  playerName: string;
  inventory: {
    name: string;
    id: number | null;
    category: string;
    group: string;
    imageUrl: string | null;
  }[];
  slotsAvailable: string[];
}
```

---

## Binary Parsing Details

- Save file has 10 character slots at hardcoded byte offsets (e.g. slot1: `0x310–0x2803FF`)
- Character names: UTF-16LE encoded at known offsets
- Inventory located via pattern search: `[0xb0, 0xad, 0x01, 0x00, 0x01, 0xff, 0xff, 0xff]` (base) or `[0xb0, 0xad, 0x01, 0x00, 0x01]` (DLC)
- Item IDs: 4-byte little-endian chunks, reversed to big-endian hex, uppercased for dict lookup
- DLC saves use 16-byte chunks; base game uses 8-byte chunks

---

## Frontend State

```ts
saveData: { playerName, inventory[] } | null  // from IndexedDB or upload
expandedGroups: Record<string, boolean>        // group accordion state
expandedCats: Record<string, boolean>          // category accordion state
hoveredImage: string | null                    // cursor-following image preview
```

Inventory is grouped client-side:

```ts
groupedInventory[groupName][categoryName] = item[]
```

---

## Styling

- Dark theme: background `#0d0d0d`, gold accent `#cba358`
- Fonts: Cinzel (headings) + Inter (body)
- Glassmorphism panels with `backdrop-filter: blur`

---

## Not Yet Implemented

- Interactive map view (button exists, no navigation)
- Tile map integration (scripts exist but unused in app)
