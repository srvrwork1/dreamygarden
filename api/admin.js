import crypto from "node:crypto";
import { getConfig, saveConfig } from "../lib/store.js";
import { getSession, canAccess, hashPassword } from "../lib/auth.js";

function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function parseBody(req) {
  const raw = req.body;
  if (raw == null) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw;
}

function str(v, max = 2000) {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function boolean(v) {
  return v === true || v === "true" || v === 1 || v === "1";
}

function newId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function pickPerson(src, current = {}) {
  const p = isPlainObject(src) ? src : {};
  return {
    nick: str(p.nick, 60) || current.nick || "",
    full: str(p.full, 120) || current.full || "",
    father: str(p.father, 120),
    mother: str(p.mother, 120),
    birthplace: str(p.birthplace, 120),
    photo: str(p.photo, 1200)
  };
}

function normalizeCouple(data, current) {
  const d = isPlainObject(data) ? data : {};
  return {
    bride: pickPerson(d.bride, current.bride),
    groom: pickPerson(d.groom, current.groom)
  };
}

function normalizeEvent(src, current = {}) {
  const e = isPlainObject(src) ? src : {};
  return {
    enabled: e.enabled === undefined ? current.enabled !== false : boolean(e.enabled),
    title: str(e.title, 120) || current.title || "",
    date: str(e.date, 10) || current.date || "",
    start: str(e.start, 5) || current.start || "",
    end: str(e.end, 5) || current.end || "",
    venue: str(e.venue, 200),
    address: str(e.address, 500),
    mapUrl: str(e.mapUrl, 1200),
    lat: str(e.lat, 40),
    lng: str(e.lng, 40)
  };
}

function normalizeEvents(data, current) {
  const d = isPlainObject(data) ? data : {};
  const out = { ...current };
  if (isPlainObject(d.akad)) out.akad = normalizeEvent(d.akad, current.akad);
  if (isPlainObject(d.resepsi)) out.resepsi = normalizeEvent(d.resepsi, current.resepsi);
  if (isPlainObject(d.music)) {
    out.music = {
      url: str(d.music.url, 1500),
      title: str(d.music.title, 200)
    };
  }
  return out;
}

function normalizeJourney(data, current) {
  const d = isPlainObject(data) ? data : {};
  const items = Array.isArray(d.items) ? d.items : current.items;
  return {
    title: str(d.title, 160) || current.title,
    subtitle: str(d.subtitle, 400) || current.subtitle,
    items: (Array.isArray(items) ? items : [])
      .map((it) => ({
        year: str(it?.year, 30),
        title: str(it?.title, 160),
        text: str(it?.text, 1200)
      }))
      .filter((it) => it.title || it.text || it.year)
  };
}

function normalizeAlbum(data, current) {
  const d = isPlainObject(data) ? data : {};
  const photos = Array.isArray(d.photos) ? d.photos : current.photos;
  return {
    title: str(d.title, 160) || current.title,
    subtitle: str(d.subtitle, 400) || current.subtitle,
    photos: (Array.isArray(photos) ? photos : [])
      .map((p) => ({
        url: str(p?.url, 1500),
        caption: str(p?.caption, 200)
      }))
      .filter((p) => p.url)
  };
}

function normalizeGift(data, current) {
  const d = isPlainObject(data) ? data : {};
  const accounts = Array.isArray(d.accounts) ? d.accounts : current.accounts;
  return {
    title: str(d.title, 160) || current.title,
    subtitle: str(d.subtitle, 400) || current.subtitle,
    accounts: (Array.isArray(accounts) ? accounts : [])
      .map((a) => ({
        id: str(a?.id, 80) || newId("gift"),
        bank: str(a?.bank, 80),
        number: str(a?.number, 80),
        holder: str(a?.holder, 120)
      }))
      .filter((a) => a.bank || a.number || a.holder)
  };
}

function normalizeGuests(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.guests) ? data.guests : [];
  const seen = new Set();
  return list
    .map((g) => ({
      id: str(g?.id, 80) || newId("guest"),
      name: str(g?.name, 120).trim()
    }))
    .filter((g) => {
      if (!g.name || seen.has(g.name.toLowerCase())) return false;
      seen.add(g.name.toLowerCase());
      return true;
    });
}

function normalizeGuestMessage(data, current) {
  const d = isPlainObject(data) ? data : { template: data };
  const tpl = str(d.template, 5000);
  return {
    template: tpl || current.template
  };
}

function sanitizeClients(clients) {
  return (Array.isArray(clients) ? clients : []).map((c) => ({
    id: c.id,
    username: c.username,
    mode: c.mode
  }));
}

function filterForRole(config, role) {
  if (role === "developer") {
    return {
      ...config,
      clients: sanitizeClients(config.clients)
    };
  }
  if (role === "pro") {
    return {
      couple: config.couple,
      events: config.events,
      journey: config.journey,
      album: config.album,
      gift: config.gift,
      guests: config.guests,
      guestMessage: config.guestMessage
    };
  }
  return { guests: config.guests, guestMessage: config.guestMessage };
}

