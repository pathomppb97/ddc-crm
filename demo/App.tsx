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
