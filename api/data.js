import { getConfig } from "../lib/store.js";

/* Public read endpoint for the invitation page.
   Strips private data (client accounts, guest list) and is never cached. */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const config = await getConfig();
    const { clients, guests, ...publicData } = config;
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.status(200).json(publicData);
  } catch (err) {
    console.error("[api/data]", err);
    res.status(500).json({ error: "Gagal memuat data undangan" });
  }
}
