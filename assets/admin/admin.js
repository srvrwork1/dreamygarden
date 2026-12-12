/* Admin dashboard controller for Dreamy Garden.
   Reads/writes config through /api/admin (RBAC enforced server-side) and
   uploads cropped images / audio through Vercel Blob client uploads. */

const MENUS = [
  { key: "couple", label: "Pengantin", roles: ["developer", "pro"] },
  { key: "events", label: "Wedding Event", roles: ["developer", "pro"] },
  { key: "journey", label: "Our Journey", roles: ["developer", "pro"] },
  { key: "album", label: "Album", roles: ["developer", "pro"] },
  { key: "gift", label: "Wedding Gift", roles: ["developer", "pro"] },
  { key: "rsvp", label: "RSVP", roles: ["developer"] },
  { key: "guests", label: "Tamu Undangan", roles: ["developer", "pro", "client"] },
  { key: "clients", label: "Kelola Client", roles: ["developer"] }
];

const ICONS = {
  couple:
    '<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
  events:
    '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  journey:
    '<path d="M4 18h4l4-6 4 3 4-9"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/>',
  album:
    '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l4.5-4 3.5 3 3-3 5 4.5"/>',
  gift:
    '<rect x="3.5" y="8" width="17" height="12" rx="1.5"/><path d="M3.5 12h17M12 8v12"/><path d="M12 8c-1.5-3-4-3-4-1.2C8 8 10 8 12 8Zm0 0c1.5-3 4-3 4-1.2C16 8 14 8 12 8Z"/>',
  rsvp:
    '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/>',
  guests:
    '<circle cx="9" cy="9" r="2.6"/><path d="M3.5 19c0-3 2.4-5 5.5-5s5.5 2 5.5 5"/><path d="M16 7.5a2.4 2.4 0 0 1 0 4.7M17 14.2c2.2.4 3.8 2.2 3.8 4.8"/>',
  clients:
    '<circle cx="8" cy="9" r="3"/><path d="M14.5 14.5a3 3 0 1 0 0-6"/><path d="M14.5 14.5V21M14.5 18h3"/>'
};

const state = {
  session: null,
  data: null,
  active: null
};

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const loginUsername = document.getElementById("loginUsername");
const loginPassword = document.getElementById("loginPassword");
const loginError = document.getElementById("loginError");
const loginSubmit = document.getElementById("loginSubmit");
const sidebar = document.getElementById("sidebar");
const sidebarNav = document.getElementById("sidebarNav");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const logoutBtn = document.getElementById("logoutBtn");
const pageTitle = document.getElementById("pageTitle");
const roleBadge = document.getElementById("roleBadge");
const userInfo = document.getElementById("userInfo");
const content = document.getElementById("content");
const toastEl = document.getElementById("toast");
const cropModal = document.getElementById("cropModal");
const cropImage = document.getElementById("cropImage");
const cropTitle = document.getElementById("cropTitle");
const cropConfirm = document.getElementById("cropConfirm");
const cropCancel = document.getElementById("cropCancel");
const confirmModal = document.getElementById("confirmModal");
const confirmTitle = document.getElementById("confirmTitle");
const confirmMessage = document.getElementById("confirmMessage");
const confirmOk = document.getElementById("confirmOk");
const confirmCancel = document.getElementById("confirmCancel");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

function rid() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
}

function getPath(obj, path) {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function setPath(obj, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const target = keys.reduce((acc, key) => {
    if (acc[key] == null || typeof acc[key] !== "object") acc[key] = {};
    return acc[key];
  }, obj);
  target[last] = value;
}

function parseAspect(value) {
  if (!value) return 1;
  const str = String(value);
  if (str.includes("/")) {
    const [a, b] = str.split("/").map(Number);
    if (a && b) return a / b;
  }
  return Number(str) || 1;
}

function roleLabel(role) {
  if (role === "developer") return "Developer";
  if (role === "pro") return "Client Pro";
  return "Client";
}

function head(title, subtitle) {
  return `<div class="panel__head"><h3>${esc(title)}</h3><p>${esc(subtitle)}</p></div>`;
}

function textField(label, path, value, type = "text", wrap = "", placeholder = "") {
  return `<div class="field ${wrap}">
    <label>${esc(label)}</label>
    <input type="${type}" data-k="${esc(path)}" value="${esc(value)}" placeholder="${esc(placeholder)}">
  </div>`;
}

function textareaField(label, path, value, wrap = "") {
  return `<div class="field ${wrap}">
    <label>${esc(label)}</label>
    <textarea data-k="${esc(path)}">${esc(value)}</textarea>
  </div>`;
}

function val(path) {
  const node = content.querySelector(`[data-k="${path}"]`);
  return node ? node.value.trim() : "";
}

function setBusy(btn, busy) {
  if (!btn) return;
  if (busy) {
    btn.dataset.label = btn.textContent;
    btn.textContent = "Memproses...";
    btn.disabled = true;
  } else {
    if (btn.dataset.label) {
      btn.textContent = btn.dataset.label;
      delete btn.dataset.label;
    }
    btn.disabled = false;
  }
}

function show(el) { el.hidden = false; }
function hide(el) { el.hidden = true; }

let toastTimer = null;
function toast(message, type = "success") {
  toastEl.textContent = message;
  toastEl.classList.toggle("is-error", type === "error");
  toastEl.hidden = false;
  requestAnimationFrame(() => toastEl.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("is-visible");
    setTimeout(() => { toastEl.hidden = true; }, 220);
  }, 2800);
}

async function api(path, options = {}) {
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers
  });
  let json = null;
  try { json = await res.json(); } catch { /* ignore */ }
  if (!res.ok) {
    if (res.status === 401) handleUnauthenticated();
    throw new Error((json && json.error) || `Permintaan gagal (${res.status})`);
  }
  return json;
}

