import { adminView, switchView } from "@/ddc/providers/viewAs";
import { memoryStore } from "ra-core";
import { CRM } from "@/components/atomic-crm/root/CRM";
import { createAuthProvider } from "@/components/atomic-crm/providers/fakerest/authProvider";
import { createLanAuth } from "@/ddc/providers/lanAuth";
import { ddcConfiguration } from "@/ddc/config";
import { generateAgricultureData } from "@/ddc/demo/agricultureData";
import { agriculture } from "@/ddc/agriculture/data";
import { openLocalWorkspace } from "@/ddc/providers/localWorkspace";
import {
  openRemoteWorkspace,
  remoteWorkspaceEnabled,
} from "@/ddc/providers/remoteWorkspace";
import { buildInitialAgricultureDb } from "@/ddc/providers/initialAgricultureDb";
import { machineModelAddition } from "@/ddc/demo/machineModelData";
import {
  customerSegmentationVersion,
  importCustomerSegmentation,
} from "@/ddc/demo/customerSegmentationData";

/**
 * Agriculture workspace:
 * - In remote Cloudflare mode (`VITE_REMOTE_WORKSPACE=true`), reads and persists
 *   all CRM collections in shared Cloudflare D1 across the team.
 * - Otherwise seeds IndexedDB locally in the browser.
 */
const useLanAccounts = import.meta.env.VITE_LAN_ACCOUNTS === "true";
const lanAuth = useLanAccounts ? createLanAuth() : null;
const identity = lanAuth
  ? { authProvider: lanAuth.authProvider, getCurrentUser: lanAuth.getUser }
  : undefined;
const startup = await (
  remoteWorkspaceEnabled
    ? openRemoteWorkspace(
        buildInitialAgricultureDb,
        agriculture.source_version,
        identity,
      )
    : openLocalWorkspace(
        generateAgricultureData(),
        agriculture.source_version,
        undefined,
        machineModelAddition(),
        identity,
        {
          version: customerSegmentationVersion,
          apply: importCustomerSegmentation,
        },
      )
)
  .then((provider) => ({ provider, error: null }))
  .catch((error: unknown) => ({
    provider: null,
    error: error instanceof Error ? error.message : String(error),
  }));
const App = () =>
  startup.provider ? (
    <CRM
      {...ddcConfiguration}
      dataProvider={startup.provider}
      authProvider={
        lanAuth?.authProvider ?? createAuthProvider(startup.provider)
      }
      store={memoryStore()}
    />
  ) : remoteWorkspaceEnabled ? (
    <main
      className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center px-5 py-10 text-foreground"
      lang="th"
    >
      <section
        className="rounded-2xl border bg-card p-6 shadow-sm"
        role="alert"
      >
        <p className="mb-2 text-sm font-semibold text-primary">
          DDC Agriculture CRM
        </p>
        <h1 className="text-2xl font-bold">โหลดข้อมูลทีมไม่สำเร็จ</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง หากยังเปิดไม่ได้
          โปรดติดต่อผู้ดูแลระบบ
        </p>
        <button
          type="button"
          className="mt-5 min-h-11 cursor-pointer rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          ลองโหลดอีกครั้ง
        </button>
        {adminView && (
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => switchView(null)}
          >
            กลับเป็น Super Admin
          </button>
        )}
      </section>
    </main>
  ) : (
    <main className="mx-auto max-w-2xl p-8" role="alert">
      <h1 className="text-xl font-semibold">
        Local CRM storage needs attention
      </h1>
      <p className="mt-4">{startup.error}</p>
      <p className="mt-4">
        Existing saved data has not been deleted. Keep this browser profile and
        use the same CRM address.
      </p>
    </main>
  );

export default App;
