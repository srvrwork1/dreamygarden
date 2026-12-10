import { put, list } from "@vercel/blob";
import { defaultData, mergeConfig } from "./defaultData.js";

const CONFIG_PATH = "data/config.json";

/* Vercel Blob can authenticate in two ways:
   1. OIDC (default): BLOB_STORE_ID + VERCEL_OIDC_TOKEN, resolved by the SDK.
   2. Static token: BLOB_READ_WRITE_TOKEN.
   We only need one of them to be present. */
export function hasBlobCredentials() {
  return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function cacheBusted(url) {
  return url + (url.includes("?") ? "&" : "?") + "t=" + Date.now();
}

/* Read the latest config blob. Always bypasses caches so admin changes are
   reflected immediately on the public invitation page. */
export async function getConfig() {
  const base = defaultData();
  if (!hasBlobCredentials()) return base;

  try {
    const { blobs } = await list({ prefix: CONFIG_PATH, limit: 100 });
    if (!blobs || blobs.length === 0) return base;

    const latest = [...blobs].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    )[0];

    const res = await fetch(cacheBusted(latest.url), {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }
    });
    if (!res.ok) return base;

    const stored = await res.json();
    return mergeConfig(base, stored);
  } catch (err) {
    console.error("[store] getConfig failed:", err);
    return base;
  }
}

export async function saveConfig(config) {
  if (!hasBlobCredentials()) {
    throw new Error(
      "Vercel Blob belum terhubung. Hubungkan Blob store ke project (BLOB_STORE_ID) atau set BLOB_READ_WRITE_TOKEN."
    );
  }
  await put(CONFIG_PATH, JSON.stringify(config, null, 2), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json"
  });
  return config;
}
