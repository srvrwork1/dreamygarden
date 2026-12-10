import crypto from "node:crypto";
import { getConfig, saveConfig } from "../lib/store.js";

const ATTEND_OPTIONS = ["Hadir", "Tidak Hadir", "Masih Ragu"];

function str(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "GET") {
    const config = await getConfig();
    res.status(200).json({ wishes: (config.rsvp && config.rsvp.wishes) || [] });
    return;
  }

  if (req.method === "POST") {
    const body = req.body || {};
    const name = str(body.name, 60);
    const message = str(body.message, 500);
    const attend = ATTEND_OPTIONS.includes(body.attend) ? body.attend : "Hadir";
    const guests = Math.min(5, Math.max(1, Number(body.guests) || 1));

    if (!name) {
      res.status(400).json({ error: "Nama wajib diisi" });
      return;
    }
    if (!message) {
      res.status(400).json({ error: "Ucapan & doa wajib diisi" });
      return;
    }

    try {
      const config = await getConfig();
      if (!config.rsvp || !Array.isArray(config.rsvp.wishes)) {
        config.rsvp = { wishes: [] };
      }
      const wish = {
        id: `wish-${crypto.randomUUID()}`,
        name,
        attend,
        guests,
        message,
        date: new Date().toISOString()
      };
      config.rsvp.wishes.unshift(wish);
      await saveConfig(config);
      res.status(201).json({ wish });
    } catch (err) {
      console.error("[api/rsvp]", err);
      res.status(500).json({ error: "Gagal menyimpan ucapan" });
    }
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