/* ------------------------------------------------------------------ */
/* Auth flow                                                           */
/* ------------------------------------------------------------------ */

function showLoginView() {
  hide(dashboardView);
  show(loginView);
  sidebar.classList.remove("is-open");
  sidebarOverlay.classList.remove("is-open");
}

function handleUnauthenticated() {
  state.session = null;
  state.data = null;
  showLoginView();
  toast("Sesi berakhir, silakan login kembali.", "error");
}

async function enterDashboard() {
  hide(loginView);
  show(dashboardView);
  roleBadge.textContent = roleLabel(state.session.role);
  userInfo.innerHTML = `<strong>${esc(state.session.username)}</strong><span>${roleLabel(
    state.session.role
  )}</span>`;
  const allowed = MENUS.filter((m) => m.roles.includes(state.session.role));
  state.active = allowed.length ? allowed[0].key : "guests";
  renderNav();
  await loadData();
  renderActive();
}

async function loadData() {
  const res = await api("/api/admin?resource=all");
  state.data = res.data;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = loginUsername.value.trim();
  const password = loginPassword.value;
  if (!username || !password) return;

  loginError.hidden = true;
  loginSubmit.disabled = true;
  loginSubmit.textContent = "Memproses...";
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ username, password })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Login gagal");
    state.session = { username: json.username, role: json.role };
    loginPassword.value = "";
    await enterDashboard();
  } catch (err) {
    loginError.textContent = err.message;
    loginError.hidden = false;
  } finally {
    loginSubmit.disabled = false;
    loginSubmit.textContent = "Masuk";
  }
});

logoutBtn.addEventListener("click", async () => {
  try { await api("/api/auth/logout", { method: "POST" }); } catch { /* ignore */ }
  state.session = null;
  state.data = null;
  loginUsername.value = "";
  loginPassword.value = "";
  showLoginView();
  toast("Anda telah logout");
});

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

function renderNav() {
  const items = MENUS.filter((m) => m.roles.includes(state.session.role));
  sidebarNav.innerHTML = items
    .map((m) => {
      const active = m.key === state.active ? " is-active" : "";
      return `<button type="button" class="nav-item${active}" data-menu="${m.key}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[m.key] || ""}</svg>
        <span>${esc(m.label)}</span>
      </button>`;
    })
    .join("");
}

function selectMenu(key) {
  if (!MENUS.some((m) => m.key === key && m.roles.includes(state.session.role))) return;
  state.active = key;
  renderNav();
  renderActive();
  sidebar.classList.remove("is-open");
  sidebarOverlay.classList.remove("is-open");
}

menuToggle.addEventListener("click", () => {
  sidebar.classList.toggle("is-open");
  sidebarOverlay.classList.toggle("is-open");
});

sidebarOverlay.addEventListener("click", () => {
  sidebar.classList.remove("is-open");
  sidebarOverlay.classList.remove("is-open");
});

sidebarNav.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-menu]");
  if (btn) selectMenu(btn.dataset.menu);
});

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function renderActive() {
  const menu = MENUS.find((m) => m.key === state.active);
  if (!menu) return;
  pageTitle.textContent = menu.label;
  switch (state.active) {
    case "couple": renderCouple(); break;
    case "events": renderEvents(); break;
    case "journey": renderJourney(); break;
    case "album": renderAlbum(); break;
    case "gift": renderGift(); break;
    case "rsvp": renderRsvp(); break;
    case "guests": renderGuests(); break;
    case "clients": renderClients(); break;
    default: content.innerHTML = "";
  }
}

function imgPreview(path, wide = false) {
  const url = getPath(state.data, path);
  const cls = wide ? "media__preview media__preview--wide" : "media__preview";
  return `<div class="${cls}" data-preview-wrap="${esc(path)}">${
    url ? `<img src="${esc(url)}" alt="Pratinjau">` : `<span>Belum ada foto</span>`
  }</div>`;
}

function refreshPreview(path) {
  const wrap = content.querySelector(`[data-preview-wrap="${path}"]`);
  if (!wrap) return;
  const url = getPath(state.data, path);
  wrap.innerHTML = url
    ? `<img src="${esc(url)}" alt="Pratinjau">`
    : `<span>Belum ada foto</span>`;
}

function personCard(key, title, person) {
  const path = `couple.${key}.photo`;
  return `<div class="subpanel">
    <div class="subpanel__title">${esc(title)}</div>
    <div class="media">
      ${imgPreview(path)}
      <div class="media__controls">
        <button type="button" class="btn btn--soft btn--sm" data-img-upload="${esc(path)}" data-aspect="3/4">Pilih &amp; Crop Foto</button>
        <button type="button" class="btn btn--ghost btn--sm" data-img-remove="${esc(path)}">Hapus Foto</button>
        <span class="field__hint">Rasio 3:4 · JPG/PNG · maks 8MB</span>
      </div>
    </div>
    <div class="grid grid--2" style="margin-top:16px">
      ${textField("Nama Panggilan", `couple.${key}.nick`, person.nick)}
      ${textField("Nama Lengkap", `couple.${key}.full`, person.full)}
      ${textField("Nama Ayah", `couple.${key}.father`, person.father)}
      ${textField("Nama Ibu", `couple.${key}.mother`, person.mother)}
      ${textField("Tempat Lahir", `couple.${key}.birthplace`, person.birthplace, "text", "span-2")}
    </div>
  </div>`;
}

function renderCouple() {
  const c = state.data.couple || {};
  content.innerHTML = `<div class="panel">
    ${head("Pengantin", "Perbarui data kedua mempelai yang tampil pada halaman undangan.")}
    <div class="grid grid--2">
      ${personCard("bride", "Mempelai Wanita", c.bride || {})}
      ${personCard("groom", "Mempelai Pria", c.groom || {})}
    </div>
    <div class="actions"><button class="btn btn--primary" data-save="couple">Simpan Perubahan</button></div>
  </div>`;
}

