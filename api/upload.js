import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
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

/* Browser uploads go through Vercel Signed URLs (presigned PUT), which work
   with OIDC — no long-lived BLOB_READ_WRITE_TOKEN required. */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const jsonResponse = await handleUploadPresigned({
      body: req.body,
      request: req,
      getSignedToken: async (pathname) => {
        // Authorize here: only logged-in admins may request an upload URL.
        const session = getSession(req);
        if (!session) {
          throw new Error("Unauthorized");
        }

        const isImage = IMAGE_EXT.test(pathname);
        const isAudio = AUDIO_EXT.test(pathname);
        if (!isImage && !isAudio) {
          throw new Error("Tipe file tidak diizinkan. Gunakan gambar atau audio.");
        }

        const allowedContentTypes = isAudio ? AUDIO_TYPES : IMAGE_TYPES;
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          allowedContentTypes,
          maximumSizeInBytes: MAX_BYTES,
          validUntil: Date.now() + 60 * 60 * 1000
        });

        return {
          token,
          urlOptions: {
            allowedContentTypes,
            maximumSizeInBytes: MAX_BYTES,
            addRandomSuffix: true,
            allowOverwrite: false,
            validUntil: Date.now() + 10 * 60 * 1000
          }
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