function handleClients(req, res, config) {
  const method = req.method;
  const body = parseBody(req);
  const data = body.data || body;
  const clients = Array.isArray(config.clients) ? config.clients : [];

  if (method === "GET") {
    res.status(200).json({ clients: sanitizeClients(clients) });
    return;
  }

  if (method === "POST") {
    if (clients.length >= 1) {
      res.status(400).json({ error: "Maksimal 1 akun client. Hapus akun lama terlebih dahulu." });
      return;
    }
    const username = str(data.username, 60).trim();
    const password = str(data.password, 200);
    const mode = data.mode === "pro" ? "pro" : "client";
    if (username.length < 3) {
      res.status(400).json({ error: "Username minimal 3 karakter" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password minimal 6 karakter" });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const client = { id: newId("client"), username, mode, salt, hash };
    config.clients = [client];
    return saveConfig(config).then(() => res.status(201).json({ clients: sanitizeClients(config.clients) }));
  }

  if (method === "PUT") {
    const id = str(data.id, 80);
    const client = clients.find((c) => c.id === id);
    if (!client) {
      res.status(404).json({ error: "Akun tidak ditemukan" });
      return;
    }
    const username = str(data.username, 60).trim();
    if (username && username.length < 3) {
      res.status(400).json({ error: "Username minimal 3 karakter" });
      return;
    }
    if (username) client.username = username;
    client.mode = data.mode === "pro" ? "pro" : "client";
    const password = str(data.password, 200);
    if (password) {
      if (password.length < 6) {
        res.status(400).json({ error: "Password minimal 6 karakter" });
        return;
      }
      const { salt, hash } = hashPassword(password);
      client.salt = salt;
      client.hash = hash;
    }
    return saveConfig(config).then(() => res.status(200).json({ clients: sanitizeClients(config.clients) }));
  }

  if (method === "DELETE") {
    const all = req.query?.all === "1" || req.query?.all === "true" || data.all === true;
    const id = str(req.query?.id || data.id, 80);
    if (all) {
      config.clients = [];
    } else {
      config.clients = clients.filter((c) => c.id !== id);
    }
    return saveConfig(config).then(() => res.status(200).json({ clients: sanitizeClients(config.clients) }));
  }

  res.status(405).json({ error: "Method not allowed" });
}

async function handleRsvp(req, res, config) {
  const method = req.method;
  const body = parseBody(req);
  config.rsvp = config.rsvp || { wishes: [] };
  const wishes = Array.isArray(config.rsvp.wishes) ? config.rsvp.wishes : [];

  if (method === "GET") {
    res.status(200).json({ wishes });
    return;
  }

  if (method === "DELETE") {
    const all = req.query?.all === "1" || req.query?.all === "true" || body.all === true;
    const id = str(req.query?.id || body.id, 80);
    config.rsvp.wishes = all ? [] : wishes.filter((w) => w.id !== id);
    await saveConfig(config);
    res.status(200).json({ wishes: config.rsvp.wishes });
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}

export default async function handler(req, res) {
  const session = getSession(req);
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (!session) {
    res.status(401).json({ error: "Silakan login terlebih dahulu" });
    return;
  }

  const role = session.role;
  const resource = String(req.query?.resource || "all");
  const method = req.method;

  try {
    const config = await getConfig();

    if (resource === "all") {
      if (method !== "GET") {
        res.status(405).json({ error: "Method not allowed" });
        return;
      }
      res.status(200).json({ role, username: session.username, data: filterForRole(config, role) });
      return;
    }

    if (!canAccess(role, resource)) {
      res.status(403).json({ error: "Akses ditolak untuk role ini" });
      return;
    }

    if (resource === "clients") {
      await handleClients(req, res, config);
      return;
    }

    if (resource === "rsvp") {
      await handleRsvp(req, res, config);
      return;
    }

    if (resource === "guests") {
      if (method === "GET") {
        res.status(200).json({ guests: config.guests || [] });
        return;
      }
      if (method === "PUT" || method === "POST") {
        const body = parseBody(req);
        config.guests = normalizeGuests(body.data !== undefined ? body.data : body.guests);
        await saveConfig(config);
        res.status(200).json({ guests: config.guests });
        return;
      }
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    if (resource === "guestMessage") {
      if (method === "GET") {
        res.status(200).json({ guestMessage: config.guestMessage });
        return;
      }
      if (method === "PUT" || method === "POST") {
        const body = parseBody(req);
        config.guestMessage = normalizeGuestMessage(body.data !== undefined ? body.data : body.guestMessage, config.guestMessage);
        await saveConfig(config);
        res.status(200).json({ guestMessage: config.guestMessage });
        return;
      }
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    const normalizers = {
      couple: normalizeCouple,
      events: normalizeEvents,
      journey: normalizeJourney,
      album: normalizeAlbum,
      gift: normalizeGift
    };

    if (method === "GET") {
      res.status(200).json({ [resource]: config[resource] });
      return;
    }

    if (method === "PUT" || method === "POST") {
      const body = parseBody(req);
      if (body.data === undefined) {
        res.status(400).json({ error: "Body 'data' wajib diisi" });
        return;
      }
      const normalize = normalizers[resource];
      config[resource] = normalize(body.data, config[resource] || {});
      await saveConfig(config);
      res.status(200).json({ [resource]: config[resource] });
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("[api/admin]", err);
    res.status(500).json({ error: err.message || "Terjadi kesalahan pada server" });
  }
}