function eventCard(key, title, ev) {
  ev = ev || {};
  return `<div class="subpanel">
    <div class="subpanel__title">${esc(title)}
      <label class="check">
        <input type="checkbox" data-check="events.${key}.enabled" ${ev.enabled === false ? "" : "checked"}>
        Tampilkan
      </label>
    </div>
    <div class="grid grid--2">
      ${textField("Judul Acara", `events.${key}.title`, ev.title)}
      ${textField("Tanggal", `events.${key}.date`, ev.date, "date")}
      ${textField("Jam Mulai", `events.${key}.start`, ev.start, "time")}
      ${textField("Jam Selesai", `events.${key}.end`, ev.end, "time")}
      ${textField("Lokasi / Venue", `events.${key}.venue`, ev.venue)}
      ${textField("Google Maps URL", `events.${key}.mapUrl`, ev.mapUrl, "url")}
      ${textField("Alamat Lengkap", `events.${key}.address`, ev.address, "text", "span-2")}
      ${textField("Latitude (opsional)", `events.${key}.lat`, ev.lat)}
      ${textField("Longitude (opsional)", `events.${key}.lng`, ev.lng)}
    </div>
  </div>`;
}

function audioBoxMarkup() {
  const music = (state.data.events && state.data.events.music) || { url: "", title: "" };
  return `<div class="audio-box">
    ${music.url ? `<audio controls preload="none" src="${esc(music.url)}"></audio>` : ""}
    <span class="audio-meta">
      <strong>${esc(music.title || (music.url ? "Musik latar" : "Belum ada musik"))}</strong>
      ${music.url ? "File audio aktif" : "Unggah file MP3/WAV maks 8MB"}
    </span>
    <div class="media__controls">
      <div class="row">
        <button type="button" class="btn btn--soft btn--sm" data-audio-upload>Upload Audio</button>
        ${music.url ? `<button type="button" class="btn btn--ghost btn--sm" data-audio-remove>Hapus</button>` : ""}
      </div>
    </div>
  </div>`;
}

function renderEvents() {
  const e = state.data.events || {};
  content.innerHTML = `<div class="panel">
    ${head("Wedding Event", "Atur jadwal akad &amp; resepsi, serta musik latar undangan.")}
    ${eventCard("akad", "Akad Nikah", e.akad)}
    ${eventCard("resepsi", "Resepsi", e.resepsi)}
    <div class="subpanel">
      <div class="subpanel__title">Musik Latar</div>
      <p class="field__hint" style="margin-bottom:12px">Musik akan diputar otomatis setelah tamu menekan "Buka Undangan" dan berulang terus.</p>
      ${textField("Judul Musik (opsional)", "events.music.title", (e.music && e.music.title) || "", "text", "", "Contoh: Perfect - Ed Sheeran")}
      <div id="musicBox" style="margin-top:12px">${audioBoxMarkup()}</div>
    </div>
    <div class="actions"><button class="btn btn--primary" data-save="events">Simpan Perubahan</button></div>
  </div>`;
}

function journeyCard(item, index, total) {
  item = item || {};
  const last = total - 1;
  return `<div class="list-card" data-item="journey">
    <div class="list-card__head">
      <strong>Item ${index + 1}</strong>
      <div class="list-card__tools">
        <button type="button" class="icon-btn" data-move="up" data-index="${index}" ${index === 0 ? "disabled" : ""} title="Naik">&uarr;</button>
        <button type="button" class="icon-btn" data-move="down" data-index="${index}" ${index === last ? "disabled" : ""} title="Turun">&darr;</button>
        <button type="button" class="icon-btn icon-btn--danger" data-del="journey" data-index="${index}" title="Hapus">&times;</button>
      </div>
    </div>
    <div class="grid grid--2">
      <div class="field"><label>Tahun</label><input type="text" data-field="year" value="${esc(item.year)}" placeholder="2024"></div>
      <div class="field"><label>Judul</label><input type="text" data-field="title" value="${esc(item.title)}" placeholder="Judul momen"></div>
      <div class="field span-2"><label>Deskripsi</label><textarea data-field="text" placeholder="Ceritakan momen ini...">${esc(item.text)}</textarea></div>
    </div>
  </div>`;
}

function renderJourney() {
  const j = state.data.journey || { title: "", subtitle: "", items: [] };
  const items = Array.isArray(j.items) ? j.items : [];
  content.innerHTML = `<div class="panel">
    ${head("Our Journey", "Kelola linimasa kisah perjalanan Anda.")}
    <div class="grid grid--2">
      ${textField("Judul Section", "journey.title", j.title)}
      ${textField("Subjudul", "journey.subtitle", j.subtitle)}
    </div>
    <div style="margin:22px 0 12px"><strong style="color:#2f4a3c">Item Perjalanan</strong></div>
    <div class="list">
      ${items.map((it, i) => journeyCard(it, i, items.length)).join("")}
    </div>
    <button type="button" class="btn btn--soft btn--sm" style="margin-top:14px" data-add="journey">+ Tambah Item</button>
    <div class="actions"><button class="btn btn--primary" data-save="journey">Simpan Perubahan</button></div>
  </div>`;
}

function albumCard(photo, index) {
  photo = photo || {};
  return `<div class="album-item" data-item="album">
    <img class="album-item__img" src="${esc(photo.url)}" alt="Foto album">
    <div class="album-item__body">
      <input type="text" data-field="caption" value="${esc(photo.caption)}" placeholder="Caption foto (opsional)">
      <button type="button" class="btn btn--ghost btn--sm btn--block" data-del="album" data-index="${index}">Hapus Foto</button>
    </div>
  </div>`;
}

