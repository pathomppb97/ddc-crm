import {
  DEFAULT_ROLE_KEYS,
  defaultPermissionsFor,
} from "../src/ddc/domain/defaultPermissions.ts";
import { jsonResponse, SECURITY_HEADERS } from "./http.ts";

type Account = {
  id: number;
  username: string;
  role_key: string;
  disabled?: number;
};
const resources = {
  parts: "products",
  "field-visits": "activities",
  attachments: "document_references",
  avatars: "users",
} as const;
type Folder = keyof typeof resources;

const extensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
} as const;
type Mime = keyof typeof extensions;
const MAX_FILE = 5 * 1024 * 1024;
const MAX_FORM = MAX_FILE + 64 * 1024;
const CHUNK_SIZE = 256 * 1024;
const pathPattern =
  /^\/api\/media\/(media\/d1-(parts|field-visits|attachments|avatars)\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(jpg|png|webp|gif|pdf))$/;
const forbidden = () =>
  jsonResponse(403, {
    error: "คุณไม่มีสิทธิ์เข้าถึงไฟล์นี้ / File access denied.",
  });
const tooLarge = () =>
  jsonResponse(413, { error: "ขนาดไฟล์เกิน 5 MB / File exceeds 5 MB." });
const invalidForm = () =>
  jsonResponse(400, { error: "ข้อมูลไฟล์ไม่ถูกต้อง / Invalid upload form." });
const unavailable = () =>
  jsonResponse(503, {
    error: "ระบบจัดเก็บไฟล์ไม่พร้อมใช้งาน / File storage unavailable.",
  });

function allowed(
  account: Account,
  folder: Folder,
  ownerId: number,
  writing: boolean,
): boolean {
  if (account.role_key === "super_admin") return true;
  if (!DEFAULT_ROLE_KEYS.includes(account.role_key)) return false;
  const grants = defaultPermissionsFor(account.role_key);
  const can = (action: string) =>
    grants.some(
      (grant) =>
        grant.resource === resources[folder] &&
        grant.action === action &&
        (grant.scope === "all" ||
          (grant.scope === "own" && ownerId === account.id)),
    );
  return can("read") && (!writing || can("create") || can("update"));
}

// Bound requests even when a browser or proxy omits Content-Length.
async function readForm(request: Request): Promise<FormData | Response> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body)
    return invalidForm();
  if (Number(request.headers.get("Content-Length")) > MAX_FORM)
    return tooLarge();
  const reader = request.body.getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FORM) {
        await reader.cancel();
        return tooLarge();
      }
      pieces.push(value);
    }
    return await new Response(new Blob(pieces), {
      headers: { "Content-Type": contentType },
    }).formData();
  } catch {
    return invalidForm();
  } finally {
    reader.releaseLock();
  }
}

function matchesType(bytes: Uint8Array, type: Mime) {
  const head = String.fromCharCode(...bytes.subarray(0, 16));
  const tail = (n: number) => bytes[bytes.length - n];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  switch (type) {
    case "image/png":
      return (
        bytes.length >= 45 &&
        view.getUint32(0) === 0x89504e47 &&
        view.getUint32(4) === 0x0d0a1a0a &&
        view.getUint32(8) === 13 &&
        head.slice(12) === "IHDR" &&
        view.getUint32(16) > 0 &&
        view.getUint32(20) > 0 &&
        view.getUint32(bytes.length - 8) === 0x49454e44
      );
    case "image/jpeg":
      return (
        bytes.length >= 10 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff &&
        tail(2) === 0xff &&
        tail(1) === 0xd9
      );
    case "image/webp":
      return (
        bytes.length >= 20 &&
        head.startsWith("RIFF") &&
        view.getUint32(4, true) + 8 === bytes.length &&
        /^WEBPVP8[ LX]/.test(head.slice(8))
      );
    case "image/gif":
      return (
        bytes.length >= 14 &&
        /^GIF8[79]a/.test(head) &&
        view.getUint16(6, true) > 0 &&
        view.getUint16(8, true) > 0 &&
        tail(1) === 0x3b
      );
    case "application/pdf":
      return (
        /^%PDF-\d\.\d/.test(head) &&
        new TextDecoder().decode(bytes.subarray(-1024)).includes("%%EOF")
      );
  }
}

