function generateEldenRingMapUrls(maxZoom = 16) {
  const baseUrl =
    "https://tiles.mapgenie.io/games/elden-ring/the-lands-between/default-v5";
  const urls = [];

  // Our starting boundaries at minZoom 9
  const startZoom = 9;
  const startMinX = 254;
  const startMaxX = 255;
  const startMinY = 254;
  const startMaxY = 255;

  for (let z = startZoom; z <= maxZoom; z++) {
    // How many times has the grid doubled since zoom 9?
    const zoomMultiplier = Math.pow(2, z - startZoom);

    // Calculate the exact borders for this zoomed-in level
    const minX = startMinX * zoomMultiplier;
    const maxX = (startMaxX + 1) * zoomMultiplier - 1;

    const minY = startMinY * zoomMultiplier;
    const maxY = (startMaxY + 1) * zoomMultiplier - 1;

    // Loop through every column and row in that boundary!
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        urls.push(`${baseUrl}/${z}/${x}/${y}.jpg`);
      }
    }
  }

  return urls;
}

// Example Usage:
const allTileUrls = generateEldenRingMapUrls(16);

console.log(`Total images generated: ${allTileUrls.length}`);
console.log("First URL (Z9):", allTileUrls[0]);
console.log("Last URL (Z16):", allTileUrls[allTileUrls.length - 1]);
