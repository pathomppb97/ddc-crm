import { randomBytes } from "node:crypto";

export function serveRemoteLogin(res) {
  const nonce = randomBytes(16).toString("base64");
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  });
  res.end(`<!doctype html>
<html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DDC Agriculture CRM</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at top,#284837,#101714 65%);color:#f3f5f1;font:16px/1.5 system-ui,sans-serif;color-scheme:dark}
main{width:min(100%,420px);padding:clamp(20px,6vw,32px);background:#101714;border:1px solid #596e60;border-radius:18px}
p{margin:0;color:#b7d798}h1{margin:8px 0 24px;font-size:30px}
form{display:grid;gap:14px}label{display:grid;gap:6px}
input,button{min-height:48px;border-radius:9px;font:inherit;padding:8px 12px}
input{width:100%;background:#1c2721;color:inherit;border:1px solid #78877c}
input:focus-visible,button:focus-visible{outline:2px solid #b7d798;outline-offset:3px}
button{background:#b7d798;color:#101714;font-weight:700;border:0;cursor:pointer}
button:disabled{opacity:.65}#error{color:#ffb0ad}
</style>
<main>
<p lang="en">DDC AGRICULTURE CRM</p><h1>เข้าสู่ระบบ</h1>
<form id="login" method="post" action="/api/lan-accounts/login">
<label>ชื่อผู้ใช้<input name="username" autocomplete="username" autocapitalize="none" required></label>
<label>รหัสผ่าน<input name="password" type="password" autocomplete="current-password" required></label>
<button type="submit">เข้าสู่ระบบ</button>
<p id="error" role="alert" hidden></p>
</form></main>
<script nonce="${nonce}">
const form = document.getElementById("login");
const error = document.getElementById("error");
const button = form.querySelector("button");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  error.hidden = true;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    history.replaceState(null, "", "/#/");
    location.reload();
  } catch (failure) {
    error.textContent = failure.message;
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
});
</script></html>`);
}