// D1's wire format expands binary bindings to number arrays. Base64 keeps each
// statement compact and each chunk well below the single-row size limit.
function encodeChunk(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

async function upload(request: Request, db: D1Database, account: Account) {
  const form = await readForm(request);
  if (form instanceof Response) return form;
  const field = form.get("folder") ?? "attachments";
  const file = form.get("file");
  if (
    typeof field !== "string" ||
    !Object.hasOwn(resources, field) ||
    form.getAll("folder").length > 1 ||
    form.getAll("file").length !== 1 ||
    !file ||
    typeof file === "string" ||
    !file.size
  )
    return invalidForm();
  const folder = field as Folder;
  if (!allowed(account, folder, account.id, true)) return forbidden();
  if (file.size > MAX_FILE) return tooLarge();
  const type = file.type as Mime;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (
    !Object.hasOwn(extensions, type) ||
    (type === "application/pdf" && folder !== "attachments") ||
    !matchesType(bytes, type)
  )
    return jsonResponse(400, {
      error: "ชนิดไฟล์ไม่ถูกต้องหรือไฟล์เสียหาย / Unsupported or invalid file.",
    });
  const key =
    "media/d1-" + folder + "/" + crypto.randomUUID() + "." + extensions[type];
  const date = new Date().toISOString();
  const statements = [
    db
      .prepare(
        "INSERT INTO crm_workspace_media (media_key, folder, owner_id, content_type, byte_size, created_at) VALUES (?,?,?,?,?,?)",
      )
      .bind(key, folder, account.id, type, bytes.length, date),
  ];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    statements.push(
      db
        .prepare(
          "INSERT INTO crm_workspace_media_chunks (media_key,chunk_index,content_base64) VALUES (?,?,?)",
        )
        .bind(
          key,
          i / CHUNK_SIZE,
          encodeChunk(bytes.subarray(i, i + CHUNK_SIZE)),
        ),
    );
  }
  const info = { contentType: type, size: bytes.length, storage: "d1" };
  statements.push(
    db
      .prepare(
        "INSERT INTO crm_audit_logs (actor_id, actor_username, actor_role, action, target, detail_json, created_at) VALUES (?,?,?,'media_upload',?,?,?)",
      )
      .bind(
        String(1_000_000 + account.id),
        account.username,
        account.role_key,
        key,
        JSON.stringify(info),
        date,
      ),
  );
  // D1 rolls back the complete batch if metadata, chunks or the audit entry fail.
  await db.batch(statements);
  return jsonResponse(201, { key, url: "/api/media/" + key, ...info });
}

async function download(db: D1Database, account: Account, path: string) {
  const match = pathPattern.exec(path);
  if (!match) return jsonResponse(400, { error: "Invalid media key." });
  const [, key, folder, extension] = match;
  const media = await db
    .prepare(
      "SELECT owner_id,content_type,byte_size FROM crm_workspace_media WHERE media_key=? AND folder=?",
    )
    .bind(key, folder)
    .first<{ owner_id: number; content_type: Mime; byte_size: number }>();
  if (!media) return jsonResponse(404, { error: "Media not found." });
  if (!allowed(account, folder as Folder, media.owner_id, false))
    return forbidden();
  const { byte_size: size, content_type: type } = media;
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > MAX_FILE ||
    extensions[type] !== extension
  )
    return unavailable();
  const chunks = await db
    .prepare(
      "SELECT chunk_index, content_base64 FROM crm_workspace_media_chunks WHERE media_key=? ORDER BY chunk_index LIMIT 21",
    )
    .bind(key)
    .all<{ chunk_index: number; content_base64: string }>();
  if (chunks.results.length !== Math.ceil(size / CHUNK_SIZE))
    return unavailable();
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const row of chunks.results) {
    const binary = atob(row.content_base64);
    if (
      row.chunk_index * CHUNK_SIZE !== offset ||
      binary.length !== Math.min(CHUNK_SIZE, size - offset)
    )
      return unavailable();
    for (let i = 0; i < binary.length; i++)
      bytes[offset++] = binary.charCodeAt(i);
  }
  if (offset !== size || !matchesType(bytes, type)) return unavailable();
  return new Response(bytes, {
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": type,
      "Content-Length": String(size),
      "Content-Disposition":
        type === "application/pdf"
          ? 'attachment; filename="attachment.pdf"'
          : "inline",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

export async function handleWorkspaceMedia(
  request: Request,
  db: D1Database,
  url: URL,
  account: Account | null,
): Promise<Response> {
  if (!account || account.disabled)
    return jsonResponse(401, { error: "Sign in required." });
  try {
    if (request.method === "GET")
      return await download(db, account, url.pathname);
    if (request.method === "POST" && url.pathname === "/api/media/upload")
      return await upload(request, db, account);
    return jsonResponse(405, { error: "Method not allowed." });
  } catch {
    return unavailable();
  }
}
