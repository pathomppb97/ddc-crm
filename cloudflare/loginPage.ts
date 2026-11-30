const hex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export function serveLoginPage(): Response {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = hex(nonceBytes);

  const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DDC Agriculture CRM: เข้าสู่ระบบ</title>
<style nonce="${nonce}">
/* Hallmark · shape: app screen · genre: modern-minimal · theme: Coral (deal 1/3) · redesign: full · modes: light+dark · contrast: pass · v2.0.0 */
:root{
  color-scheme:light dark;
  --paper:oklch(96.6% 0.005 68);
  --sheet:oklch(99.2% 0.0025 75);
  --well:oklch(94.4% 0.006 66);
  --ink:oklch(20.5% 0.011 55);
  --muted:oklch(46.5% 0.011 60);
  --rule:oklch(88.2% 0.008 64);
  --edge:oklch(73.5% 0.011 62);
  --accent:oklch(37.5% 0.082 162);
  --accent-hover:oklch(32.5% 0.082 162);
  --accent-ink:oklch(98.5% 0.004 80);
  --focus:oklch(43% 0.11 162);
  --brand-red:oklch(52% 0.21 27);
  --err:oklch(51% 0.175 26);
  --err-bg:oklch(95% 0.028 26);
  --err-bd:oklch(84% 0.065 26);
  --shadow:0 1px 2px oklch(22% 0.01 55 / .05),0 10px 28px -14px oklch(22% 0.012 55 / .12);
  --font:"IBM Plex Sans Thai","Inter",system-ui,-apple-system,"Segoe UI",sans-serif;
}
@media(prefers-color-scheme:dark){
  :root{
    --paper:oklch(14.5% 0.005 60);
    --sheet:oklch(18.2% 0.006 60);
    --well:oklch(22.2% 0.007 60);
    --ink:oklch(93.5% 0.005 72);
    --muted:oklch(69% 0.008 65);
    --rule:oklch(27.5% 0.007 60);
    --edge:oklch(38% 0.009 62);
    --accent:oklch(69% 0.112 162);
    --accent-hover:oklch(74% 0.112 162);
    --accent-ink:oklch(15% 0.018 162);
    --focus:oklch(73% 0.125 162);
    --brand-red:oklch(62% 0.2 27);
    --err:oklch(74% 0.16 25);
    --err-bg:oklch(23.5% 0.042 25);
    --err-bd:oklch(37% 0.08 25);
    --shadow:none;
  }
}
*{box-sizing:border-box}
html,body{overflow-x:clip}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:var(--paper);color:var(--ink);font:15px/1.55 var(--font);-webkit-font-smoothing:antialiased}
main{width:min(100%,420px);padding:clamp(24px,5vw,36px);background:var(--sheet);border:1px solid var(--rule);border-radius:10px;box-shadow:var(--shadow)}
.brand{display:flex;align-items:center;gap:12px;margin:0 0 22px;padding-bottom:18px;border-bottom:1px solid var(--rule)}
.mark{font-weight:700;font-size:20px;letter-spacing:-.02em;color:var(--brand-red);line-height:1}
.divider{width:1px;height:18px;background:var(--rule)}
.sub{font-size:13px;font-weight:600;color:var(--muted)}
h1{margin:0 0 6px;font-size:24px;font-weight:600;line-height:1.25;letter-spacing:-.02em;text-wrap:balance}
.hint{margin:0 0 22px;color:var(--muted);font-size:13.5px}
form{display:grid;gap:14px}
label{display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--muted)}
input,button{min-height:44px;border-radius:7px;font:inherit}
input{width:100%;padding:0 12px;background:var(--sheet);color:var(--ink);border:1px solid var(--edge);font-size:15px;font-weight:400;transition:border-color 120ms ease-out}
input:hover{border-color:var(--muted)}
input:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
button{margin-top:6px;padding:0 16px;background:var(--accent);color:var(--accent-ink);font-size:14.5px;font-weight:600;border:0;cursor:pointer;transition:background-color 150ms ease-out,transform 120ms ease-out}
button:hover{background:var(--accent-hover)}
button:active{transform:translateY(1px)}
button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
button:disabled{opacity:.55;cursor:not-allowed;transform:none}
#error{margin:2px 0 0;padding:10px 12px;border-radius:7px;background:var(--err-bg);border:1px solid var(--err-bd);color:var(--err);font-size:13.5px;font-weight:500}
.footer{margin-top:22px;padding-top:14px;border-top:1px solid var(--rule);font-size:12px;color:var(--muted);line-height:1.5}
@media(prefers-reduced-motion:reduce){input,button{transition:none}}
</style>
</head>
<body>
<main>
  <div class="brand">
    <span class="mark" lang="en">DDC</span>
    <span class="divider" aria-hidden="true"></span>
    <span class="sub" lang="en">Agriculture CRM</span>
  </div>
  <h1>เข้าสู่ระบบ</h1>
  <p class="hint">ใช้งานด้วยบัญชีและรหัสผ่านที่ผู้ดูแลระบบ (Admin) กำหนดให้เท่านั้น</p>
  <form id="login" method="post" action="/api/lan-accounts/login">
    <label>ชื่อผู้ใช้ / รหัสพนักงาน
      <input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="32">
    </label>
    <label>รหัสผ่าน
      <input name="password" type="password" autocomplete="current-password" required maxlength="128">
    </label>
    <button type="submit">เข้าสู่ระบบ</button>
    <p id="error" role="alert" hidden></p>
  </form>
  <p class="footer">DDC Sprocket Co., Ltd. ระบบงานขายและจัดการลูกค้าภายในองค์กร</p>
</main>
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
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "เข้าสู่ระบบไม่สำเร็จ");
    history.replaceState(null, "", "/#/");
    location.reload();
  } catch (failure) {
    error.textContent = failure.message || "เกิดข้อผิดพลาด กรุณาลองใหม่";
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
});
</script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
    },
  });
}
