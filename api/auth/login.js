import { getConfig } from "../../lib/store.js";
import { setSessionCookie, verifyPassword, safeEqual } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const body = req.body || {};
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || !password) {
    res.status(400).json({ error: "Username dan password wajib diisi" });
    return;
  }

  try {
    const devUser =
      process.env.DEV_USERNAME ||
      process.env.ADMIN_USERNAME ||
      process.env.ADMIN_USER;
    const devPass =
      process.env.DEV_PASSWORD ||
      process.env.ADMIN_PASSWORD ||
      process.env.ADMIN_PASS;
    if (devUser && devPass && safeEqual(username, devUser) && safeEqual(password, devPass)) {
      setSessionCookie(res, { username, role: "developer" });
      res.status(200).json({ username, role: "developer" });
      return;
    }

    const config = await getConfig();
    const client = (config.clients || []).find((c) => c.username === username);
    if (client && verifyPassword(password, client.salt, client.hash)) {
      const role = client.mode === "pro" ? "pro" : "client";
      setSessionCookie(res, { username, role, id: client.id });
      res.status(200).json({ username, role });
      return;
    }

    res.status(401).json({ error: "Username atau password salah" });
  } catch (err) {
    console.error("[api/auth/login]", err);
    res.status(500).json({ error: "Terjadi kesalahan pada server" });
  }
}