function renderAlbum() {
  const a = state.data.album || { title: "", subtitle: "", photos: [] };
  const photos = Array.isArray(a.photos) ? a.photos : [];
  content.innerHTML = `<div class="panel">
    ${head("Album", "Kelola foto galeri kenangan pada undangan.")}
    <div class="grid grid--2">
      ${textField("Judul Section", "album.title", a.title)}
      ${textField("Subjudul", "album.subtitle", a.subtitle)}
    </div>
    <div style="margin:22px 0 12px"><strong style="color:#2f4a3c">Foto Galeri</strong></div>
    <div class="album-grid">
      ${photos.map((p, i) => albumCard(p, i)).join("")}
      <button type="button" class="album-add" data-add="album">
        <span>+</span><span>Tambah Foto</span>
      </button>
    </div>
    <div class="actions"><button class="btn btn--primary" data-save="album">Simpan Perubahan</button></div>
  </div>`;
}

function giftCard(account, index) {
  account = account || {};
  return `<div class="list-card" data-item="gift">
    <div class="list-card__head">
      <strong>Rekening ${index + 1}</strong>
      <div class="list-card__tools">
        <button type="button" class="icon-btn icon-btn--danger" data-del="gift" data-index="${index}" title="Hapus">&times;</button>
      </div>
    </div>
    <div class="grid grid--3">
      <div class="field"><label>Bank / E-Wallet</label><input type="text" data-field="bank" value="${esc(account.bank)}" placeholder="Bank Mandiri"></div>
      <div class="field"><label>Nomor Rekening</label><input type="text" data-field="number" value="${esc(account.number)}" placeholder="1234567890"></div>
      <div class="field"><label>Atas Nama</label><input type="text" data-field="holder" value="${esc(account.holder)}" placeholder="a.n. Nama"></div>
    </div>
  </div>`;
}

function renderGift() {
  const g = state.data.gift || { title: "", subtitle: "", accounts: [] };
  const accounts = Array.isArray(g.accounts) ? g.accounts : [];
  content.innerHTML = `<div class="panel">
    ${head("Wedding Gift", "Kelola rekening atau e-wallet untuk kado digital.")}
    <div class="grid grid--2">
      ${textField("Judul Section", "gift.title", g.title)}
      ${textField("Subjudul", "gift.subtitle", g.subtitle)}
    </div>
    <div style="margin:22px 0 12px"><strong style="color:#2f4a3c">Rekening / E-Wallet</strong></div>
    <div class="list">${accounts.map((a, i) => giftCard(a, i)).join("")}</div>
    <button type="button" class="btn btn--soft btn--sm" style="margin-top:14px" data-add="gift">+ Tambah Rekening</button>
    <div class="actions"><button class="btn btn--primary" data-save="gift">Simpan Perubahan</button></div>
  </div>`;
}

