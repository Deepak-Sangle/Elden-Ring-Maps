/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import path from "path";

// Buffer search pattern
const PATTERN = new Uint8Array([
  0xb0, 0xad, 0x01, 0x00, 0x01, 0xff, 0xff, 0xff,
]);
const PATTERN_DLC = new Uint8Array([0xb0, 0xad, 0x01, 0x00, 0x01]);

function bufferEqual(buf1: Uint8Array, buf2: Uint8Array): boolean {
  if (buf1.byteLength !== buf2.byteLength) return false;
  for (let i = 0; i !== buf1.byteLength; i++) {
    if (buf1[i] !== buf2[i]) return false;
  }
  return true;
}

function subfinder(mylist: Uint8Array, pattern: Uint8Array): number | null {
  for (let i = 0; i < mylist.byteLength; i++) {
    if (
      mylist[i] === pattern[0] &&
      bufferEqual(mylist.subarray(i, i + pattern.byteLength), pattern)
    ) {
      return i;
    }
  }
  return null;
}

function getSlotList(dat: Uint8Array): Uint8Array[] {
  const slot1 = dat.subarray(0x00000310, 0x0028030f + 1);
  const slot2 = dat.subarray(0x00280320, 0x050031f + 1);
  const slot3 = dat.subarray(0x500330, 0x78032f + 1);
  const slot4 = dat.subarray(0x780340, 0xa0033f + 1);
  const slot5 = dat.subarray(0xa00350, 0xc8034f + 1);
  const slot6 = dat.subarray(0xc80360, 0xf0035f + 1);
  const slot7 = dat.subarray(0xf00370, 0x118036f + 1);
  const slot8 = dat.subarray(0x1180380, 0x140037f + 1);
  const slot9 = dat.subarray(0x1400390, 0x168038f + 1);
  const slot10 = dat.subarray(0x16803a0, 0x190039f + 1);
  return [
    slot1,
    slot2,
    slot3,
    slot4,
    slot5,
    slot6,
    slot7,
    slot8,
    slot9,
    slot10,
  ];
}

function getInventoryBytes(
  slot: Uint8Array,
): { inventoryBytes: Uint8Array; isDlc: boolean } | null {
  let index = subfinder(slot, PATTERN);
  let isDlcFile = false;

  if (index !== null) {
    index += PATTERN.byteLength + 8;
  } else {
    index = subfinder(slot, PATTERN_DLC);
    if (index !== null) {
      index += PATTERN_DLC.byteLength + 3;
      isDlcFile = true;
    }
  }

  if (index === null) return null;

  const zeroPattern = new Uint8Array(50).fill(0);
  const index1Raw = subfinder(
    slot.subarray(index, slot.byteLength),
    zeroPattern,
  );
  if (index1Raw === null) return null;

  const index1 = index1Raw + index + 6;
  return {
    inventoryBytes: slot.subarray(index, index1),
    isDlc: isDlcFile,
  };
}

function decimalToHex(d: number, padding = 2): string {
  let hex = Number(d).toString(16);
  while (hex.length < padding) {
    hex = "0" + hex;
  }
  return hex;
}

function getIdReversed(idSlice: Uint8Array): string {
  let final_id = "";
  // In JS Uint8Array slice doesn't have reverse() returning a new array in the same way, we must copy
  const tmp = new Uint8Array(idSlice.slice(0, 4)).reverse();
  for (let i = 0; i < 4; i++) {
    final_id += decimalToHex(tmp[i], 2);
  }
  return final_id;
}

function splitArray(list: Uint8Array, chunkSize: number): Uint8Array[] {
  const splitted = [];
  for (let i = 0; i < list.length; i += chunkSize) {
    splitted.push(list.slice(i, i + chunkSize));
  }
  return splitted;
}

function getNames(fileRead: Uint8Array): string[] {
  const decoder = new TextDecoder("utf-16le"); // The original code parsed as UTF-16, let's use standard utf-16le

  const offsets = [
    0x1901d0e, 0x1901f5a, 0x19021a6, 0x19023f2, 0x190263e, 0x190288a, 0x1902ad6,
    0x1902d22, 0x1902f6e, 0x19031ba,
  ];

  return offsets.map((offset) => {
    // 32 bytes for character name
    const slice = fileRead.slice(offset, offset + 32);
    const name = decoder.decode(slice);
    return name.replace(/\x00/g, ""); // Remove null terminator characters
  });
}

