import {
  crmFetch,
  readCrmJson,
  adminView,
  previewMessage,
} from "@/ddc/providers/viewAs";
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
  "runWorkspaceTransaction",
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

interface WorkspaceIdentity {
  actorId: number;
  roleKey: string;
  revision: number;
}
interface WorkspacePayload extends WorkspaceIdentity {
  seeded: boolean;
  sourceVersion: string | null;
  collectionRevisions?: Record<string, number>;
  db: WorkspaceDb;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await crmFetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  });
  if (response.status === 401) {
    window.location.replace("/");
    throw new Error("กรุณาเข้าสู่ระบบ / Sign in required");
  }
  const payload = (await readCrmJson(response).catch(() => null)) as T & {
    error?: string;
  };
  if (!response.ok) {
    const error = new Error(
      (
        {
          403: "ไม่มีสิทธิ์บันทึกข้อมูลส่วนนี้",
          409: "ข้อมูลในระบบเปลี่ยนแล้ว กรุณาโหลดข้อมูลล่าสุดและตรวจสอบก่อนบันทึกอีกครั้ง",
          413: "ข้อมูลมีขนาดใหญ่เกินกำหนด กรุณาลดขนาดไฟล์แนบ",
        } as Record<number, string>
      )[response.status] ||
        payload?.error ||
        `Workspace request failed (${response.status})`,
    ) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  if (!payload)
    throw new Error(
      "ยังไม่ได้รับผลยืนยันจากระบบ กรุณาตรวจสอบข้อมูลก่อนบันทึกซ้ำ",
    );
  return payload;
}

