/* =============================================================
   Risa & Daffa â€” Wedding Invitation
   main.js
   -------------------------------------------------------------
   1.  CONFIG (edit couple, dates, accounts & seed wishes here)
   2.  Small utilities (toast, formatting)
   3.  Guest name from URL (?to=)
   4.  Intro timeline (GSAP) + scroll unlock
   5.  Opening button + multi-layer parallax (ScrollTrigger)
   6.  Countdown + "add to calendar" (.ics)
   7.  Copy bank account
   8.  Gallery lightbox
   9.  RSVP form + dynamic wishes
   10.  Our Journey (vertical timeline)
   11. Scroll reveal
   ============================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  /* ===========================================================
     1. CONFIG â€” customize the wedding data here
     =========================================================== */

  // Countdown targets the reception start time below.
  const WEDDING = {
    bride: { nick: "Risa", full: "Risa Amelia Putri" },
    groom: { nick: "Daffa", full: "Daffa Ramadhan" },

    // Times use ISO 8601 with the +07:00 (WIB) offset.
    events: {
      akad: {
        title: "Akad Nikah Risa & Daffa",
        start: "2026-12-20T08:00:00+07:00",
        end: "2026-12-20T10:00:00+07:00",
        location: "Masjid Agung Al-Azhar, Jl. Sisingamangaraja No. 1, Jakarta Selatan",
        description: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir."
      },
      resepsi: {
        title: "Resepsi Pernikahan Risa & Daffa",
        start: "2026-12-20T11:00:00+07:00",
        end: "2026-12-20T14:00:00+07:00",
        location: "The Grand Garden Ballroom, Jl. Kemang Raya No. 12, Jakarta Selatan",
        description: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir."
      }
    },

    // Initial guest wishes shown in the RSVP list.
    seedWishes: [
      {
        name: "Keluarga Hartono",
        attend: "Hadir",
        guests: 2,
        message:
          "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fii khair. Selamat menempuh hidup baru, semoga menjadi keluarga yang penuh berkah.",
        date: new Date("2026-12-01T19:20:00+07:00")
      },
      {
        name: "Nadia & Bagas",
        attend: "Hadir",
        guests: 2,
        message:
          "Selamat ya kalian! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. Sampai jumpa di hari bahagianya!",
        date: new Date("2026-12-02T08:45:00+07:00")
      },
      {
        name: "Tante Wulan",
        attend: "Masih Ragu",
        guests: 1,
        message:
          "Semoga hari besarnya lancar dan penuh berkah. InsyaAllah kami usahakan untuk hadir di acara resepsi.",
        date: new Date("2026-12-03T13:10:00+07:00")
      },
      {
        name: "Rio Pratama",
        attend: "Tidak Hadir",
        guests: 1,
        message:
          "Maaf belum bisa hadir, tetapi doa terbaik selalu menyertai kalian. Bahagia selalu sampai kapan pun!",
        date: new Date("2026-12-04T21:05:00+07:00")
      }
    ]
  };

  /* ===========================================================
     1b. Dynamic configuration from the admin dashboard
     (served by /api/data from Vercel Blob storage). When the API is
     unavailable the page simply keeps the defaults above.
     =========================================================== */
  let PUBLIC_CONFIG = null;

  async function loadPublicConfig() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("/api/data", {
        cache: "no-store",
        signal: controller.signal,
        headers: { Accept: "application/json" }
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  const MONTHS_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function dateParts(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const parts = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return { y: parts[0], m: parts[1], d: parts[2], weekday: DAYS_ID[dt.getUTCDay()] };
  }

  function formatDateID(dateStr) {
    const p = dateParts(dateStr);
    if (!p) return "";
    return p.weekday + ", " + p.d + " " + MONTHS_ID[p.m - 1] + " " + p.y;
  }

  function formatTimeID(timeStr) {
    return (timeStr || "").replace(":", ".");
  }

  function isoFromDate(date, time) {
    if (!date) return "";
    const t = time && /^\d{2}:\d{2}$/.test(time) ? time : "00:00";
    return date + "T" + t + ":00+07:00";
  }

  function applyConfigToWedding(data) {
    if (!data) return;

    const couple = data.couple || {};
    if (couple.bride) {
      if (couple.bride.nick) WEDDING.bride.nick = couple.bride.nick;
      if (couple.bride.full) WEDDING.bride.full = couple.bride.full;
    }
    if (couple.groom) {
      if (couple.groom.nick) WEDDING.groom.nick = couple.groom.nick;
      if (couple.groom.full) WEDDING.groom.full = couple.groom.full;
    }

    const events = data.events || {};
    ["akad", "resepsi"].forEach((key) => {
      const src = events[key];
      if (!src) return;
      const target = WEDDING.events[key];
      if (src.title) target.title = src.title;
      const start = isoFromDate(src.date, src.start);
      const end = isoFromDate(src.date, src.end || src.start);
      if (start) target.start = start;
      if (end) target.end = end;
      const location = [src.venue, src.address].filter(Boolean).join(", ");
      if (location) target.location = location;
    });

    const wishes = data.rsvp && Array.isArray(data.rsvp.wishes) ? data.rsvp.wishes : null;
    if (wishes) {
      WEDDING.seedWishes = wishes.map((w) => ({
        name: w.name || "Tamu",
        attend: w.attend || "Hadir",
        guests: Number(w.guests) || 1,
        message: w.message || "",
        date: new Date(w.date || Date.now())
      }));
    }
  }

  function setSectionText(scope, selector, text) {
    if (!scope || text == null) return;
    const el = scope.querySelector(selector);
    if (el) el.textContent = text;
  }

  function applyCoupleDom(bride, groom) {
    const profiles = document.querySelectorAll("#couple .profile");
    if (profiles.length < 2) return;
    const pairs = [
      { el: profiles[0], data: bride || {}, fallback: WEDDING.bride },
      { el: profiles[1], data: groom || {}, fallback: WEDDING.groom }
    ];
    pairs.forEach(({ el, data, fallback }) => {
      const nameEl = el.querySelector(".profile__name");
      if (nameEl) nameEl.textContent = data.full || fallback.full;

      const parentsEl = el.querySelector(".profile__parents");
      if (parentsEl) {
        const parents = [data.father, data.mother].filter(Boolean).map(escapeHtml);
        if (parents.length) parentsEl.innerHTML = parents.join("<br>");
      }

      const placeEl = el.querySelector(".profile__place");
      if (placeEl && data.birthplace) {
        placeEl.childNodes.forEach((node) => {
          if (node.nodeType === 3) node.nodeValue = "";
        });
        placeEl.appendChild(document.createTextNode(" Lahir di " + data.birthplace));
      }

      const photoEl = el.querySelector(".profile__photo");
      if (photoEl && data.photo) {
        let img = photoEl.querySelector(".profile__photo-img");
        if (!img) {
          img = document.createElement("img");
          img.className = "profile__photo-img";
          photoEl.insertBefore(img, photoEl.firstChild);
        }
        img.alt = data.full || fallback.full;
        img.src = data.photo;
        photoEl.classList.add("has-photo");
      }
    });
  }

  function applyEventsDom(events) {
    const cards = document.querySelectorAll("#wedding-events .event-card");
    [["akad", cards[0]], ["resepsi", cards[1]]].forEach(([key, card]) => {
      const ev = events[key];
      if (!card || !ev) return;
      if (ev.enabled === false) {
        card.style.display = "none";
        return;
      }
      card.style.display = "";
      const kicker = card.querySelector(".event-card__kicker");
      if (kicker && ev.title) kicker.textContent = ev.title;

      const rows = card.querySelectorAll(".event-card__row");
      if (rows[0]) {
        const value = rows[0].querySelector(".event-card__value");
        if (value) value.textContent = formatDateID(ev.date);
      }
      if (rows[1]) {
        const value = rows[1].querySelector(".event-card__value");
        if (value) value.textContent = formatTimeID(ev.start) + " – " + formatTimeID(ev.end) + " WIB";
      }
      if (rows[2]) {
        const value = rows[2].querySelector(".event-card__value");
        if (value) {
          value.innerHTML = escapeHtml(ev.venue || "") +
            (ev.address ? '<br><span class="muted">' + escapeHtml(ev.address) + "</span>" : "");
        }
      }
      const link = card.querySelector("a.btn");
      if (link) {
        let href = ev.mapUrl;
        if (!href && ev.lat && ev.lng) {
          href = "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(ev.lat + "," + ev.lng);
        }
        if (!href) {
          const query = encodeURIComponent([ev.venue, ev.address].filter(Boolean).join(", "));
          href = query ? "https://www.google.com/maps/search/?api=1&query=" + query : "#";
        }
        link.href = href;
      }
    });
  }

  function applyGiftDom(gift) {
    const section = document.getElementById("gift");
    if (!section) return;
    if (gift.title) setSectionText(section, ".section-title", gift.title);
    if (gift.subtitle) setSectionText(section, ".section-sub", gift.subtitle);
    const grid = section.querySelector(".gift-grid");
    const accounts = Array.isArray(gift.accounts) ? gift.accounts : [];
    if (!grid || !accounts.length) return;

    grid.innerHTML = accounts.map((acc) => {
      const bank = escapeHtml(acc.bank || "");
      const numberDisplay = escapeHtml(acc.number || "");
      const holder = escapeHtml(acc.holder || "");
      const copy = escapeHtml(acc.number || "");
      return `<article class="gift-card" data-slide-up>
        <div class="gift-card__top">
          <span class="gift-card__bank">${bank}</span>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="2"></rect><path d="M2 10h20"></path>
          </svg>
        </div>
        <p class="gift-card__label">Nomor Rekening</p>
        <p class="gift-card__number">${numberDisplay}</p>
        <p class="gift-card__name">${holder}</p>
        <button type="button" class="btn btn--gold btn--block gift-card__copy" data-copy="${copy}">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="12" height="12" rx="2"></rect><path d="M5 15V5a2 2 0 0 1 2-2h10"></path>
          </svg>
          <span>Salin Nomor Rekening</span>
        </button>
      </article>`;
    }).join("");
  }

  function applyJourneyDom(journey) {
    const section = document.getElementById("our-journey");
    if (!section) return;
    if (journey.title) setSectionText(section, "#journeyTitle", journey.title);
    if (journey.subtitle) setSectionText(section, ".journey__sub", journey.subtitle);
    const items = Array.isArray(journey.items) ? journey.items : [];
    const timeline = section.querySelector(".journey__timeline");
    if (!timeline || !items.length) return;

    const line = '<div class="timeline__line" aria-hidden="true"><span class="timeline__progress"></span></div>';
    const cards = items.map((item) => `
      <div class="timeline__item">
        <span class="timeline__node" aria-hidden="true"><span class="timeline__node-dot"></span></span>
        <article class="timeline__card" data-journey-card>
          <span class="timeline__year">${escapeHtml(item.year || "")}</span>
          <h3 class="timeline__title">${escapeHtml(item.title || "")}</h3>
          <p class="timeline__text">${escapeHtml(item.text || "")}</p>
        </article>
      </div>`).join("");
    timeline.innerHTML = line + cards;
  }

  function applyAlbumDom(album) {
    const section = document.getElementById("our-memories");
    if (!section) return;
    if (album.title) setSectionText(section, ".section-title", album.title);
    if (album.subtitle) setSectionText(section, ".section-sub", album.subtitle);
    const photos = Array.isArray(album.photos) ? album.photos : [];
    const grid = document.getElementById("galleryGrid");
    if (!grid || !photos.length) return;

    grid.innerHTML = photos.map((photo) => {
      const url = escapeHtml(photo.url || "");
      const caption = escapeHtml(photo.caption || "");
      return `<button type="button" class="gallery__item" data-slide-up data-bg="${url}" data-pos="center" data-zoom="1" data-caption="${caption}" style="--pos:center; --zoom:1;">
        <span class="gallery__media">
          <img class="gallery__layer" src="${url}" alt="" loading="lazy" decoding="async" />
        </span>
        <span class="gallery__overlay">
          <span class="gallery__cap">${caption}</span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5M8 11h6M11 8v6"></path>
          </svg>
        </span>
      </button>`;
    }).join("");
  }

  function applyConfigToDom(data) {
    if (!data) return;
    const couple = data.couple || {};
    const bride = couple.bride || {};
    const groom = couple.groom || {};

    const brideNick = bride.nick || WEDDING.bride.nick;
    const groomNick = groom.nick || WEDDING.groom.nick;
    const coupleTitle = "The Wedding of " + brideNick + " & " + groomNick;
    const guestName = (document.getElementById("heroGuest")?.textContent || "").trim();
    const isPersonal = guestName && guestName.toLowerCase() !== "tamu undangan";
    const coupleDesc = isPersonal
      ? "Kepada Yth. " + guestName + " — Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Anda menghadiri acara pernikahan " + brideNick + " & " + groomNick + "."
      : "Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Anda menghadiri acara pernikahan " + brideNick + " & " + groomNick + ".";

    document.title = coupleTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", coupleDesc);
    const metaPairs = [
      ['meta[property="og:title"]', coupleTitle],
      ['meta[property="og:description"]', coupleDesc],
      ['meta[name="twitter:title"]', coupleTitle],
      ['meta[name="twitter:description"]', coupleDesc]
    ];
    metaPairs.forEach(([sel, value]) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute("content", value);
    });

    const monogram = document.querySelector(".hero__monogram");
    if (monogram) {
      monogram.innerHTML = escapeHtml(brideNick.charAt(0).toUpperCase()) +
        ' <span>&amp;</span> ' + escapeHtml(groomNick.charAt(0).toUpperCase());
    }
    const heroNames = document.querySelector(".hero__names");
    if (heroNames) heroNames.textContent = brideNick + " & " + groomNick;
    const footerMono = document.querySelector(".footer__monogram");
    if (footerMono) footerMono.textContent = brideNick.charAt(0) + " & " + groomNick.charAt(0);
    const closingSign = document.querySelector(".closing__sign");
    if (closingSign) closingSign.textContent = brideNick + " & " + groomNick;

    const resepsi = (data.events && data.events.resepsi) || {};
    const parts = dateParts(resepsi.date);
    if (parts) {
      const heroDate = document.querySelector(".hero__date");
      if (heroDate) {
        heroDate.textContent = String(parts.d).padStart(2, "0") + " · " +
          String(parts.m).padStart(2, "0") + " · " + parts.y;
      }
      const countdownDate = document.querySelector(".countdown__date");
      if (countdownDate) {
        countdownDate.textContent = formatDateID(resepsi.date) + " · " +
          formatTimeID(resepsi.start) + " WIB";
      }
    }

    applyCoupleDom(bride, groom);
    applyEventsDom(data.events || {});
    applyGiftDom(data.gift || {});
    applyJourneyDom(data.journey || {});
    applyAlbumDom(data.album || {});
  }

  /* Start loading the dynamic config immediately, but don't block the gate or
     the hero intro on the network. It is awaited before countdown/RSVP init. */
  const configPromise = loadPublicConfig();

  /* ===========================================================
     State & environment
     =========================================================== */
  const body = document.body;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";

  // Keep the page locked while the intro is playing / before opening.
  root.classList.add("is-locked");

  if (hasGSAP && hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // Mobile browsers resize the viewport when the address bar shows/hides;
    // ignore those so pinned triggers don't jitter or recalculate.
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ===========================================================
     2. Utilities
     =========================================================== */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message, type = "success") {
    if (!toastEl) return;
    toastEl.querySelector(".toast__text").textContent = message;
    toastEl.dataset.type = type;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2800);
  }

  function formatWishTime(date) {
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(date);
    } catch (e) {
      return date.toLocaleString();
    }
  }

  function fallbackCopy(value) {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand("copy");
    } catch (e) {
      /* no-op */
    }
    textarea.remove();
  }

  /* ===========================================================
     3. Guest name from URL query (?to=Nama+Tamu)
     =========================================================== */
  const guestParam = new URLSearchParams(window.location.search).get("to");
  const guestName = (guestParam || "").trim().replace(/\+/g, " ") || "Tamu Undangan";

  const heroGuest = document.getElementById("heroGuest");
  if (heroGuest) heroGuest.textContent = guestName;

  const rsvpName = document.getElementById("rsvpName");
  if (rsvpName && guestName !== "Tamu Undangan") rsvpName.value = guestName;

  /* ===========================================================
  /* ===========================================================
     4. Hero: intro + ambient + scroll parallax (GSAP)
     =========================================================== */
  const hero = document.querySelector("#hero");
  const heroLayers = {
    bg: hero ? hero.querySelector(".hero__layer--bg") : null,
    tanaman: hero ? hero.querySelector(".hero__layer--tanaman") : null,
    airmancur: hero ? hero.querySelector(".fountain-layer-wrapper") || hero.querySelector(".hero__layer--airmancur") : null,
    bungarumput: hero ? hero.querySelector(".hero__layer--bungarumput") : null,
    daunranting: hero ? hero.querySelector(".hero__layer--daunranting") : null,
    text: hero ? hero.querySelector("#heroTextLayer") || hero.querySelector(".hero__content") : null
  };

  function createHeroParticles() {
    const container = document.getElementById("heroParticles");
    if (!container || container.childElementCount) return;
    // Mobile: ~40% fewer particles to keep the compositor at 60fps.
    const count = window.innerWidth <= 768 ? 9 : 15;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "hero__particle";
      const size = 2 + Math.random() * 3.5;
      p.style.width = size.toFixed(1) + "px";
      p.style.height = size.toFixed(1) + "px";
      p.style.left = (36 + Math.random() * 30).toFixed(2) + "%";
      p.style.top = (18 + Math.random() * 42).toFixed(2) + "%";
      container.appendChild(p);
    }
  }

  function revealHeroStatic() {
    body.classList.remove("intro-pending");
    if (hasGSAP) {
      gsap.set(".hero__layer", { clearProps: "opacity,transform,scale,x,y,rotation,xPercent,yPercent" });
      gsap.set(".intro-fade", { clearProps: "opacity,transform,x,y,yPercent" });
    }
  }

  function initHeroMotion() {
    if (!hasGSAP || !hero || reduceMotion) {
      revealHeroStatic();
      return;
    }

    try {
      createHeroParticles();

      gsap.context(() => {
        // Intro states -> land on the exact parallax "start" layout (no floating bases at scroll=0)
        if (heroLayers.bg) gsap.set(heroLayers.bg, { yPercent: 0, scale: 1.18, opacity: 0, force3D: true, rotation: 0.01 });
        if (heroLayers.tanaman) gsap.set(heroLayers.tanaman, { xPercent: -6, yPercent: 8, scale: 1, opacity: 0, force3D: true, rotation: 0.01 });
        if (heroLayers.airmancur) gsap.set(heroLayers.airmancur, { xPercent: 6, yPercent: 5, opacity: 0, force3D: true, rotation: 0.01 });
        if (heroLayers.bungarumput) gsap.set(heroLayers.bungarumput, { yPercent: 4, scale: 1, opacity: 0, force3D: true, rotation: 0.01 });
        if (heroLayers.daunranting) gsap.set(heroLayers.daunranting, { yPercent: -8, scale: 1, opacity: 0, force3D: true, rotation: 0.01 });
        gsap.set(".intro-fade", { y: 28, opacity: 0, force3D: true });

        const intro = gsap.timeline({
          defaults: { ease: "power3.out" },
          delay: 0.2,
          onComplete: () => body.classList.remove("intro-pending")
        });

        if (heroLayers.bg) intro.to(heroLayers.bg, { opacity: 1, duration: 1.6, ease: "power2.out" });
        if (heroLayers.daunranting) intro.to(heroLayers.daunranting, { yPercent: 0, opacity: 1, duration: 1.1 }, "-=1.0");
        if (heroLayers.bungarumput) intro.to(heroLayers.bungarumput, { yPercent: 0, opacity: 1, duration: 1.1 }, "-=0.95");
        if (heroLayers.tanaman) intro.to(heroLayers.tanaman, { xPercent: 0, yPercent: 6, opacity: 1, duration: 1.15 }, "-=0.95"); // ends lowered behind grass
        if (heroLayers.airmancur) intro.to(heroLayers.airmancur, { xPercent: 0, yPercent: 3, opacity: 1, duration: 1.15 }, "-=1.0"); // ends slightly lowered
        intro.to(".intro-fade", { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, "-=0.4");

        // Ambient idle (independent of scroll)
        if (heroLayers.daunranting) {
          gsap.to(heroLayers.daunranting, {
            rotation: 1.2,
            x: 6,
            duration: 4.5,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            transformOrigin: "50% 0%",
            force3D: true
          });
        }
        if (heroLayers.tanaman) {
          gsap.to(heroLayers.tanaman, {
            scale: 1.015,
            duration: 5,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            transformOrigin: "25% 85%",
            force3D: true
          });
        }

        // Sunlight particles
        gsap.utils.toArray(".hero__particle").forEach((p, i) => {
          const driftX = (Math.random() - 0.5) * 36;
          const driftY = -18 - Math.random() * 34;
          const dur = 6 + Math.random() * 6;
          const delay = Math.random() * 4;
          gsap.set(p, { x: 0, y: 0, opacity: 0.12 + Math.random() * 0.28, force3D: true });
          gsap.to(p, { x: driftX, y: driftY, duration: dur, delay, ease: "sine.inOut", repeat: -1, yoyo: true, force3D: true });
          gsap.to(p, { opacity: 0.08 + Math.random() * 0.18, duration: 2.8 + Math.random() * 2.4, delay: delay + i * 0.05, ease: "sine.inOut", repeat: -1, yoyo: true });
        });
      }, hero);

      // Safety: if timeline stalls for any reason, don't trap the user.
      setTimeout(() => {
        if (body.classList.contains("intro-pending")) revealHeroStatic();
      }, 3500);
    } catch (e) {
      revealHeroStatic();
      console.warn("Hero animation fallback:", e);
    }
  }

  initHeroMotion();

  /* ===========================================================
     5. Opening button + scroll parallax
     =========================================================== */
  const openBtn = document.getElementById("openInvitation");
  const gateCard = document.getElementById("gateCard");
  const scrollHint = document.querySelector(".scroll-hint");
  let parallaxBuilt = false;
  let opened = false;

  function buildParallax() {
    if (parallaxBuilt || !hasGSAP || !hasScrollTrigger || !hero || reduceMotion) return;
    parallaxBuilt = true;

    const mm = gsap.matchMedia();

    // Desktop: unchanged cinematic pinned parallax.
    mm.add("(min-width: 769px)", () => {
      gsap.context(() => {
        // One pinned timeline = slow cinematic scroll, no stutter, no conflicting triggers.
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "+=140%",
            scrub: 2.2,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });

        // Background: moves DOWN very slowly (farthest). Oversized so no dark edge ever shows.
        if (heroLayers.bg) {
          tl.fromTo(heroLayers.bg,
            { yPercent: 0, scale: 1.18, force3D: true, rotation: 0.01 },
            { yPercent: 5, scale: 1.14, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Middle layers: move UP slowly (separated depth). Start lowered so bases sit behind bungarumput at scroll=0.
        if (heroLayers.tanaman) {
          tl.fromTo(heroLayers.tanaman,
            { yPercent: 6, force3D: true, rotation: 0.01 },
            { yPercent: 0, force3D: true, rotation: 0.01 },
            0
          );
        }
        if (heroLayers.airmancur) {
          tl.fromTo(heroLayers.airmancur,
            { yPercent: 3, force3D: true, rotation: 0.01 },
            { yPercent: -5, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Front layers: move UP faster, covering middle bases as scroll progresses.
        // Full-image layer (height:auto), bottom-anchored with bleed: moving up cannot expose bottom gap.
        if (heroLayers.bungarumput) {
          tl.fromTo(heroLayers.bungarumput,
            { yPercent: 0, scale: 1, force3D: true, rotation: 0.01 },
            { yPercent: -15, scale: 1, force3D: true, rotation: 0.01 },
            0
          );
        }
        if (heroLayers.daunranting) {
          tl.fromTo(heroLayers.daunranting,
            { yPercent: 0, scale: 1, force3D: true, rotation: 0.01 },
            { yPercent: -18, scale: 1, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Hero text (z-index 3, middle layer): sinks down behind bungarumput as it rises.
        if (heroLayers.text) {
          tl.fromTo(heroLayers.text,
            { yPercent: 0, opacity: 1, force3D: true, rotation: 0.01 },
            { yPercent: 35, opacity: 0.85, force3D: true, rotation: 0.01 },
            0
          );
        }
      }, hero);
    });

    // Mobile portrait: shorter, touch-tuned scroll with the same depth hierarchy.
    mm.add("(max-width: 768px)", () => {
      gsap.context(() => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "+=95%",
            scrub: 1.4,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });

        // Background: slowest, drifts down.
        if (heroLayers.bg) {
          tl.fromTo(heroLayers.bg,
            { yPercent: 0, scale: 1.18, force3D: true, rotation: 0.01 },
            { yPercent: 4, scale: 1.14, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Middle layers: rise slowly.
        if (heroLayers.tanaman) {
          tl.fromTo(heroLayers.tanaman,
            { yPercent: 6, force3D: true, rotation: 0.01 },
            { yPercent: -5, force3D: true, rotation: 0.01 },
            0
          );
        }
        if (heroLayers.airmancur) {
          tl.fromTo(heroLayers.airmancur,
            { yPercent: 3, force3D: true, rotation: 0.01 },
            { yPercent: -7, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Front layers: rise faster.
        if (heroLayers.bungarumput) {
          tl.fromTo(heroLayers.bungarumput,
            { yPercent: 0, scale: 1, force3D: true, rotation: 0.01 },
            { yPercent: -16, scale: 1, force3D: true, rotation: 0.01 },
            0
          );
        }
        if (heroLayers.daunranting) {
          tl.fromTo(heroLayers.daunranting,
            { yPercent: 0, scale: 1, force3D: true, rotation: 0.01 },
            { yPercent: -14, scale: 1, force3D: true, rotation: 0.01 },
            0
          );
        }

        // Hero text sinks down behind bungarumput.
        if (heroLayers.text) {
          tl.fromTo(heroLayers.text,
            { yPercent: 0, opacity: 1, force3D: true, rotation: 0.01 },
            { yPercent: 26, opacity: 0.85, force3D: true, rotation: 0.01 },
            0
          );
        }
      }, hero);
    });
  }


  function openInvitation() {
    if (opened) return;
    opened = true;

    // Unlock scrolling (and ensure intro state never blocks interaction).
    body.classList.remove("intro-pending");
    root.classList.remove("is-locked");
    body.classList.remove("is-locked");

    // Hide the gate immediately on click (no waiting for scroll).
    if (gateCard) gateCard.style.pointerEvents = "none";
    if (hasGSAP && !reduceMotion && gateCard) {
      gsap.to(gateCard, { opacity: 0, scale: 0.96, duration: 0.5, ease: "power2.out", onComplete: () => { gateCard.style.display = "none"; } });
      if (scrollHint) gsap.to(scrollHint, { opacity: 0, duration: 0.35, onComplete: () => { scrollHint.style.display = "none"; } });
    } else {
      if (gateCard) gateCard.style.display = "none";
      if (scrollHint) scrollHint.style.display = "none";
    }

    // Place hero text at its intended start position right away.
    if (hasGSAP && !reduceMotion && heroLayers.text) {
      gsap.to(heroLayers.text, { yPercent: 0, opacity: 1, duration: 0.6, ease: "power2.out", overwrite: "auto" });
    }

    // Build pinned parallax after unlock so user can scroll through it slowly.
    buildParallax();
    if (hasScrollTrigger) {
      ScrollTrigger.refresh(true);
      setTimeout(() => ScrollTrigger.refresh(true), 200);
    }
    playMusic();
  }


  /* ===========================================================
     5b. Background music + floating control
     Auto-plays (looping) after the guest taps "Buka Undangan".
     =========================================================== */
  const bgMusic = document.getElementById("bgMusic");
  const musicControl = document.getElementById("musicControl");
  const musicToggle = document.getElementById("musicToggle");
  const musicMute = document.getElementById("musicMute");

  const PLAY_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const SOUND_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>';
  const MUTE_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m17 9 4 6M21 9l-4 6"/></svg>';

  function updateMusicUI() {
    if (!bgMusic || !musicControl) return;
    const playing = !bgMusic.paused && !bgMusic.ended;
    musicControl.classList.toggle("is-playing", playing);
    if (musicToggle) {
      musicToggle.setAttribute("aria-label", playing ? "Jeda musik" : "Putar musik");
      musicToggle.innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
    }
    if (musicMute) {
      musicMute.classList.toggle("is-muted", bgMusic.muted);
      musicMute.setAttribute("aria-label", bgMusic.muted ? "Nyalakan suara" : "Bisukan musik");
      musicMute.innerHTML = bgMusic.muted ? MUTE_ICON : SOUND_ICON;
    }
  }

  function playMusic() {
    if (!bgMusic || !bgMusic.getAttribute("src")) return;
    const result = bgMusic.play();
    if (result && typeof result.then === "function") {
      result.then(updateMusicUI).catch(updateMusicUI);
    } else {
      updateMusicUI();
    }
  }

  function initMusic() {
    const music = PUBLIC_CONFIG && PUBLIC_CONFIG.events && PUBLIC_CONFIG.events.music;
    if (!bgMusic || !musicControl) return;
    if (!music || !music.url) return;
    bgMusic.src = music.url;
    bgMusic.loop = true;
    bgMusic.volume = 0.6;
    musicControl.hidden = false;
    musicControl.title = music.title || "Musik latar";
    updateMusicUI();
    if (opened) playMusic();
  }

  if (musicToggle) {
    musicToggle.addEventListener("click", () => {
      if (!bgMusic) return;
      if (bgMusic.paused) playMusic();
      else bgMusic.pause();
      updateMusicUI();
    });
  }
  if (musicMute) {
    musicMute.addEventListener("click", () => {
      if (!bgMusic) return;
      bgMusic.muted = !bgMusic.muted;
      updateMusicUI();
    });
  }
  if (bgMusic) {
    bgMusic.addEventListener("play", updateMusicUI);
    bgMusic.addEventListener("pause", updateMusicUI);
    bgMusic.addEventListener("volumechange", updateMusicUI);
  }
  if (openBtn) openBtn.addEventListener("click", openInvitation);

  /* Load dynamic config after the gate is interactive, then apply it before
     the countdown/RSVP sections are initialized. A slow API must never leave
     the invitation locked or unresponsive. */
  PUBLIC_CONFIG = await configPromise;
  if (PUBLIC_CONFIG) {
    applyConfigToWedding(PUBLIC_CONFIG);
    applyConfigToDom(PUBLIC_CONFIG);
  }
  initMusic();

  /* ===========================================================
     6. Countdown + add to calendar
     =========================================================== */
  const cd = {
    days: document.getElementById("cd-days"),
    hours: document.getElementById("cd-hours"),
    minutes: document.getElementById("cd-minutes"),
    seconds: document.getElementById("cd-seconds")
  };

  const pad = (n) => String(n).padStart(2, "0");
  const targetTime = new Date(WEDDING.events.resepsi.start).getTime();

  function tickCountdown() {
    let diff = targetTime - Date.now();
    if (diff < 0) diff = 0;

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    if (cd.days) cd.days.textContent = pad(days);
    if (cd.hours) cd.hours.textContent = pad(hours);
    if (cd.minutes) cd.minutes.textContent = pad(minutes);
    if (cd.seconds) cd.seconds.textContent = pad(seconds);
  }

  tickCountdown();
  setInterval(tickCountdown, 1000);

  function toICSDate(date) {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }

  function icsEscape(str) {
    return String(str)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function downloadCalendar() {
    const calEvents = [WEDDING.events.akad, WEDDING.events.resepsi];
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Connvel Team//Wedding Invitation//ID",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    calEvents.forEach((ev, i) => {
      lines.push(
        "BEGIN:VEVENT",
        "UID:risadaffa-" + i + "-" + Date.now() + "@connvel",
        "DTSTAMP:" + toICSDate(new Date()),
        "DTSTART:" + toICSDate(new Date(ev.start)),
        "DTEND:" + toICSDate(new Date(ev.end)),
        "SUMMARY:" + icsEscape(ev.title),
        "LOCATION:" + icsEscape(ev.location),
        "DESCRIPTION:" + icsEscape(ev.description),
        "END:VEVENT"
      );
    });

    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "risa-daffa-wedding.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    showToast("Acara berhasil disimpan ke kalender");
  }

  const addCalendarBtn = document.getElementById("addCalendar");
  if (addCalendarBtn) addCalendarBtn.addEventListener("click", downloadCalendar);

  /* ===========================================================
     7. Copy bank account number
     =========================================================== */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      const label = btn.querySelector("span");
      const original = label ? label.textContent : "";

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
        } else {
          fallbackCopy(value);
        }
      } catch (e) {
        fallbackCopy(value);
      }

      if (label) label.textContent = "Tersalin!";
      btn.classList.add("is-copied");
      showToast("Nomor rekening berhasil disalin");

      setTimeout(() => {
        if (label) label.textContent = original;
        btn.classList.remove("is-copied");
      }, 1800);
    });
  });

  /* ===========================================================
     8. Gallery lightbox
     =========================================================== */
  const galleryItems = Array.from(document.querySelectorAll(".gallery__item"));
  const lightbox = document.getElementById("lightbox");
  const lightboxStage = document.getElementById("lightboxStage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCounter = document.getElementById("lightboxCounter");
  let currentPhoto = 0;
  let lastFocused = null;

  function renderLightbox(index) {
    if (!galleryItems.length || !lightboxStage) return;
    currentPhoto = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[currentPhoto];

    lightboxStage.innerHTML = "";
    lightboxStage.style.setProperty("--pos", item.dataset.pos || "center");
    lightboxStage.style.setProperty("--zoom", item.dataset.zoom || "1");

    const caption = item.dataset.caption || "";
    const layers = [item.dataset.bg];
    if (item.dataset.fg) layers.push(item.dataset.fg);

    layers.forEach((src, i) => {
      if (!src) return;
      const img = document.createElement("img");
      img.className = "lightbox__layer";
      img.src = src;
      img.alt = i === layers.length - 1 ? caption : "";
      img.draggable = false;
      lightboxStage.appendChild(img);
    });

    if (lightboxCaption) lightboxCaption.textContent = caption;
    if (lightboxCounter) {
      lightboxCounter.textContent = currentPhoto + 1 + " / " + galleryItems.length;
    }
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocused = document.activeElement;
    renderLightbox(index);
    lightbox.classList.add("is-open");
    body.classList.add("lightbox-open");
    root.classList.add("lightbox-open");
    const closeBtn = lightbox.querySelector(".lightbox__close");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    body.classList.remove("lightbox-open");
    root.classList.remove("lightbox-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  function nextPhoto() {
    renderLightbox(currentPhoto + 1);
  }
  function prevPhoto() {
    renderLightbox(currentPhoto - 1);
  }

  galleryItems.forEach((item, i) => {
    item.addEventListener("click", () => openLightbox(i));
  });

  if (lightbox) {
    const closeBtn = lightbox.querySelector(".lightbox__close");
    const prevBtn = lightbox.querySelector(".lightbox__nav--prev");
    const nextBtn = lightbox.querySelector(".lightbox__nav--next");
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) prevBtn.addEventListener("click", prevPhoto);
    if (nextBtn) nextBtn.addEventListener("click", nextPhoto);

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") nextPhoto();
      if (e.key === "ArrowLeft") prevPhoto();
    });
  }

  /* ===========================================================
     9. RSVP form + dynamic wishes
     =========================================================== */
  const wishesList = document.getElementById("wishesList");
  const wishCount = document.getElementById("wishCount");
  const rsvpForm = document.getElementById("rsvpForm");

  const wishes = WEDDING.seedWishes
    .map((w) => ({ ...w }))
    .sort((a, b) => b.date - a.date);

  function badgeClass(attend) {
    if (attend === "Tidak Hadir") return "wish__badge--tidak";
    if (attend === "Masih Ragu") return "wish__badge--ragu";
    return "wish__badge--hadir";
  }

  function createWishElement(wish) {
    const article = document.createElement("article");
    article.className = "wish";

    const head = document.createElement("div");
    head.className = "wish__head";

    const avatar = document.createElement("span");
    avatar.className = "wish__avatar";
    avatar.textContent = (wish.name || "?").trim().charAt(0).toUpperCase();

    const meta = document.createElement("div");
    meta.className = "wish__meta";

    const nameline = document.createElement("p");
    nameline.className = "wish__nameline";

    const name = document.createElement("span");
    name.className = "wish__name";
    name.textContent = wish.name;

    const badge = document.createElement("span");
    badge.className = "wish__badge " + badgeClass(wish.attend);
    badge.textContent = wish.attend;

    nameline.append(name, badge);

    const time = document.createElement("p");
    time.className = "wish__time";
    time.textContent = formatWishTime(wish.date);

    meta.append(nameline, time);
    head.append(avatar, meta);

    const text = document.createElement("p");
    text.className = "wish__text";
    text.textContent = wish.message;

    article.append(head, text);
    return article;
  }

  function renderWishes() {
    if (!wishesList) return;
    wishesList.innerHTML = "";
    wishes.forEach((wish) => wishesList.appendChild(createWishElement(wish)));
    if (wishCount) wishCount.textContent = String(wishes.length);
  }

  renderWishes();

  if (rsvpForm) {
    rsvpForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const nameInput = document.getElementById("rsvpName");
      const attendInput = document.getElementById("rsvpAttend");
      const guestsInput = document.getElementById("rsvpGuests");
      const messageInput = document.getElementById("rsvpMessage");

      const name = nameInput ? nameInput.value.trim() : "";
      const message = messageInput ? messageInput.value.trim() : "";
      const attend = attendInput ? attendInput.value : "Hadir";
      const guests = guestsInput ? guestsInput.value : "1";

      if (!name || !message) {
        showToast("Mohon lengkapi nama dan ucapan doa Anda", "error");
        if (hasGSAP && !reduceMotion) {
          gsap.fromTo(
            rsvpForm,
            { x: -6 },
            { x: 0, duration: 0.45, ease: "elastic.out(1, 0.35)" }
          );
        }
        if (!name && nameInput) nameInput.focus();
        else if (!message && messageInput) messageInput.focus();
        return;
      }

      const submitBtn = rsvpForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      let savedWish = null;
      try {
        const response = await fetch("/api/rsvp", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name, attend, guests: Number(guests) || 1, message })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Gagal mengirim ucapan");
        savedWish = payload.wish || null;
      } catch (err) {
        showToast(err.message || "Gagal mengirim ucapan, silakan coba lagi", "error");
        if (submitBtn) submitBtn.disabled = false;
        return;
      }
      if (submitBtn) submitBtn.disabled = false;

      const wish = savedWish
        ? {
            name: savedWish.name,
            attend: savedWish.attend,
            guests: Number(savedWish.guests) || 1,
            message: savedWish.message,
            date: new Date(savedWish.date)
          }
        : {
            name: name,
            attend: attend,
            guests: Number(guests) || 1,
            message: message,
            date: new Date()
          };

      wishes.unshift(wish);
      wishes.sort((a, b) => b.date - a.date);
      renderWishes();

      rsvpForm.reset();
      if (guestName !== "Tamu Undangan" && nameInput) nameInput.value = guestName;

      if (wishesList) wishesList.scrollTop = 0;
      showToast("Terima kasih, ucapan & doa Anda sudah terkirim");

      if (hasGSAP && !reduceMotion && wishesList && wishesList.firstElementChild) {
        gsap.from(wishesList.firstElementChild, {
          y: -14,
          opacity: 0,
          duration: 0.5,
          ease: "power2.out"
        });
      }
    });
  }

  /* ===========================================================
     10. Our Journey - Vertical timeline scroll-triggered entrance
     =========================================================== */
  function initJourney() {
    const section = document.getElementById("our-journey");
    if (!section) return;

    const heading = section.querySelector("#journeyHeading");
    const timeline = section.querySelector(".journey__timeline");
    const progress = section.querySelector(".timeline__progress");
    const items = Array.from(section.querySelectorAll(".timeline__item"));
    const cards = Array.from(section.querySelectorAll("[data-journey-card]"));

    // Interactive hover: gold border glow + subtle 3D tilt (max ±5deg)
    cards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        if (!hasGSAP) return;
        const rect = card.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (e.clientX - cx) / (rect.width / 2);
        const dy = (e.clientY - cy) / (rect.height / 2);
        const rotY = Math.max(-5, Math.min(5, dx * 5));
        const rotX = Math.max(-5, Math.min(5, -dy * 5));
        gsap.to(card, { rotateX: rotX, rotateY: rotY, duration: 0.35, ease: "power2.out", overwrite: "auto" });
      });
      card.addEventListener("mouseleave", () => {
        if (!hasGSAP) return;
        gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.5, ease: "power3.out", overwrite: "auto" });
      });
    });

    const initialState = { opacity: 0, y: 55, z: -120, rotateX: 12, scale: 0.92 };

    // Fallback: no GSAP / reduced motion => show everything statically
    if (!hasGSAP || !hasScrollTrigger || reduceMotion) {
      if (hasGSAP) {
        if (heading) gsap.set(heading, { opacity: 1, y: 0 });
        if (progress) gsap.set(progress, { scaleY: 1 });
        gsap.set(cards, { opacity: 1, y: 0, z: 0, rotateX: 0, rotateY: 0, scale: 1 });
      }
      items.forEach((item) => item.classList.add("is-active"));
      return;
    }

    gsap.context(() => {
      // Header entrance
      if (heading) {
        gsap.set(heading, { opacity: 0, y: 40 });
        ScrollTrigger.create({
          trigger: heading,
          start: "top 86%",
          onEnter: () => {
            gsap.to(heading, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
          },
          onLeaveBack: () => {
            gsap.to(heading, { opacity: 0, y: 40, duration: 0.3, ease: "power2.in", overwrite: "auto" });
          }
        });
      }

      // Center timeline line draws downward as user scrolls
      if (progress) {
        gsap.fromTo(
          progress,
          { scaleY: 0, transformOrigin: "top center" },
          {
            scaleY: 1,
            transformOrigin: "top center",
            ease: "none",
            scrollTrigger: {
              trigger: timeline || section,
              start: "top 80%",
              end: "bottom 55%",
              scrub: 1
            }
          }
        );
      }

      // Each card gets its own 3D scroll-triggered entrance (no pin)
      gsap.set(cards, initialState);

      cards.forEach((card, i) => {
        const item = items[i];
        ScrollTrigger.create({
          trigger: card,
          start: "top 86%",
          onEnter: () => {
            gsap.fromTo(
              card,
              initialState,
              {
                opacity: 1,
                y: 0,
                z: 0,
                rotateX: 0,
                rotateY: 0,
                scale: 1,
                duration: 0.75,
                ease: "power3.out",
                overwrite: "auto"
              }
            );
            if (item) item.classList.add("is-active");
          },
          onLeaveBack: () => {
            gsap.to(card, {
              opacity: 0,
              y: 55,
              z: -120,
              rotateX: 12,
              rotateY: 0,
              scale: 0.92,
              duration: 0.25,
              ease: "power2.in",
              overwrite: "auto"
            });
            if (item) item.classList.remove("is-active");
          }
        });
      });
    }, section);
  }

  /* ===========================================================
     11. Closing 4-Layer Parallax (With Love + Footer) - POV top-to-bottom
     =========================================================== */
  function initClosingParallax() {
    const section = document.getElementById("closing-parallax");
    if (!section) return;

    const sky = section.querySelector(".closing-parallax__layer--sky");
    const mid = section.querySelector(".closing-parallax__layer--mid");
    const field = section.querySelector(".closing-parallax__layer--field");
    const bokeh = section.querySelector(".closing-parallax__layer--bokeh");
    const contentItems = Array.from(section.querySelectorAll(".closing-animate"));

    if (!hasGSAP || !hasScrollTrigger || reduceMotion) {
      if (hasGSAP) {
        [sky, mid, field, bokeh].forEach((el) => { if (el) gsap.set(el, { clearProps: "transform" }); });
        contentItems.forEach((el) => gsap.set(el, { opacity: 1, y: 0, clearProps: "transform" }));
      } else {
        contentItems.forEach((el) => { el.style.opacity = "1"; el.style.transform = "none"; });
      }
      return;
    }

    ScrollTrigger.config({ ignoreMobileResize: true });

    gsap.context(() => {
      const mm = gsap.matchMedia();

      const build = (isMobile) => {
        const scrub = isMobile ? 1.2 : 1.5;
        const tl = gsap.timeline({
          defaults: { ease: "none", force3D: true },
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom bottom",
            scrub: scrub,
            invalidateOnRefresh: true,
            refreshPriority: -1
          }
        });

        // POV top-to-bottom: sky drifts down slowly, hills/flowers rise from below, bokeh rises fastest
        if (sky)   tl.fromTo(sky,   { yPercent: isMobile ? -3 : -6, scale: 1.06, rotation: 0.01, force3D: true }, { yPercent: 0, scale: 1, rotation: 0.01, force3D: true }, 0);
        if (mid)   tl.fromTo(mid,   { yPercent: isMobile ? 8 : 12, rotation: 0.01, force3D: true }, { yPercent: 0, rotation: 0.01, force3D: true }, 0);
        if (field) tl.fromTo(field, { yPercent: isMobile ? 15 : 22, rotation: 0.01, force3D: true }, { yPercent: 0, rotation: 0.01, force3D: true }, 0);
        if (bokeh) tl.fromTo(bokeh, { yPercent: isMobile ? 24 : 36, rotation: 0.01, force3D: true }, { yPercent: 0, rotation: 0.01, force3D: true }, 0);

        // Text reveal as section enters viewport
        if (contentItems.length) {
          gsap.set(contentItems, { opacity: 0, y: 35, willChange: "transform, opacity" });
          contentItems.forEach((el) => {
            ScrollTrigger.create({
              trigger: el,
              start: "top 88%",
              onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", overwrite: "auto" }),
              onLeaveBack: () => gsap.to(el, { opacity: 0, y: 35, duration: 0.3, ease: "power2.in", overwrite: "auto" })
            });
          });
        }
      };

      mm.add("(min-width: 769px)", () => { build(false); });
      mm.add("(max-width: 768px)", () => { build(true); });
    }, section);
  }

  /* ===========================================================
     12. Aggressive Slide-Up on Scroll (GSAP + ScrollTrigger)
     =========================================================== */
  function initAggressiveSlideUp() {
    if (!hasGSAP || !hasScrollTrigger || reduceMotion) {
      // Fallback: show content
      document.querySelectorAll("[data-slide-up]").forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
      });
      return;
    }

    const targets = Array.from(document.querySelectorAll("[data-slide-up]"));
    if (!targets.length) return;

    targets.forEach((el) => {
      // Skip hero/header area just in case
      if (el.closest("#hero") || el.closest("header.hero") || el.closest(".hero")) return;

      gsap.set(el, { opacity: 0, y: 80, willChange: "transform, opacity" });

      ScrollTrigger.create({
        trigger: el,
        start: "top 88%",
        onEnter: () => {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            overwrite: "auto"
          });
        },
        onLeaveBack: () => {
          gsap.set(el, { opacity: 0, y: 80, overwrite: "auto" });
        }
      });
    });

    // Ensure correct positions after layout/images
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  initJourney();
  initClosingParallax();
  initAggressiveSlideUp();

  // Recalculate trigger positions once layout/images/fonts are stable.
  function refreshScrollTriggers() {
    if (hasScrollTrigger) ScrollTrigger.refresh(true);
  }
  window.addEventListener("load", () => {
    refreshScrollTriggers();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => refreshScrollTriggers()).catch(() => {});
    }
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => refreshScrollTriggers()).catch(() => {});
  }

  // Refresh when dynamic content (e.g. RSVP wishes) changes page height.
  if (typeof ResizeObserver !== "undefined") {
    const roTarget = document.querySelector("main") || document.body;
    let roTimer = null;
    const ro = new ResizeObserver(() => {
      if (!hasScrollTrigger) return;
      clearTimeout(roTimer);
      roTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    ro.observe(roTarget);
  }
});
