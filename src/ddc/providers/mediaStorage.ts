export type MediaFolder = "parts" | "field-visits" | "attachments" | "avatars";

export interface UploadedMedia {
  url: string;
  key?: string;
  storage: "r2" | "inline";
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้ / Could not read file."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Upload a media file to Cloudflare R2 via `/api/media/upload` when running in
 * remote Cloudflare mode. Falls back to inline base64 data URL if R2 is not
 * configured (HTTP 503) or when running in local/demo mode.
 */
export async function uploadMediaFile(
  file: Blob,
  folder: MediaFolder,
  filename?: string,
): Promise<UploadedMedia> {
  if (import.meta.env.VITE_REMOTE_WORKSPACE === "true") {
    const formData = new FormData();
    const resolvedName =
      filename || (file instanceof File ? file.name : "upload.bin");
    formData.append("file", file, resolvedName);
    formData.append("folder", folder);

    const response = await fetch("/api/media/upload", {
      method: "POST",
      credentials: "same-origin",
      body: formData,
    });

    if (response.status === 401) {
      window.location.replace("/");
      throw new Error("กรุณาเข้าสู่ระบบ / Sign in required");
    }

    if (response.status === 503) {
      const dataUrl = await readBlobAsDataUrl(file);
      return { url: dataUrl, storage: "inline" };
    }

    const payload = (await response.json().catch(() => ({}))) as {
      url?: string;
      key?: string;
      error?: string;
    };

    if (response.status === 413) {
      throw new Error(
        payload.error ||
          "ขนาดไฟล์เกินกำหนด (สูงสุด 5 MB) / File size exceeds the 5 MB limit.",
      );
    }

    if (response.status === 400) {
      throw new Error(
        payload.error ||
          "รูปแบบไฟล์ไม่รองรับ / Unsupported file type or invalid upload request.",
      );
    }

    if (!response.ok || !payload.url) {
      throw new Error(
        payload.error ||
          `อัปโหลดไฟล์ไม่สำเร็จ (${response.status}) / Media upload failed (${response.status}).`,
      );
    }

    return {
      url: payload.url,
      key: payload.key,
      storage: "r2",
    };
  }

  const dataUrl = await readBlobAsDataUrl(file);
  return { url: dataUrl, storage: "inline" };
}

/**
 * Best-effort delete of an R2-backed media object. Ignores non-media URLs,
 * 404 (already deleted), and 503 (R2 not configured).
 */
export async function deleteMediaByUrl(url: string): Promise<void> {
  if (!url || !url.startsWith("/api/media/")) return;
  try {
    const response = await fetch(url, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (response.status === 404 || response.status === 503) return;
  } catch {
    // Best-effort cleanup
  }
}
