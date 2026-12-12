import fs from "node:fs";
import path from "node:path";
import { getConfig } from "../lib/store.js";

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function safeNick(person, fallback) {
  const nick = person && typeof person.nick === "string" ? person.nick.trim() : "";
  return nick || fallback;
}

function buildMeta(config) {
  const couple = (config && config.couple) || {};
  const bride = safeNick(couple.bride, "Risa");
  const groom = safeNick(couple.groom, "Daffa");
  const title = `${bride} & ${groom} - The Wedding`;
  const description = `Undangan pernikahan digital ${bride} & ${groom} - sebuah perayaan cinta di tengah taman yang tenang.`;
  const monogram = `${bride.charAt(0).toUpperCase()} & ${groom.charAt(0).toUpperCase()}`;
  const shortMonogram = `${bride.charAt(0).toUpperCase()}&${groom.charAt(0).toUpperCase()}`;
  return { bride, groom, title, description, monogram, shortMonogram };
}

function inject(html, meta) {
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const bride = escapeHtml(meta.bride);
  const groom = escapeHtml(meta.groom);
  const couple = `${bride} &amp; ${groom}`;

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${desc}" />`
  );

  const ogTags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${desc}" />`
  ].join("\n  ");

  if (/<meta\s+property="og:title"/i.test(out)) {
    out = out.replace(/<meta\s+property="og:type"[^>]*>\s*/i, "");
    out = out.replace(/<meta\s+property="og:title"[^>]*>\s*/i, "");
    out = out.replace(/<meta\s+property="og:description"[^>]*>\s*/i, "");
    out = out.replace(/<meta\s+name="twitter:card"[^>]*>\s*/i, "");
    out = out.replace(/<meta\s+name="twitter:title"[^>]*>\s*/i, "");
    out = out.replace(/<meta\s+name="twitter:description"[^>]*>\s*/i, "");
  }
  out = out.replace(/(<meta\s+name="description"[^>]*>)/i, `$1\n  ${ogTags}`);

  // Keep initial visible hero/closing text in sync for non-JS crawlers.
  out = out.replace(
    /(<h1 class="hero__monogram intro-fade">)[\s\S]*?(<\/h1>)/i,
    `$1${bride.charAt(0).toUpperCase()} <span>&amp;</span> ${groom.charAt(0).toUpperCase()}$2`
  );
  out = out.replace(
    /(<p class="hero__names intro-fade">)[\s\S]*?(<\/p>)/i,
    `$1${couple}$2`
  );
  out = out.replace(
    /(<p class="closing__sign">)[\s\S]*?(<\/p>)/i,
    `$1${couple}$2`
  );
  out = out.replace(
    /(<p class="footer__monogram">)[\s\S]*?(<\/p>)/i,
    `$1${escapeHtml(meta.monogram)}$2`
  );

  return out;
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const filePath = path.join(process.cwd(), "index.html");
    const html = fs.readFileSync(filePath, "utf8");
    const config = await getConfig();
    const meta = buildMeta(config);
    const rendered = inject(html, meta);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.status(200).send(rendered);
  } catch (err) {
    console.error("[api/page]", err);
    res.status(500).send("Gagal memuat halaman");
  }
}
