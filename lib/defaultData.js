/* Default invitation configuration.
   Used as a fallback when Vercel Blob has not been initialised yet, and as the
   base that stored data is deep-merged onto (so new fields never break). */

export function defaultData() {
  return {
    couple: {
      bride: {
        nick: "Risa",
        full: "Risa Amelia Putri",
        father: "Bapak Hendra Wijaya",
        mother: "Ibu Siti Nurhaliza",
        birthplace: "Bandung",
        photo: ""
      },
      groom: {
        nick: "Daffa",
        full: "Daffa Ramadhan",
        father: "Bapak Ahmad Fauzi",
        mother: "Ibu Dewi Lestari",
        birthplace: "Jakarta",
        photo: ""
      }
    },
    events: {
      akad: {
        enabled: true,
        title: "Akad Nikah",
        date: "2026-12-20",
        start: "08:00",
        end: "10:00",
        venue: "Masjid Agung Al-Azhar",
        address: "Jl. Sisingamangaraja No. 1, Kebayoran Baru, Jakarta Selatan",
        mapUrl:
          "https://www.google.com/maps/search/?api=1&query=Masjid%20Agung%20Al-Azhar%2C%20Jl.%20Sisingamangaraja%20No.1%2C%20Jakarta%20Selatan",
        lat: "",
        lng: ""
      },
      resepsi: {
        enabled: true,
        title: "Resepsi Pernikahan",
        date: "2026-12-20",
        start: "11:00",
        end: "14:00",
        venue: "The Grand Garden Ballroom",
        address: "Jl. Kemang Raya No. 12, Jakarta Selatan",
        mapUrl:
          "https://www.google.com/maps/search/?api=1&query=The%20Grand%20Garden%20Ballroom%2C%20Jl.%20Kemang%20Raya%20No.12%2C%20Jakarta%20Selatan",
        lat: "",
        lng: ""
      },
      music: {
        url: "",
        title: ""
      }
    },
    journey: {
      title: "Kisah Perjalanan Kami",
      subtitle:
        "Setiap langkah membawa kami pada satu tujuan \u2014 sebuah janji untuk saling menjaga seumur hidup.",
      items: [
        {
          year: "2019",
          title: "Pertemuan Pertama",
          text: "Di sebuah acara kampus, takdir mempertemukan kami dalam percakapan yang tak terduga. Sejak hari itu, nama satu sama lain tak pernah lepas dari ingatan."
        },
        {
          year: "2021",
          title: "Memilih Berjalan Bersama",
          text: "Melewati suka dan duka, kami memutuskan untuk saling menggenggam tangan dan menapaki perjalanan yang sama, menuju masa depan yang kami impikan."
        },
        {
          year: "2024",
          title: "Lamaran",
          text: "Di hadapan keluarga tercinta, Daffa menyatakan niat baiknya untuk meminang Risa. Sebuah momen yang penuh haru, doa, dan rasa syukur yang mendalam."
        },
        {
          year: "2026",
          title: "Menuju Halal",
          text: "Dengan izin dan doa dari orang-orang tercinta, kami melangkah ke jenjang pernikahan, mengikat janji suci untuk sehidup semati."
        }
      ]
    },
    album: {
      title: "Album Bahagia",
      subtitle:
        "Sekeping kenangan yang kami abadikan di taman ini, untuk dikenang dan diceritakan kembali di hari tua nanti.",
      photos: []
    },
    gift: {
      title: "Kado Pernikahan",
      subtitle:
        "Terima kasih atas perhatian dan tanda kasih Anda. Setiap doa dan pemberian adalah berkat yang berarti bagi kami.",
      accounts: [
        {
          id: "gift-mandiri",
          bank: "Bank Mandiri",
          number: "123456789012",
          holder: "a.n. Risa Amelia Putri"
        },
        {
          id: "gift-ewallet",
          bank: "DANA / GoPay",
          number: "081234567890",
          holder: "a.n. Daffa Ramadhan"
        }
      ]
    },
    rsvp: {
      wishes: [
        {
          id: "wish-1",
          name: "Keluarga Hartono",
          attend: "Hadir",
          guests: 2,
          message:
            "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fii khair. Selamat menempuh hidup baru, semoga menjadi keluarga yang penuh berkah.",
          date: "2026-12-01T19:20:00+07:00"
        },
        {
          id: "wish-2",
          name: "Nadia & Bagas",
          attend: "Hadir",
          guests: 2,
          message:
            "Selamat ya kalian! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. Sampai jumpa di hari bahagianya!",
          date: "2026-12-02T08:45:00+07:00"
        },
        {
          id: "wish-3",
          name: "Tante Wulan",
          attend: "Masih Ragu",
          guests: 1,
          message:
            "Semoga hari besarnya lancar dan penuh berkah. InsyaAllah kami usahakan untuk hadir di acara resepsi.",
          date: "2026-12-03T13:10:00+07:00"
        },
        {
          id: "wish-4",
          name: "Rio Pratama",
          attend: "Tidak Hadir",
          guests: 1,
          message:
            "Maaf belum bisa hadir, tetapi doa terbaik selalu menyertai kalian. Bahagia selalu sampai kapan pun!",
          date: "2026-12-04T21:05:00+07:00"
        }
      ]
    },
    guests: [],
    guestMessage: {
      template: "Assalamu'alaikum Warahmatullahi Wabarakatuh / Salam Sejahtera,\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i *[Nama Tamu]* untuk menghadiri acara pernikahan kami:\n\n*[Nama Mempelai Pria] & [Nama Mempelai Wanita]*\n\nDetail undangan lengkap, waktu, serta lokasi acara dapat diakses melalui tautan berikut:\n?? [Masukkan Link Undangan]\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Mohon maaf apabila pengiriman pesan ini kurang berkenan.\n\nTerima kasih.\nWassalamu'alaikum Warahmatullahi Wabarakatuh."
    },
    clients: []
  };
}

export function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/* Recursive merge: objects merge, arrays & primitives from `incoming` replace. */
export function mergeConfig(base, incoming) {
  if (!isPlainObject(base) || !isPlainObject(incoming)) {
    return incoming === undefined ? base : incoming;
  }
  const out = { ...base };
  for (const key of Object.keys(incoming)) {
    const next = incoming[key];
    if (isPlainObject(base[key]) && isPlainObject(next)) {
      out[key] = mergeConfig(base[key], next);
    } else {
      out[key] = next;
    }
  }
  return out;
}
