// The login page and authenticated app shell run this before either UI starts.
export const erpOAuthCallbackScript = `(() => {
  if (location.pathname !== "/" || !location.hash || location.hash.startsWith("#/")) return;
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("code") && !params.has("error")) return;
  history.replaceState(null, "", location.pathname);
  document.documentElement.dataset.erpOAuthCallback = "true";
  const state = params.get("state");
  if (state) {
    const result = {
      type: "ddc-erp-oauth",
      state,
      code: params.has("error") ? null : params.get("code"),
      supportCode: params.has("error") ? params.get("error_description")?.match(/\\bAADSTS\\d{4,9}\\b/i)?.[0]?.toUpperCase() : undefined
    };
    try {
      if (window.opener) window.opener.postMessage(result, location.origin);
    } catch {}
    try {
      const channel = new BroadcastChannel("ddc-erp-oauth-" + state);
      channel.postMessage(result);
      channel.close();
    } catch {}
  }
  const finish = () => {
    document.body.textContent = "กลับไปยังแท็บ CRM / Return to the CRM tab.";
    window.close();
  };
  if (document.body) finish();
  else document.addEventListener("DOMContentLoaded", finish, { once: true });
})();`;
