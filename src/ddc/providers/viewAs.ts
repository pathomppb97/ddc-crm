// A document has one immutable identity. Switching reloads the workspace,
// auth provider and query cache, without changing the CRM session in other tabs.
const key = "ddc.admin.view-as.v1";
type View = { target: string; returnHash: string };
const valid = (target: string) => /^(user:[1-9]\d*|role:[a-z_]+)$/.test(target);

function readView(): View | null {
  if (
    typeof window === "undefined" ||
    import.meta.env.VITE_REMOTE_WORKSPACE !== "true"
  )
    return null;
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return value &&
      valid(value.target) &&
      typeof value.returnHash === "string" &&
      value.returnHash.startsWith("#/")
      ? value
      : null;
  } catch {
    return null;
  }
}
export const adminView = readView();
export const previewMessage =
  "โหมดดูตัวอย่างเท่านั้น กรุณากลับเป็น Super Admin ก่อนบันทึก / Read-only preview";
export function switchView(target: string | null, keepPage = false) {
  const current = location.hash.startsWith("#/") ? location.hash : "#/";
  const returnHash = adminView?.returnHash ?? current;
  if (target) {
    if (!valid(target)) throw Error("Invalid preview");
    sessionStorage.setItem(key, JSON.stringify({ target, returnHash }));
  } else sessionStorage.removeItem(key);
  history.replaceState(
    null,
    "",
    target ? (keepPage ? current : "#/") : returnHash,
  );
  location.reload();
}

export function viewUrl(path: string, target: string) {
  if (!valid(target) || !path.startsWith("/api/"))
    throw Error("Invalid preview URL");
  const prefix = "/api/view-as/" + target + "/";
  const url = new URL(prefix + path.slice(5), location.origin);
  if (!url.pathname.startsWith(prefix)) throw Error("Invalid preview path");
  return url.pathname + url.search + url.hash;
}

export async function crmFetch(path: string, init: RequestInit = {}) {
  if (!adminView) return fetch(path, init);
  if (!["GET", "HEAD"].includes((init.method ?? "GET").toUpperCase()))
    throw Error(previewMessage);
  const response = await fetch(viewUrl(path, adminView.target), {
    ...init,
    cache: "no-store",
    redirect: "error",
  });
  if (
    response.headers.get("X-DDC-Preview") === "unavailable" ||
    response.status === 401
  ) {
    switchView(null);
    throw Error("Preview unavailable");
  }
  return response;
}

// Images and attachment links use the same scoped route as data requests.
export async function readCrmJson(response: Response) {
  if (!adminView) return response.json();
  const { target } = adminView;
  return JSON.parse(await response.text(), (_, value) =>
    typeof value === "string" && value.startsWith("/api/media/")
      ? viewUrl(value, target)
      : value,
  );
}
