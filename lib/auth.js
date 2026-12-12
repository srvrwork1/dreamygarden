import crypto from "node:crypto";

const COOKIE_NAME = "inv_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/* Resource -> roles allowed to read/write it. */
export const PERMISSIONS = {
  couple: ["developer", "pro"],
  events: ["developer", "pro"],
  journey: ["developer", "pro"],
  album: ["developer", "pro"],
  gift: ["developer", "pro"],
  guests: ["developer", "pro", "client"],
  guestMessage: ["developer", "pro", "client"],
  rsvp: ["developer"],
  clients: ["developer"]
};

export function canAccess(role, resource) {
  return (PERMISSIONS[resource] || []).includes(role);
}

function secret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "dreamy-garden-dev-secret-change-me"
  );
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

export function signSession(payload) {
  const data = base64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", secret()).update(data).digest("base64url");
  return data + "." + sig;
}

export function verifySession(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret()).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function getSession(req) {
  const cookies = parseCookies(req.headers?.cookie || "");
  return verifySession(cookies[COOKIE_NAME]);
}

export function setSessionCookie(res, payload) {
  const token = signSession({ ...payload, exp: Date.now() + MAX_AGE_SECONDS * 1000 });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  if (!password || !salt || !hash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(hash, "hex");
    return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

/* Constant-time-ish comparison for the developer credentials. */
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