function rsvpCard(wish) {
  const attend = wish.attend || "Hadir";
  const badgeClass =
    attend === "Tidak Hadir" ? "badge--tidak" : attend === "Masih Ragu" ? "badge--ragu" : "badge--hadir";
  let when = "";
  try {
    when = new Date(wish.date).toLocaleString("id-ID", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  } catch { when = ""; }
  return `<div class="rsvp-card">
    <div class="rsvp-card__top">
      <span class="rsvp-card__name">${esc(wish.name)}</span>
      <div class="rsvp-card__meta">
        <span class="badge ${badgeClass}">${esc(attend)}</span>
        <span>${Number(wish.guests) || 1} tamu</span>
        ${when ? `<span>${esc(when)}</span>` : ""}
        <button type="button" class="icon-btn icon-btn--danger" data-rsvp-del="${esc(wish.id)}" title="Hapus">&times;</button>
      </div>
    </div>
    <p class="rsvp-card__msg">${esc(wish.message)}</p>
  </div>`;
}

function renderRsvp() {
  const wishes = (state.data.rsvp && state.data.rsvp.wishes) || [];
  content.innerHTML = `<div class="panel">
    ${head("RSVP", "Lihat dan kelola ucapan &amp; doa yang masuk dari tamu.")}
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px">
      <button class="btn btn--ghost btn--sm" data-rsvp-refresh>Muat Ulang</button>
      <button class="btn btn--danger btn--sm" data-rsvp-clear ${wishes.length ? "" : "disabled"}>Hapus Semua Ucapan</button>
    </div>
    ${wishes.length ? `<div class="rsvp-list">${wishes.map(rsvpCard).join("")}</div>` : `<div class="empty">Belum ada ucapan yang masuk.</div>`}
  </div>`;
}

function guestRow(guest) {
  guest = guest || {};
  return `<div class="guest-row" data-item="guests" data-id="${esc(guest.id)}">
    <input type="text" data-field="name" value="${esc(guest.name)}" placeholder="Nama tamu">
    <div class="guest-row__tools">
      <button type="button" class="btn btn--primary btn--sm" data-copy-msg>Salin Pesan</button>
      <button type="button" class="btn btn--ghost btn--sm" data-copy-link>Salin Link</button>
      <button type="button" class="btn btn--soft btn--sm" data-copy-wa>WhatsApp</button>
      <button type="button" class="icon-btn icon-btn--danger" data-del="guests" data-id="${esc(guest.id)}" title="Hapus">&times;</button>
    </div>
  </div>`;
}

const DEFAULT_GUEST_TEMPLATE = `Assalamu'alaikum Warahmatullahi Wabarakatuh / Salam Sejahtera,

Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i *[Nama Tamu]* untuk menghadiri acara pernikahan kami:

*[Nama Mempelai Pria] & [Nama Mempelai Wanita]*

Detail undangan lengkap, waktu, serta lokasi acara dapat diakses melalui tautan berikut:
?? [Masukkan Link Undangan]

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Mohon maaf apabila pengiriman pesan ini kurang berkenan.

Terima kasih.
Wassalamu'alaikum Warahmatullahi Wabarakatuh.`;

function renderGuests() {
  const guests = Array.isArray(state.data.guests) ? state.data.guests : [];
  const gm = state.data.guestMessage || {};
  const tpl = typeof gm.template === "string" && gm.template ? gm.template : DEFAULT_GUEST_TEMPLATE;
  content.innerHTML = `<div class="panel panel--guest-template">
    ${head("Template Pesan Undangan", "Atur teks undangan yang otomatis disertakan saat menyalin link tamu.")}
    <div class="field">
      <textarea id="guestMessageTemplate" rows="12" style="min-height:240px;line-height:1.7">${esc(tpl)}</textarea>
    </div>
    <div class="notice notice--info" style="margin-top:10px">
      <div><strong>Variabel otomatis:</strong> <code>[Nama Tamu]</code>, <code>[Nama Mempelai Pria]</code>, <code>[Nama Mempelai Wanita]</code>, <code>[Masukkan Link Undangan]</code></div>
      <div style="margin-top:8px"><button type="button" class="btn btn--ghost btn--sm" id="guestTplReset">Reset ke Default</button></div>
    </div>
    <div class="actions"><button class="btn btn--primary" id="guestTplSave" data-save-guest-template disabled>Simpan Perubahan</button></div>
  </div>

  <div class="panel" style="margin-top:18px">
    ${head("Tamu Undangan", "Kelola daftar nama tamu dan bagikan link undangan personal.")}
    <div class="notice notice--info">Link undangan otomatis menampilkan nama tamu pada kartu pembuka. Gunakan "Salin Pesan" untuk menyalin pesan + link, atau "Salin Link" untuk URL saja.</div>
    <div class="guest-list" id="guestList">
      ${guests.map(guestRow).join("")}
    </div>
    ${guests.length ? "" : `<div class="empty">Belum ada tamu. Tambahkan nama tamu di bawah.</div>`}
    <button type="button" class="btn btn--soft btn--sm" style="margin-top:14px" data-add="guests">+ Tambah Tamu</button>
    <div class="actions"><button class="btn btn--primary" data-save="guests">Simpan Perubahan</button></div>
  </div>`;

  const ta = document.getElementById("guestMessageTemplate");
  const saveBtn = document.getElementById("guestTplSave");
  const resetBtn = document.getElementById("guestTplReset");
  const initial = tpl;
  if (ta && saveBtn) {
    ta.addEventListener("input", () => { saveBtn.disabled = ta.value === initial; });
  }
  if (resetBtn && ta && saveBtn) {
    resetBtn.addEventListener("click", () => {
      ta.value = DEFAULT_GUEST_TEMPLATE;
      saveBtn.disabled = ta.value === initial;
      ta.focus();
    });
  }
}

function renderClients() {
  const clients = Array.isArray(state.data.clients) ? state.data.clients : [];
  if (clients.length === 0) {
    content.innerHTML = `<div class="panel">
      ${head("Kelola Client", "Buat akun client untuk mengelola undangan.")}
      <div class="notice">Maksimal 1 akun client. <strong>Client Pro</strong> dapat mengelola Pengantin, Wedding Event, Our Journey, Album, Wedding Gift, dan Tamu Undangan. <strong>Client</strong> hanya dapat mengelola Tamu Undangan.</div>
      <div class="client-card">
        <div class="grid grid--2">
          <div class="field"><label>Username</label><input id="clientUsername" type="text" placeholder="minimal 3 karakter"></div>
          <div class="field"><label>Password</label><input id="clientPassword" type="password" placeholder="minimal 6 karakter"></div>
          <div class="field span-2"><label>Tipe Akses</label>
            <select id="clientMode">
              <option value="client">Client</option>
              <option value="pro">Client Pro</option>
            </select>
          </div>
        </div>
        <div class="actions"><button class="btn btn--primary" data-client-create>Buat Akun Client</button></div>
      </div>
    </div>`;
    return;
  }

  const c = clients[0];
  content.innerHTML = `<div class="panel">
    ${head("Kelola Client", "Perbarui akun client yang ada.")}
    <div class="notice">Maksimal 1 akun client. Untuk membuat akun baru, hapus akun lama terlebih dahulu.</div>
    <div class="client-card">
      <div class="grid grid--2">
        <div class="field"><label>Username</label><input id="clientUsername" type="text" value="${esc(c.username)}"></div>
        <div class="field"><label>Tipe Akses</label>
          <select id="clientMode">
            <option value="client" ${c.mode === "client" ? "selected" : ""}>Client</option>
            <option value="pro" ${c.mode === "pro" ? "selected" : ""}>Client Pro</option>
          </select>
        </div>
        <div class="field span-2"><label>Password Baru (opsional)</label><input id="clientPassword" type="password" placeholder="Kosongkan jika tidak diubah"></div>
      </div>
      <div class="actions">
        <button class="btn btn--danger btn--sm" data-client-delete>Hapus Akun</button>
        <button class="btn btn--primary btn--sm" data-client-save>Simpan</button>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Sync DOM -> state                                                   */
/* ------------------------------------------------------------------ */

function syncCouple() {
  for (const key of ["bride", "groom"]) {
    const person = state.data.couple[key] || {};
    for (const field of ["nick", "full", "father", "mother", "birthplace"]) {
      person[field] = val(`couple.${key}.${field}`);
    }
    state.data.couple[key] = person;
  }
}

function syncEvents() {
  for (const key of ["akad", "resepsi"]) {
    const ev = state.data.events[key] || {};
    const checkbox = content.querySelector(`[data-check="events.${key}.enabled"]`);
    ev.enabled = checkbox ? checkbox.checked : true;
    for (const field of ["title", "date", "start", "end", "venue", "address", "mapUrl", "lat", "lng"]) {
      ev[field] = val(`events.${key}.${field}`);
    }
    state.data.events[key] = ev;
  }
  if (!state.data.events.music) state.data.events.music = { url: "", title: "" };
  state.data.events.music.title = val("events.music.title");
}

function syncJourney() {
  state.data.journey.title = val("journey.title");
  state.data.journey.subtitle = val("journey.subtitle");
  state.data.journey.items = [...content.querySelectorAll('[data-item="journey"]')].map((card) => ({
    year: card.querySelector('[data-field="year"]').value.trim(),
    title: card.querySelector('[data-field="title"]').value.trim(),
    text: card.querySelector('[data-field="text"]').value.trim()
  }));
}

function syncAlbum() {
  state.data.album.title = val("album.title");
  state.data.album.subtitle = val("album.subtitle");
  state.data.album.photos = [...content.querySelectorAll('[data-item="album"]')].map((card) => {
    const img = card.querySelector("img");
    return {
      url: img ? img.getAttribute("src") : "",
      caption: card.querySelector('[data-field="caption"]').value.trim()
    };
  });
}

function syncGift() {
  state.data.gift.title = val("gift.title");
  state.data.gift.subtitle = val("gift.subtitle");
  state.data.gift.accounts = [...content.querySelectorAll('[data-item="gift"]')].map((card) => ({
    id: card.dataset.id || rid(),
    bank: card.querySelector('[data-field="bank"]').value.trim(),
    number: card.querySelector('[data-field="number"]').value.trim(),
    holder: card.querySelector('[data-field="holder"]').value.trim()
  }));
}

function syncGuests() {
  state.data.guests = [...content.querySelectorAll('[data-item="guests"]')].map((row) => ({
    id: row.dataset.id || rid(),
    name: row.querySelector('[data-field="name"]').value.trim()
  }));
}

const SYNC = {
  couple: syncCouple,
  events: syncEvents,
  journey: syncJourney,
  album: syncAlbum,
  gift: syncGift,
  guests: syncGuests
};

function syncActive() {
  const fn = SYNC[state.active];
  if (fn) fn();
}

/* ------------------------------------------------------------------ */
/* Save                                                                */
/* ------------------------------------------------------------------ */

async function saveResource(resource, btn) {
  try {
    const sync = SYNC[resource];
    if (sync) sync();
    setBusy(btn, true);
    const payload = resource === "guests" ? state.data.guests : state.data[resource];
    const res = await api(`/api/admin?resource=${encodeURIComponent(resource)}`, {
      method: "PUT",
      body: JSON.stringify({ data: payload })
    });
    if (res && res[resource] !== undefined) state.data[resource] = res[resource];
    if (res && res.guests !== undefined) state.data.guests = res.guests;
    toast("Perubahan berhasil disimpan");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
    setBusy(btn, false);
  }
}

/* ------------------------------------------------------------------ */
/* Media pickers, cropper & upload                                     */
/* ------------------------------------------------------------------ */

let cropper = null;
let cropState = null;

function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    let settled = false;
    const finish = (file) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(file);
    };
    input.addEventListener("change", () => {
      finish(input.files && input.files[0] ? input.files[0] : null);
    });
    input.addEventListener("cancel", () => finish(null));
    document.body.appendChild(input);
    input.click();
  });
}

function openCrop(file, aspect) {
  if (typeof window.Cropper === "undefined") return Promise.resolve(file);
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    cropImage.src = objectUrl;
    cropTitle.textContent = "Sesuaikan Foto";
    show(cropModal);

    const settle = (result) => {
      if (cropper) { cropper.destroy(); cropper = null; }
      URL.revokeObjectURL(objectUrl);
      cropImage.removeAttribute("src");
      hide(cropModal);
      cropState = null;
      resolve(result);
    };
    cropState = { settle };

    cropImage.onload = () => {
      if (cropper) cropper.destroy();
      cropper = new window.Cropper(cropImage, {
        aspectRatio: aspect,
        viewMode: 1,
        autoCropArea: 1,
        background: false,
        responsive: true,
        guides: false
      });
    };
  });
}

cropConfirm.addEventListener("click", () => {
  if (!cropState) return;
  if (!cropper) { cropState.settle(null); return; }
  const canvas = cropper.getCroppedCanvas({ maxWidth: 1600, maxHeight: 1600, imageSmoothingQuality: "high" });
  if (!canvas) { cropState.settle(null); return; }
  canvas.toBlob((blob) => cropState && cropState.settle(blob), "image/jpeg", 0.9);
});

cropCancel.addEventListener("click", () => {
  if (cropState) cropState.settle(null);
});

function mediaPath(kind, ext) {
  return `media/${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}

async function uploadBlob(blob, pathname) {
  let uploadPresigned;
  try {
    const mod = await import("https://esm.sh/@vercel/blob@2/client");
    uploadPresigned = mod.uploadPresigned;
  } catch {
    throw new Error("Gagal memuat modul upload. Periksa koneksi internet.");
  }
  if (typeof uploadPresigned !== "function") throw new Error("Modul upload tidak tersedia.");
  const result = await uploadPresigned(pathname, blob, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: blob.type || undefined
  });
  if (!result || !result.url) throw new Error("Upload gagal, silakan coba lagi.");
  return result.url;
}

async function pickImage(path, aspect) {
  const file = await pickFile("image/*");
  if (!file) return;
  const blob = await openCrop(file, aspect);
  if (!blob) return;
  try {
    toast("Mengunggah foto...");
    const url = await uploadBlob(blob, mediaPath("images", "jpg"));
    setPath(state.data, path, url);
    refreshPreview(path);
    toast("Foto berhasil diunggah");
  } catch (err) {
    toast(err.message, "error");
  }
}

async function addAlbumPhoto() {
  syncAlbum();
  const file = await pickFile("image/*");
  if (!file) return;
  const blob = await openCrop(file, 4 / 3);
  if (!blob) return;
  try {
    toast("Mengunggah foto...");
    const url = await uploadBlob(blob, mediaPath("images", "jpg"));
    state.data.album.photos.push({ url, caption: "" });
    renderActive();
    toast("Foto ditambahkan");
  } catch (err) {
    toast(err.message, "error");
  }
}

function refreshMusicBox() {
  const box = document.getElementById("musicBox");
  if (box) box.innerHTML = audioBoxMarkup();
}

async function pickAudio() {
  const file = await pickFile("audio/*,.mp3,.wav,.ogg,.m4a");
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    toast("Ukuran audio maksimal 8MB", "error");
    return;
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!["mp3", "wav", "ogg", "m4a"].includes(ext)) {
    toast("Format audio harus MP3, WAV, OGG, atau M4A", "error");
    return;
  }
  try {
    toast("Mengunggah audio...");
    const url = await uploadBlob(file, mediaPath("audio", ext));
    state.data.events.music = state.data.events.music || { url: "", title: "" };
    state.data.events.music.url = url;
    const titleInput = content.querySelector('[data-k="events.music.title"]');
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = file.name.replace(/\.[^.]+$/, "");
      state.data.events.music.title = titleInput.value;
    }
    refreshMusicBox();
    toast("Audio berhasil diunggah");
  } catch (err) {
    toast(err.message, "error");
  }
}

