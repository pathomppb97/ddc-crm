import { crmFetch } from "@/ddc/providers/viewAs";
export type MediaFolder = "parts" | "field-visits" | "attachments" | "avatars";

export interface UploadedMedia {
  url: string;
  key?: string;
  storage: "r2" | "d1" | "inline";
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
 * The Worker selects R2 or private D1 storage. Only local workspaces may
 * embed new files directly in a record.
 */
export async function uploadMediaFile(
  file: Blob,
  folder: MediaFolder,
  filename?: string,
): Promise<UploadedMedia> {
  if (import.meta.env.VITE_REMOTE_WORKSPACE === "true") {
    if (!file.size || file.size > 5 * 1024 * 1024) {
      throw new Error(
        "กรุณาเลือกไฟล์ที่มีข้อมูลและขนาดไม่เกิน 5 MB / Choose a non-empty file up to 5 MB.",
      );
    }
    const formData = new FormData();
    const resolvedName =
      filename || (file instanceof File ? file.name : "upload.bin");
    formData.append("file", file, resolvedName);
    formData.append("folder", folder);

    const response = await crmFetch("/api/media/upload", {
      method: "POST",
      credentials: "same-origin",
      body: formData,
    });

    if (response.status === 401) {
      window.location.replace("/");
      throw new Error("กรุณาเข้าสู่ระบบ / Sign in required");
    }

    const payload = (await response.json().catch(() => ({}))) as {
      url?: string;
      key?: string;
      storage?: "d1" | "r2";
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

    if (
      !response.ok ||
      !payload.key ||
      payload.url !== "/api/media/" + payload.key ||
      !payload.key.startsWith("media/")
    ) {
      throw new Error(
        payload.error ||
          `อัปโหลดไฟล์ไม่สำเร็จ (${response.status}) / Media upload failed (${response.status}).`,
      );
    }

    return {
      url: payload.url,
      key: payload.key,
      storage: payload.storage === "d1" ? "d1" : "r2",
    };
  }

  const dataUrl = await readBlobAsDataUrl(file);
  return { url: dataUrl, storage: "inline" };
}

/**
 * Only legacy R2 objects support removal. D1 files may remain referenced
 * by other records and must not be removed when editing a draft.
 */
export async function deleteMediaByUrl(url: string): Promise<void> {
  if (
    !/^\/api\/media\/media\/(parts|field-visits|attachments|avatars)\/[a-zA-Z0-9_-]+\.[a-z]+$/.test(
      url,
    )
  )
    return;
  try {
    const response = await crmFetch(url, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (response.status === 404 || response.status === 503) return;
  } catch {
    // Best-effort cleanup
  }
}
