import { handleUpload } from "@vercel/blob/client";
import { getSession } from "../lib/auth.js";

const MAX_BYTES = 8 * 1024 * 1024;

const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif"
];

const AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a"
];

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif)$/i;
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a)$/i;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const jsonResponse = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        // Only client-token requests are gated by the admin session. The
        // onUploadCompleted callback is invoked by Vercel Blob itself and has
        // no cookie, so it must not require a session.
        const session = getSession(req);
        if (!session) {
          throw new Error("Unauthorized");
        }

        const isImage = IMAGE_EXT.test(pathname);
        const isAudio = AUDIO_EXT.test(pathname);
        if (!isImage && !isAudio) {
          throw new Error("Tipe file tidak diizinkan. Gunakan gambar atau audio.");
        }
        return {
          allowedContentTypes: isAudio ? AUDIO_TYPES : IMAGE_TYPES,
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.log("[api/upload] uploaded", blob?.url);
      }
    });

    res.status(200).json(jsonResponse);
  } catch (err) {
    console.error("[api/upload]", err);
    const status = err?.message === "Unauthorized" ? 401 : 400;
    res.status(status).json({ error: err.message || "Upload gagal" });
  }
}