function loadJsonSync(filename: string) {
  const fullPath = path.join(process.cwd(), "src", "data", filename);
  return JSON.parse(fs.readFileSync(fullPath, "utf-8"));
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const slotIndexStr = formData.get("slotIndex") as string;
    let selectedSlot = parseInt(slotIndexStr || "0", 10);

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const savesArray = new Uint8Array(arrayBuffer);

    // Validate signature BND4
    const signature = savesArray.slice(0, 4);
    if (!bufferEqual(signature, new Uint8Array([66, 78, 68, 52]))) {
      return NextResponse.json(
        { error: "Invalid file format. Ensure it's a BND4 save file." },
        { status: 400 },
      );
    }

    const names = getNames(savesArray);

    // If a specific slot string is not provided but there are names, you might prompt user in front-end
    // For now we will return information on what slots exist if no specific slot index is requested or slot is empty
    if (isNaN(selectedSlot)) {
      selectedSlot = 0;
    }

    const validNames = names.filter((n) => n.length > 0);
    if (validNames.length === 0) {
      return NextResponse.json(
        { error: "No characters found in save file" },
        { status: 400 },
      );
    }

    // Just finding the first active slot if empty
    if (names[selectedSlot] === "") {
      selectedSlot = names.findIndex((n) => n.length > 0);
      if (selectedSlot === -1) {
        return NextResponse.json(
          { error: "No valid characters in save" },
          { status: 400 },
        );
      }
    }

    const slots = getSlotList(savesArray);
    const invData = getInventoryBytes(slots[selectedSlot]);

    if (!invData) {
      return NextResponse.json(
        { error: "Inventory pattern could not be found." },
        { status: 400 },
      );
    }

    const { inventoryBytes, isDlc } = invData;
    const idListRaw = splitArray(inventoryBytes, isDlc ? 8 : 16);
    const idList = idListRaw.map((rawId) => getIdReversed(rawId).toUpperCase());

    // Load necessary JSON dictionary
    const allItems = loadJsonSync("all_items.json");
    const dlcItems = loadJsonSync("dlc_items.json");

    // Merge DLC if applicable (as their code conditionally did, we can just merge all)
    // To match their frontend behaviour we'll combine the dicts
    const masterItems = { ...allItems };
    for (const key of Object.keys(dlcItems)) {
      masterItems[key] = { ...(masterItems[key] || {}), ...dlcItems[key] };
    }

    // Snapshot all known IDs before deletion for miss-detection
    const allKnownIds = new Set(
      Object.values(masterItems).flatMap((typeDict: any) =>
        Object.keys(typeDict),
      ),
    );

    // Get flat list of discovered item names
    const discoveredItemNames: any[] = [];
    const missedByAllItems: string[] = [];

    idList.forEach((id) => {
      // Find what item this id maps to by traversing the master items
      for (const itemType in masterItems) {
        if (id in masterItems[itemType]) {
          discoveredItemNames.push({
            name: masterItems[itemType][id].name,
            type: itemType,
            category:
              masterItems[itemType][id].class ||
              masterItems[itemType][id].category ||
              "Unknown",
          });
          // Remove to mimic "owned" vs "not-owned" behavior but here we just collect names
          delete masterItems[itemType][id];
          break;
        }
      }
      if (!allKnownIds.has(id)) {
        missedByAllItems.push(id);
      }
    });

    // Load map info to get IDs
    const mapInfoComplete = loadJsonSync("map_info_complete.json");
    const locationsList = mapInfoComplete.locations || [];

    // We can just return the array of discovered items which fits the requested frontend flow.
    const uniqueItemsMap = new Map();
    for (const item of discoveredItemNames) {
      if (!uniqueItemsMap.has(item.name)) {
        uniqueItemsMap.set(item.name, item);
      }
    }
    const uniqueItems = Array.from(uniqueItemsMap.values());

    const typeToGroup: Record<string, string> = {
      armament: "Equipment",
      armor: "Equipment",
      ashesOfWar: "Equipment",
      magic: "Equipment",
      spiritAshes: "Items",
      talisman: "Equipment",
    };

    const inventoryWithIds = uniqueItems.map((item) => {
      // category and group come from all_items.json — source of truth
      const categoryName = item.category || "Other";
      const groupName = typeToGroup[item.type] || "Other";

      // map_info only used for imageUrl and location id
      const match = locationsList.find(
        (loc: any) =>
          loc.title?.trim().toLowerCase() === item.name.trim().toLowerCase(),
      );

      let imageUrl = null;
      if (match && match.media && match.media.length > 0) {
        imageUrl = match.media[0].url;
      }

      return {
        name: item.name,
        id: match ? match.id : null,
        category: categoryName,
        group: groupName,
        imageUrl,
      };
    });

    // Items missed by all_items.json
    console.log(
      `[MISSED by all_items] ${missedByAllItems.length} IDs not in any item dict:`,
      missedByAllItems,
    );

    // Items found in all_items but missed by map_info_complete (no location match)
    const missedByMapInfo = inventoryWithIds.filter((item) => item.id === null);
    console.log(
      `[MISSED by map_info] ${missedByMapInfo.length} items with no map location:`,
      missedByMapInfo.map((i) => i.name),
    );

    return NextResponse.json({
      playerName: names[selectedSlot],
      inventory: inventoryWithIds,
      slotsAvailable: names
        .map((name, idx) => ({ name, index: idx }))
        .filter((s) => s.name !== ""),
    });
  } catch (error) {
    console.error("Save processing error:", error);
    return NextResponse.json(
      { error: "Failed to process save file." },
      { status: 500 },
    );
  }
}
