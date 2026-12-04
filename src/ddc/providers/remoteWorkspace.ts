import type { CrmDataProvider } from "@/components/atomic-crm/providers/types";
import {
  createDataProvider,
  type CreateFakeRestDataProviderOptions,
} from "@/components/atomic-crm/providers/fakerest/dataProvider";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";

export type WorkspaceDb = Db & Record<string, Array<{ id: string | number }>>;

export const remoteWorkspaceEnabled =
  import.meta.env.VITE_REMOTE_WORKSPACE === "true";

const WRITE_METHODS = new Set([
  "create",
  "update",
  "delete",
  "updateMany",
  "deleteMany",
  "unarchiveDeal",
  "salesCreate",
  "salesUpdate",
  "signUp",
  "updatePassword",
  "mergeContacts",
  "updateConfiguration",
  "convertLead",
  "submitQuotation",
  "decideQuotationApproval",
  "setQuotationStatus",
  "createQuotationRevision",
  "runErpAction",
]);

interface WorkspacePayload {
  seeded: boolean;
  revision: number;
  sourceVersion: string | null;
  collectionRevisions?: Record<string, number>;
  db: WorkspaceDb;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });
  if (response.status === 401) {
    window.location.replace("/");
    throw new Error("กรุณาเข้าสู่ระบบ / Sign in required");
  }
  const payload = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    const error = new Error(
      payload?.error || `Workspace request failed (${response.status})`,
    ) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function seedRemoteCollections(
  seed: WorkspaceDb,
  sourceVersion: string,
): Promise<void> {
  const entries = Object.entries(seed);
  const batchSize = 8;
  for (let i = 0; i < entries.length; i += batchSize) {
    const slice = entries.slice(i, i + batchSize);
    const isFinal = i + batchSize >= entries.length;
    await fetchJson<{ ok: boolean }>("/api/crm/workspace/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceVersion,
        collections: Object.fromEntries(slice),
        final: isFinal,
      }),
    });
  }
}

/**
 * Connect the CRM UI to the shared Cloudflare D1 workspace so all team users
 * read and persist edits against one authoritative database with optimistic concurrency.
 */
export async function openRemoteWorkspace(
  seedBuilder: () => WorkspaceDb,
  sourceVersion: string,
  identity?: Pick<
    CreateFakeRestDataProviderOptions,
    "authProvider" | "getCurrentUser"
  >,
): Promise<CrmDataProvider> {
  let state = await fetchJson<WorkspacePayload>("/api/crm/workspace");
  if (!state.seeded) {
    const initial = seedBuilder();
    await seedRemoteCollections(initial, sourceVersion);
    state = await fetchJson<WorkspacePayload>("/api/crm/workspace");
  }

  let saved = structuredClone(state.db);
  let revision = state.revision;
  let collectionRevisions: Record<string, number> = {
    ...(state.collectionRevisions ?? {}),
  };
  const serialized = new Map<string, string>(
    Object.entries(saved).map(([name, rows]) => [name, JSON.stringify(rows)]),
  );

  const build = (db: WorkspaceDb) =>
    createDataProvider({
      db: structuredClone(db),
      latency: 0,
      silent: true,
      ...identity,
    });

  let current = build(saved);
  let queue = Promise.resolve();
  const resources = [...Object.keys(saved)];

  return new Proxy(current, {
    get(_target, property) {
      const key = property as keyof CrmDataProvider;
      if (!WRITE_METHODS.has(String(property))) {
        const value = current[key];
        return typeof value === "function" ? value.bind(current) : value;
      }
      return (...args: unknown[]) => {
        const change = queue.then(async () => {
          const draft = build(saved);
          const method = draft[key];
          if (typeof method !== "function") {
            throw new Error("Unknown CRM mutation.");
          }
          const result = await Reflect.apply(method, draft, args);

          const nextEntries = await Promise.all(
            resources.map(async (resource) => {
              const { data } = await draft.getList(resource, {
                pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
                sort: { field: "id", order: "ASC" },
                filter: {},
              });
              return [resource, data] as const;
            }),
          );

          const next = Object.fromEntries(nextEntries) as WorkspaceDb;
          const changes: Record<string, unknown[]> = {};
          const nextSerialized = new Map<string, string>();
          for (const [resource, rows] of nextEntries) {
            const json = JSON.stringify(rows);
            nextSerialized.set(resource, json);
            if (serialized.get(resource) !== json) {
              changes[resource] = rows;
            }
          }

          if (Object.keys(changes).length > 0) {
            const changedRevisions: Record<string, number> = {};
            for (const name of Object.keys(changes)) {
              if (typeof collectionRevisions[name] === "number") {
                changedRevisions[name] = collectionRevisions[name];
              }
            }
            try {
              const updated = await fetchJson<{
                revision: number;
                collectionRevisions?: Record<string, number>;
              }>("/api/crm/workspace", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  expectedRevision: revision,
                  collectionRevisions: changedRevisions,
                  changes,
                }),
              });
              revision = updated.revision;
              if (updated.collectionRevisions) {
                collectionRevisions = {
                  ...collectionRevisions,
                  ...updated.collectionRevisions,
                };
              }
            } catch (err) {
              const status =
                err && typeof err === "object" && "status" in err
                  ? (err as { status?: number }).status
                  : undefined;
              if (status === 409) {
                throw new Error(
                  "มีผู้ใช้งานอื่นบันทึกข้อมูลชุดเดียวกันก่อนหน้า กรุณารีเฟรชหน้าจอแล้วลองใหม่ / Another user modified the same collection. Reload before retrying.",
                );
              }
              if (status === 413) {
                throw new Error(
                  "ขนาดข้อมูลเกินขีดจำกัด 900 KB ต่อตาราง กรุณาลดขนาดรูปภาพหรือใช้การอัปโหลดผ่าน R2 / Collection payload exceeds the 900 KB limit.",
                );
              }
              if (status === 403) {
                throw new Error(
                  "ไม่มีสิทธิ์แก้ไขข้อมูลส่วนนี้ / You do not have permission to modify this collection.",
                );
              }
              throw err;
            }
          }

          for (const [resource, json] of nextSerialized) {
            serialized.set(resource, json);
          }
          saved = next;
          current = draft;
          return result;
        });
        queue = change.then(
          () => undefined,
          () => undefined,
        );
        return change;
      };
    },
  });
}