/* ------------------------------------------------------------------ */
/* Collections actions                                                 */
/* ------------------------------------------------------------------ */

async function handleAdd(kind) {
  if (kind === "album") { await addAlbumPhoto(); return; }
  syncActive();
  if (kind === "journey") {
    state.data.journey.items.push({ year: "", title: "", text: "" });
  } else if (kind === "gift") {
    state.data.gift.accounts.push({ id: rid(), bank: "", number: "", holder: "" });
  } else if (kind === "guests") {
    state.data.guests.push({ id: rid(), name: "" });
  }
  renderActive();
  if (kind === "guests") {
    const inputs = content.querySelectorAll('[data-item="guests"] [data-field="name"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }
}

function handleDelete(kind, btn) {
  syncActive();
  if (kind === "guests") {
    const id = btn.dataset.id;
    state.data.guests = state.data.guests.filter((g) => g.id !== id);
  } else {
    const index = Number(btn.dataset.index);
    const list =
      kind === "journey" ? state.data.journey.items :
      kind === "album" ? state.data.album.photos :
      kind === "gift" ? state.data.gift.accounts : null;
    if (list && index >= 0) list.splice(index, 1);
  }
  renderActive();
}

function handleMove(direction, index) {
  syncActive();
  const items = state.data.journey.items;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= items.length) return;
  const tmp = items[index];
  items[index] = items[target];
  items[target] = tmp;
  renderActive();
}

/* ------------------------------------------------------------------ */
/* RSVP actions                                                        */
/* ------------------------------------------------------------------ */

async function deleteWish(id) {
  try {
    const res = await api(`/api/admin?resource=rsvp&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    state.data.rsvp = { wishes: res.wishes || [] };
    toast("Ucapan dihapus");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
  }
}

async function clearWishes() {
  const ok = await askConfirm("Hapus semua ucapan?", "Seluruh ucapan & doa dari tamu akan dihapus permanen.", "Hapus Semua");
  if (!ok) return;
  try {
    const res = await api("/api/admin?resource=rsvp&all=1", { method: "DELETE" });
    state.data.rsvp = { wishes: res.wishes || [] };
    toast("Semua ucapan dihapus");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
  }
}

async function refreshData() {
  try {
    await loadData();
    renderActive();
    toast("Data dimuat ulang");
  } catch (err) {
    toast(err.message, "error");
  }
}

/* ------------------------------------------------------------------ */
/* Guests: link & WhatsApp                                             */
/* ------------------------------------------------------------------ */

function guestLink(name) {
  return `${window.location.origin}/?to=${encodeURIComponent(name)}`;
}

function activeGuestTemplate() {
  const gm = state.data && state.data.guestMessage;
  const tpl = gm && typeof gm.template === "string" && gm.template.trim() ? gm.template : DEFAULT_GUEST_TEMPLATE;
  return tpl;
}

function inviteMessage(name, link) {
  const couple = (state.data && state.data.couple) || {};
  const groom = couple.groom || {};
  const bride = couple.bride || {};
  const groomName = groom.nick || groom.full || "Mempelai Pria";
  const brideName = bride.nick || bride.full || "Mempelai Wanita";
  return activeGuestTemplate()
    .replace(/\[Nama Tamu\]/g, name)
    .replace(/\[Nama Mempelai Pria\]/g, groomName)
    .replace(/\[Nama Mempelai Wanita\]/g, brideName)
    .replace(/\[Masukkan Link Undangan\]/g, link);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
  }
}

async function handleGuestShare(btn, mode) {
  const row = btn.closest('[data-item="guests"]');
  const name = row ? row.querySelector('[data-field="name"]').value.trim() : "";
  if (!name) {
    toast("Isi nama tamu terlebih dahulu", "error");
    return;
  }
  const link = guestLink(name);
  const msg = inviteMessage(name, link);
  if (mode === "wa") {
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  } else if (mode === "message") {
    await copyText(msg);
    toast(`Pesan & link undangan untuk ${name} berhasil disalin`);
  } else {
    await copyText(link);
    toast("Link undangan disalin");
  }
}

async function saveGuestTemplate(btn) {
  try {
    const ta = document.getElementById("guestMessageTemplate");
    const template = ta ? ta.value : "";
    if (!template.trim()) { toast("Template pesan tidak boleh kosong", "error"); return; }
    setBusy(btn, true);
    const res = await api("/api/admin?resource=guestMessage", {
      method: "PUT",
      body: JSON.stringify({ data: { template } })
    });
    if (res && res.guestMessage) state.data.guestMessage = res.guestMessage;
    toast("Template pesan berhasil disimpan");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
    setBusy(btn, false);
  }
}

/* ------------------------------------------------------------------ */
/* Clients actions                                                     */
/* ------------------------------------------------------------------ */

async function createClient(btn) {
  const username = document.getElementById("clientUsername").value.trim();
  const password = document.getElementById("clientPassword").value;
  const mode = document.getElementById("clientMode").value;
  if (username.length < 3) { toast("Username minimal 3 karakter", "error"); return; }
  if (password.length < 6) { toast("Password minimal 6 karakter", "error"); return; }
  try {
    setBusy(btn, true);
    const res = await api("/api/admin?resource=clients", {
      method: "POST",
      body: JSON.stringify({ data: { username, password, mode } })
    });
    state.data.clients = res.clients || [];
    toast("Akun client berhasil dibuat");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
    setBusy(btn, false);
  }
}

async function saveClient(btn) {
  const client = (state.data.clients || [])[0];
  if (!client) return;
  const username = document.getElementById("clientUsername").value.trim();
  const password = document.getElementById("clientPassword").value;
  const mode = document.getElementById("clientMode").value;
  if (username.length < 3) { toast("Username minimal 3 karakter", "error"); return; }
  if (password && password.length < 6) { toast("Password minimal 6 karakter", "error"); return; }
  try {
    setBusy(btn, true);
    const res = await api("/api/admin?resource=clients", {
      method: "PUT",
      body: JSON.stringify({ data: { id: client.id, username, password, mode } })
    });
    state.data.clients = res.clients || [];
    toast("Akun client diperbarui");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
    setBusy(btn, false);
  }
}

async function deleteClient(btn) {
  const client = (state.data.clients || [])[0];
  if (!client) return;
  const ok = await askConfirm("Hapus akun client?", `Akun "${client.username}" akan dihapus permanen.`, "Hapus Akun");
  if (!ok) return;
  try {
    setBusy(btn, true);
    const res = await api(`/api/admin?resource=clients&id=${encodeURIComponent(client.id)}`, { method: "DELETE" });
    state.data.clients = res.clients || [];
    toast("Akun client dihapus");
    renderActive();
  } catch (err) {
    toast(err.message, "error");
    setBusy(btn, false);
  }
}

/* ------------------------------------------------------------------ */
/* Confirm modal                                                       */
/* ------------------------------------------------------------------ */

let confirmResolve = null;

function askConfirm(title, message, okLabel) {
  return new Promise((resolve) => {
    confirmResolve = resolve;
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOk.textContent = okLabel || "Hapus";
    show(confirmModal);
  });
}

function settleConfirm(value) {
  hide(confirmModal);
  if (confirmResolve) {
    const fn = confirmResolve;
    confirmResolve = null;
    fn(value);
  }
}

confirmOk.addEventListener("click", () => settleConfirm(true));
confirmCancel.addEventListener("click", () => settleConfirm(false));

/* ------------------------------------------------------------------ */
/* Delegated content clicks                                            */
/* ------------------------------------------------------------------ */

content.addEventListener("click", async (event) => {
  const save = event.target.closest("[data-save]");
  if (save) { await saveResource(save.dataset.save, save); return; }

  const imgUpload = event.target.closest("[data-img-upload]");
  if (imgUpload) { await pickImage(imgUpload.dataset.imgUpload, parseAspect(imgUpload.dataset.aspect)); return; }

  const imgRemove = event.target.closest("[data-img-remove]");
  if (imgRemove) {
    setPath(state.data, imgRemove.dataset.imgRemove, "");
    refreshPreview(imgRemove.dataset.imgRemove);
    return;
  }

  const audioUpload = event.target.closest("[data-audio-upload]");
  if (audioUpload) { await pickAudio(); return; }

  const audioRemove = event.target.closest("[data-audio-remove]");
  if (audioRemove) {
    state.data.events.music.url = "";
    refreshMusicBox();
    return;
  }

  const add = event.target.closest("[data-add]");
  if (add) { await handleAdd(add.dataset.add); return; }

  const del = event.target.closest("[data-del]");
  if (del) { handleDelete(del.dataset.del, del); return; }

  const move = event.target.closest("[data-move]");
  if (move) { handleMove(move.dataset.move, Number(move.dataset.index)); return; }

  const rsvpDel = event.target.closest("[data-rsvp-del]");
  if (rsvpDel) { await deleteWish(rsvpDel.dataset.rsvpDel); return; }

  const rsvpClear = event.target.closest("[data-rsvp-clear]");
  if (rsvpClear) { await clearWishes(); return; }

  const rsvpRefresh = event.target.closest("[data-rsvp-refresh]");
  if (rsvpRefresh) { await refreshData(); return; }

  const saveGuestTpl = event.target.closest("[data-save-guest-template]");
  if (saveGuestTpl) { await saveGuestTemplate(saveGuestTpl); return; }

  const copyMsg = event.target.closest("[data-copy-msg]");
  if (copyMsg) { await handleGuestShare(copyMsg, "message"); return; }

  const copyLink = event.target.closest("[data-copy-link]");
  if (copyLink) { await handleGuestShare(copyLink, "link"); return; }

  const copyWa = event.target.closest("[data-copy-wa]");
  if (copyWa) { await handleGuestShare(copyWa, "wa"); return; }

  const clientCreate = event.target.closest("[data-client-create]");
  if (clientCreate) { await createClient(clientCreate); return; }

  const clientSave = event.target.closest("[data-client-save]");
  if (clientSave) { await saveClient(clientSave); return; }

  const clientDelete = event.target.closest("[data-client-delete]");
  if (clientDelete) { await deleteClient(clientDelete); return; }
});

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  try {
    const res = await fetch("/api/auth/session", {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (res.ok) {
      const session = await res.json();
      if (session && session.authenticated) {
        state.session = { username: session.username, role: session.role };
        await enterDashboard();
        return;
      }
    }
  } catch { /* fall through to login */ }
  showLoginView();
}

boot();
