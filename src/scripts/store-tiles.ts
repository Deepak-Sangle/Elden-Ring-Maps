// src/scripts/migrate-tiles.js
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fetch from "node-fetch";

// You must generate specific S3 Access Keys inside the Cloudflare Dashboard
// under "R2" -> "Manage R2 API Tokens"
const S3 = new S3Client({
  region: "auto",
  endpoint: `https://239438f8b703a07513a26506eb8fd78d.r2.cloudflarestorage.com/elden-ring-tiles`,
  credentials: {
    accessKeyId: "YOUR_R2_ACCESS_KEY_ID",
    secretAccessKey: "YOUR_R2_SECRET_ACCESS_KEY",
  },
});

const BUCKET_NAME = "elden-ring-bucket";
// The baseUrl for origin images
const BASE_URL =
  "https://tiles.mapgenie.io/games/elden-ring/the-lands-between/default-v5";

// Wait utility
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function processTile(z: number, x: number, y: number) {
  const originUrl = `${BASE_URL}/${z}/${x}/${y}.jpg`;
  const s3Key = `${z}/${x}/${y}.jpg`;

  try {
    // 1. Download the image tile
    // Note: If you have permission, you may need to pass explicit User-Agent
    // or Referer headers as agreed upon with the provider.
    const res = await fetch(originUrl, {
      headers: {
        Referer: "https://mapgenie.io/",
      },
    });

    if (!res.ok) {
      console.log(`Failed to fetch ${originUrl}: ${res.status}`);
      return;
    }

    const buffer = await res.arrayBuffer();

    // 2. Upload the Buffer to Cloudflare R2
    const uploadCmd = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      Body: Buffer.from(buffer),
      ContentType: "image/jpeg",
    });

    await S3.send(uploadCmd);
    console.log(`[Success] Uploaded: ${s3Key}`);
  } catch (error) {
    console.error(
      `[Error] on tile ${s3Key}:`,
      error instanceof Error ? error.message : "Unknown error",
    );
  }
}

// 3. Execution loop (with rate limiting and testing limit)
async function runMigration() {
  const testLimit = 50; // Add limit param for testing
  let count = 0;

  // Example for Zoom 9
  for (let x = 254; x <= 255; x++) {
    for (let y = 254; y <= 255; y++) {
      if (count >= testLimit) break;

      await processTile(9, x, y);
      count++;

      // Delay to respect server limits
      await delay(1000);
    }
  }

  console.log("Migration routine completed.");
}

runMigration();