async function seedRemoteCollections(
  seed: WorkspaceDb,
  sourceVersion: string,
): Promise<void> {
  const entries = Object.entries({ ...seed, sales: [] });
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

  const build = (db: WorkspaceDb) =>
    createDataProvider({
      db: structuredClone(db),
      latency: 0,
      silent: true,
      ...identity,
    });

  const validate = (data: WorkspacePayload) => {
    if (
      !data.seeded ||
      !data.actorId ||
      !data.roleKey ||
      !data.collectionRevisions ||
      !data.db?.companies ||
      !Number.isSafeInteger(data.revision)
    )
      throw new Error("ไม่สามารถยืนยันข้อมูลส่วนกลางได้ กรุณาโหลดใหม่");
    return data;
  };
  let current = build(validate(state).db);
  let queue = Promise.resolve();
  let behind = false;
  const enqueue = <T>(job: () => Promise<T>) => {
    const next = queue.then(job);
    queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };
  function checkActor(data: WorkspaceIdentity) {
    if (data.actorId !== state.actorId || data.roleKey !== state.roleKey) {
      window.location.replace("/");
      throw new Error("บัญชีหรือสิทธิ์เปลี่ยนแล้ว กรุณาเข้าสู่ระบบอีกครั้ง");
    }
  }
  const refreshWorkspace = (force = false, defer = false) =>
    enqueue(async () => {
      const latest = await fetchJson<WorkspaceIdentity>(
        "/api/crm/workspace/revision",
      );
      checkActor(latest);
      if (!force && !behind && latest.revision === state.revision)
        return "current";
      if (defer) return "pending";
      const snapshot = validate(
        await fetchJson<WorkspacePayload>("/api/crm/workspace"),
      );
      checkActor(snapshot);
      current = build(snapshot.db);
      state = snapshot;
      behind = false;
      return "updated";
    });

  // Read both sides through the same adapter. Natural row order and computed
  // columns are not evidence that a user changed a collection.
  const serverOwned = new Set(["sales", "role_permissions", "audit_log"]);
  const snapshot = async (draft: CrmDataProvider) =>
    Object.fromEntries(
      await Promise.all(
        Object.keys(state.db)
          .filter((name) => !serverOwned.has(name))
          .map(async (resource) => {
            const { data } = await draft.getList(resource, {
              pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
              sort: { field: "id", order: "ASC" },
              filter: {},
            });
            return [resource, JSON.stringify(data)] as const;
          }),
      ),
    );
  return new Proxy(current, {
    get(_target, property) {
      if (property === "refreshWorkspace") return refreshWorkspace;
      const key = property as keyof CrmDataProvider;
      if (!WRITE_METHODS.has(String(property))) {
        const value = current[key];
        return typeof value === "function" ? value.bind(current) : value;
      }
      return (...args: unknown[]) =>
        enqueue(async () => {
          if (adminView) throw Error(previewMessage);
          if (
            ["salesCreate", "salesUpdate", "signUp", "updatePassword"].includes(
              String(property),
            ) ||
            (typeof args[0] === "string" && serverOwned.has(args[0]))
          ) {
            throw new Error("กรุณาจัดการบัญชีผ่านเมนูบัญชีผู้ใช้");
          }
          if (property === "runErpAction")
            throw new Error("ยังไม่ได้เปิดการเชื่อมต่อ ERP สำหรับการทำงานนี้");
          if (
            (property === "update" || property === "delete") &&
            typeof args[0] === "string"
          ) {
            const params = args[1] as {
              id: unknown;
              previousData?: Record<string, unknown>;
              data?: Record<string, unknown>;
            };
            const previous = params.previousData;
            const latest = state.db[args[0]]?.find(
              (row) => String(row.id) === String(params.id),
            ) as Record<string, unknown> | undefined;
            if (
              previous &&
              (!latest ||
                Object.keys(previous).some(
                  (field) =>
                    (property === "delete" ||
                      Object.hasOwn(params.data ?? {}, field)) &&
                    Object.hasOwn(latest, field) &&
                    JSON.stringify(previous[field]) !==
                      JSON.stringify(latest[field]),
                ))
            )
              throw new Error(
                "รายการนี้มีการเปลี่ยนแปลง กรุณาเปิดข้อมูลล่าสุดก่อนบันทึก",
              );
          }
          const draft = build(state.db);
          const before = await snapshot(draft);
          const method = draft[key];
          let result: unknown;
          if (
            property === "runWorkspaceTransaction" &&
            typeof args[0] === "function"
          ) {
            result = await args[0](draft);
          } else {
            if (typeof method !== "function")
              throw new Error("Unknown CRM mutation.");
            result = await Reflect.apply(method, draft, args);
          }
          const after = await snapshot(draft);
          const names = Object.keys(after).filter(
            (name) => before[name] !== after[name],
          );
          if (!names.length) return result;
          const changes = Object.fromEntries(
            names.map((name) => [name, JSON.parse(after[name])]),
          );
          const expected = Object.fromEntries(
            names.map((name) => [name, state.collectionRevisions?.[name]]),
          );
          const updated = await fetchJson<{
            ok: boolean;
            revision: number;
            collectionRevisions: Record<string, number>;
          }>("/api/crm/workspace", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              actorId: state.actorId,
              roleKey: state.roleKey,
              expectedRevision: state.revision,
              collectionRevisions: expected,
              changes,
            }),
          });
          if (
            !updated.ok ||
            !Number.isSafeInteger(updated.revision) ||
            names.some(
              (name) =>
                updated.collectionRevisions?.[name] !==
                Number(expected[name]) + 1,
            )
          ) {
            behind = true;
            throw new Error(
              "ยังไม่ได้รับผลยืนยันจากระบบ กรุณาตรวจสอบข้อมูลก่อนบันทึกซ้ำ",
            );
          }
          // Never advance a revision for rows that this browser has not read.
          behind ||= updated.revision !== state.revision + 1;
          state.revision = updated.revision;
          for (const name of names) {
            state.db[name] = changes[name];
            state.collectionRevisions![name] =
              updated.collectionRevisions[name];
          }
          if (names.includes("notifications")) {
            state.db["notifications"] = changes.notifications.filter(
              (row: { recipient_sales_id: unknown }) =>
                String(row.recipient_sales_id) === String(state.actorId),
            );
          }
          // Replace speculative adapter-generated history with the server's audit at the next poll.
          behind ||=
            state.db.audit_log.length > 0 || state.roleKey === "super_admin";
          current = build(state.db);
          return result;
        });
    },
  });
}
