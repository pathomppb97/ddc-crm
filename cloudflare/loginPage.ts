import { loginArt } from "./loginArt.ts";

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
:root {
  color-scheme:light dark;
  --canvas:#f4f2ee;--paper:#fff;--ink:#1c1b19;--muted:#6b675f;--rule:#e6e2da;
  --edge:#cfc9bd;--accent:#1f7a4d;--hover:#0b5d3b;--on-accent:#fff;
  --danger:#9b2c1f;--warning:#fde7e4;--focus:#1f7a4d;
}
@media(prefers-color-scheme:dark) {
  :root {
    --canvas:#0c131e;--paper:#15202f;--ink:#f3f6fa;--muted:#b4c3d2;--rule:#354557;
    --edge:#728296;--accent:#65d9ac;--hover:#8cebc6;--on-accent:#082e24;
    --danger:#ffb5bc;--warning:#45252d;--focus:#79e8be;
  }
  .scene {filter:brightness(.76)}
}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:clamp(16px,4vw,56px);background:var(--canvas);color:var(--ink);font:16px/1.55 "IBM Plex Sans Thai","Leelawadee UI",Tahoma,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{width:min(100%,1010px);display:grid;grid-template-columns:minmax(390px,1fr) 1.04fr;background:var(--paper);border:1px solid var(--rule);border-radius:16px;box-shadow:0 16px 48px -30px #13201a42;overflow:hidden}
.panel{padding:clamp(32px,4.2vw,60px);display:grid;align-content:center;min-width:0}
.brand{display:flex;align-items:center;gap:14px;margin-bottom:clamp(32px,5vh,56px);font:700 clamp(16px,1.48vw,20px)/1.25 "IBM Plex Sans Thai",system-ui,sans-serif;letter-spacing:-.025em}
.brand svg{width:88px;flex-shrink:0;fill:#e21d28}
.brand span{border-left:1px solid var(--rule);padding-left:14px}
h1{margin:0;font-size:clamp(29px,2.7vw,36px);font-weight:700;line-height:1.35}
.hint{margin:4px 0 26px;color:var(--muted);font-size:15px}
form,.field{display:grid;min-width:0;gap:18px}
.field{gap:7px}
label{font-size:15px;font-weight:600}
input,button{font:inherit;min-width:0;min-height:48px;border-radius:12px}
input{width:100%;padding:0 14px;background:var(--paper);color:var(--ink);border:1px solid var(--edge)}
input:hover{border-color:var(--muted)}
input:focus{border-color:var(--focus);outline:3px solid color-mix(in srgb,var(--focus) 18%,transparent)}
button{cursor:pointer;border:0;display:inline-flex;align-items:center;justify-content:center;gap:10px}
button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.password{position:relative}
#password{padding-inline-end:52px}
#password::-ms-reveal{display:none}
#reveal{position:absolute;right:2px;top:2px;min-height:44px;width:44px;background:transparent;color:var(--muted)}
#reveal:hover{color:var(--accent);background:var(--canvas)}
#reveal[aria-pressed="false"] .slash{display:none}
button[type=submit]{margin-top:6px;background:var(--accent);color:var(--on-accent);font-size:17px;font-weight:600}
button[type=submit]:hover{background:var(--hover)}
button:disabled{opacity:.72;cursor:wait}
#error{margin:0;padding:10px 14px;border-radius:9px;background:var(--warning);color:var(--danger);font-size:15px}
.footer{margin:24px 0 0;padding-top:20px;border-top:1px solid var(--rule);font-size:14px;color:var(--muted)}
.scene{position:relative;margin:12px 12px 12px 0;border-radius:12px;overflow:hidden;background:#accfbe}
.scene svg{position:absolute;inset:0;width:100%;height:100%}
@media(max-width:800px){
  main{width:min(100%,470px);grid-template-columns:minmax(0,1fr)}
  .scene{grid-row:1;height:clamp(86px,17svh,145px);margin:10px 10px 0}
  .scene svg{height:215%;top:-16%}
  .panel{padding:clamp(22px,5vw,36px)}
  .brand{margin-bottom:24px}
  .hint{margin-bottom:20px}
}
@media(max-width:375px){
  body{padding:10px}.panel{padding-inline:18px}.brand{gap:10px;font-size:15px}.brand svg{width:72px}.brand span{padding-left:10px}
}
@media(max-height:650px){
  .brand{margin-bottom:18px}.scene{display:none}main{grid-template-columns:minmax(0,1fr);max-width:460px}.panel{padding-block:22px}.footer{margin-top:16px;padding-top:14px}.hint{margin-bottom:16px}form{gap:14px}
}
.desktop{display:none}
@media(min-width:1024px){
  :root{--accent:#005d32;--hover:#003e23;--on-accent:#fff;--ink:#080e11;--muted:#33463c;--edge:#97a3a9;--canvas:#e8f3ef;--rule:#cdd8d3;--paper:white;color-scheme:light}
  .mobile{display:none}
  .desktop{display:flex}
  body{padding:0;font-family:"Leelawadee UI",Tahoma,system-ui,sans-serif}
  main{width:100%;min-height:100svh;grid-template-columns:55.45fr 44.55fr;max-width:none;border:none;border-radius:0;box-shadow:none;background:#375636}
  .panel{position:relative;z-index:1;background:var(--paper);padding:clamp(22px,4svh,52px) clamp(38px,4vw,88px);border-radius:30px 0 0 30px;grid-area:1/2;grid-template-rows:auto auto auto 1fr auto;align-content:start}
  .scene{display:block;grid-area:1/1;margin:0 -34px 0 0;border-radius:0;filter:none;background:#375636 url("${loginArt}") left center/cover no-repeat}
  .scene svg{display:none}
  #welcome{justify-content:center}
  .brand{flex-direction:column;margin:0 0 clamp(14px,3vh,32px);gap:6px;font-size:clamp(26px,3.95svh,44px);color:#0e1110}
  .brand svg{width:clamp(135px,20svh,210px);fill:#ed1319}
  .brand span{border:0;padding:0}
  h1{text-align:center;font-weight:800;font-size:clamp(40px,6.35svh,68px);margin:0 0 clamp(14px,2.5vh,34px)}
  form{gap:clamp(12px,2.2vh,25px)}
  label{display:flex;align-items:center;gap:14px;font-size:clamp(17px,2.32svh,24px);font-weight:700}
  input{font-size:clamp(18px,2.45svh,25px);min-height:clamp(46px,5.8svh,60px);border-width:1.5px;padding-inline:22px}
  #reveal{height:calc(100% - 4px);width:54px;color:var(--ink)}
  button[type=submit]{margin:4px 0 0;font-size:clamp(23px,3.1svh,33px);min-height:clamp(52px,6.5svh,70px);border-radius:14px;font-weight:700;flex-direction:row-reverse;background:linear-gradient(#006733,#004d2f)}
  button[type=submit]:hover{background:var(--hover)}
  button[type=submit] svg{width:1.1em;height:1.1em}
  .help{font-size:clamp(16px,2svh,21px);display:flex;justify-content:space-between;gap:12px;align-items:center;margin-top:-6px}
  .help button{color:var(--accent);text-decoration:underline;background:none;font-weight:600;min-height:32px;padding:0}
  .help label{font-size:inherit;font-weight:500;cursor:pointer;gap:10px}
  .help input{width:24px;min-height:24px;accent-color:var(--accent);margin:0;padding:0}
  .languages{align-self:end;gap:12px;justify-content:center;margin:clamp(18px,4vh,44px) 0 0}
  .languages button{background:var(--paper);color:var(--ink);min-height:42px;min-width:84px;border:1px solid var(--edge);border-radius:80px;font-size:18px;font-weight:600}
  .languages button[aria-pressed=true]{background:var(--accent);color:white;border-color:var(--accent)}
  .footer{margin-top:clamp(18px,3vh,35px);text-align:center;font-size:clamp(15px,1.1vw,19px)}
  .support{width:min(440px,92vw);margin:auto;padding:26px;text-align:left;background:var(--paper);color:var(--ink);border:1px solid var(--edge);border-radius:20px;box-shadow:0 18px 54px #14282040}
  .support::backdrop{background:#071c1659;backdrop-filter:blur(3px)}
  .support h2{font-size:22px;margin:0 0 12px}.support p{font-size:18px;margin:0 0 20px}
  .support button{background:var(--accent);color:white;min-height:42px;padding:6px 24px;font-weight:600;font-size:17px;float:right;border-radius:10px}
  .desktop[hidden]{display:none}
  @media(max-height:760px){.panel{padding-block:18px}.brand svg{width:119px}.brand{font-size:25px;margin-bottom:8px}h1{font-size:38px;margin-bottom:10px}.languages{margin-top:18px}.footer{padding-top:14px;margin-top:14px}form{gap:12px}}
}
</style>
</head>
<body>
<main>
  <section class="panel" aria-labelledby="heading">
    <div class="brand" lang="en">
      <svg viewBox="0 0 288 84" role="img" aria-label="DDC">
        <defs><path id="letter" fill-rule="evenodd" d="M0 10h57a32 32 0 1 1 0 64H0V63h17V21H0ZM38 21v42h19a21 21 0 1 0 0-42ZM53 0h6a42 42 0 1 1 0 84h-6v-8h6a34 34 0 1 0 0-68h-6Z"/></defs>
        <use href="#letter"/><use href="#letter" x="98"/>
        <path d="M246 0h-5a42 42 0 0 0 0 84h5v-8h-5a34 34 0 0 1 0-68h5ZM288 10h-45a32 32 0 1 0 0 64h45V63l-55-11a10.3 10.3 0 0 1 0-20l55-11Z"/>
        <circle cx="279" cy="42" r="8" stroke="#e21d28" stroke-width="1.5" fill="none"/>
        <path fill-rule="evenodd" d="M276 37h3.5c4 0 4.5 4.5 1.4 5.6L283 47h-2l-2-4h-1.4v4H276Zm1.6 1.5v3h1.9c2 0 2-3 0-3Z"/>
      </svg>
      <span>Agriculture CRM</span>
    </div>
    <h1 id="heading"><span class="mobile">เข้าสู่ระบบ</span><span class="desktop" id="welcome">ยินดีต้อนรับ</span></h1>
    <p class="hint mobile">ใช้บัญชีพนักงานที่ผู้ดูแลระบบกำหนดให้</p>
    <form id="login" method="post" action="/api/lan-accounts/login">
      <div class="field">
        <label for="username"><svg class="desktop" aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="20" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1" fill="white"/><circle cx="8" cy="12" r="2"/><path d="M4 18q4-6 8 0M14 11h5m-5 4h4"/></svg><span class="mobile">ชื่อผู้ใช้ / รหัสพนักงาน</span><span class="desktop" id="user-label">รหัสพนักงาน (Employee ID)</span></label>
        <input id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="32">
      </div>
      <div class="field">
        <label for="password"><svg class="desktop" aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/></svg><span class="mobile">รหัสผ่าน</span><span class="desktop" id="pass-label">รหัสผ่าน (Password)</span></label>
        <div class="password">
          <input id="password" name="password" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required maxlength="128">
          <button type="button" id="reveal" aria-label="แสดงรหัสผ่าน" aria-controls="password" aria-pressed="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M2 12C6 2 18 2 22 12C18 22 6 22 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="desktop help"><label><input type="checkbox" id="remember"><span id="remember-label">จำรหัสพนักงาน</span></label><button type="button" id="forgot" aria-expanded="false" aria-controls="help">ลืมรหัสผ่าน?</button></div>
      <dialog id="help" class="support" aria-labelledby="help-title"><h2 id="help-title">ลืมรหัสผ่าน?</h2><p id="help-copy">ติดต่อผู้ดูแลระบบ CRM เพื่อขอตั้งรหัสผ่านใหม่</p><button type="button" id="help-close">ปิด</button></dialog>
      <p id="error" role="alert" hidden></p>
      <button type="submit"><span aria-live="polite">เข้าสู่ระบบ</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
      </button>
    </form>
    <nav class="desktop languages" aria-label="Language"><button type="button" id="th" aria-pressed="true">TH</button><button type="button" id="en" aria-pressed="false">EN</button></nav>
    <p class="footer" id="footer">หากลืมรหัสผ่านหรือต้องการขอบัญชี กรุณาติดต่อผู้ดูแลระบบ</p>
  </section>
  <div class="scene" aria-hidden="true">
    <svg viewBox="0 0 520 620" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stop-color="#aed7ce"/><stop offset=".52" stop-color="#ffedbf"/><stop offset="1" stop-color="#f4d890"/>
        </linearGradient>
        <linearGradient id="hills" x2=".8" y2="1">
          <stop stop-color="#93b572"/><stop offset=".6" stop-color="#548e5d"/><stop offset="1" stop-color="#276952"/>
        </linearGradient>
        <linearGradient id="crop" x2=".38" y2="1">
          <stop stop-color="#a8c66b"/><stop offset="1" stop-color="#387c54"/>
        </linearGradient>
        <path id="cane" d="M0 0Q0-106 13-207Q4-170 2-138Q-6-201-58-211Q-17-190-2-117Q-25-164-73-148Q-24-152-4-92Q2-55-6-1ZM-1-118Q11-185 69-192Q19-172-1-93ZM-1-75Q28-151 78-126Q30-130-1-52ZM-2-55Q-16-119-75-106Q-22-92-3-28Z"/>
        <path id="palm" d="M0 0q2-24-3-44l3-1Q5-21 4 0ZM-2-44q-14-6-21 4 5-13 19-8-9-9-16-7 7-5 17 4-3-7-1-11 5 8 4 12 9-11 19-7-8 0-15 9 13-5 20 7-13-9-21-3 9 2 10 13-6-9-14-12-11 4-12 13-1-12 11-14"/>
      </defs>
      <path fill="url(#sky)" d="M0 0h520v620H0z"/>
      <circle cx="335" cy="203" r="65" fill="#fff7d7"/>
      <g fill="#fff9e2" opacity=".54">
        <path d="M-5 154Q73 145 118 153T252 155Q101 161-5 157Z"/>
        <path d="M242 190Q321 183 373 189T544 181V188Q438 200 242 190Z"/>
        <path d="M13 107Q97 96 156 105T222 108Q131 106 13 107Z"/>
      </g>
      <path d="M0 251Q36 241 70 218T140 207Q164 208 194 228T280 240L357 220Q395 205 431 214T523 194V354H0Z" fill="#a6bda0"/>
      <path d="M0 244Q66 233 123 248T239 259Q302 254 401 232T520 234V338H0Z" fill="#7fa790"/>
      <path d="M0 245Q58 234 162 267T347 276L520 252V408H0Z" fill="#538a71"/>
      <path d="M0 284Q171 316 313 279T520 268V500H0Z" fill="#dfd585"/>
      <g fill="#316b59">
        <use href="#palm" transform="translate(106 286) scale(1.15)"/>
        <use href="#palm" transform="translate(136 290) scale(.77)"/>
        <use href="#palm" transform="translate(397 269) scale(.6)"/>
        <path d="M0 274q25-9 54 3t58 0q25 7 48 9t87 2Q150 310 0 290Z"/>
      </g>
      <path d="M0 292Q211 281 520 394V620H0Z" fill="url(#hills)"/>
      <path d="M520 277Q365 286 304 339T0 453V620H520Z" fill="url(#crop)"/>
      <path d="M520 315Q425 298 308 348T0 487V620H520Z" fill="#3f8253"/>
      <g fill="#b9ce6c">
        <path d="M0 310Q113 299 249 329Q132 315 0 326Z"/>
        <path d="M0 345Q117 320 265 335Q117 332 0 368Z"/>
        <path d="M0 398Q134 342 276 340Q119 357 0 426Z"/>
        <path d="M0 453Q156 366 300 345Q158 379 0 486Z"/>
        <path d="M24 538Q151 413 314 349Q149 440 83 548Z"/>
        <path d="M104 620Q174 452 327 352Q206 468 176 620Z"/>
        <path d="M223 620Q230 467 343 353Q263 474 292 620Z"/>
        <path d="M381 620Q279 477 358 353Q315 481 453 620Z"/>
        <path d="M520 559Q368 482 372 356Q394 469 520 493Z"/>
        <path d="M520 445Q422 423 389 353Q445 409 520 412Z"/>
        <path d="M520 382Q460 382 402 350Q446 364 520 366Z"/>
      </g>
      <path d="M0 488Q142 533 275 511T520 425V620H0Z" fill="#1d654b" opacity=".62"/>
      <path d="M0 537Q142 480 293 547T520 536V620H0Z" fill="#124e40"/>
      <g fill="#175b43">
        <use href="#cane" transform="translate(9 538) scale(.8)"/><use href="#cane" transform="translate(61 560) scale(.92)"/>
        <use href="#cane" transform="translate(96 565) scale(.7)"/><use href="#cane" transform="translate(148 619) scale(.84)"/>
        <use href="#cane" transform="translate(474 541) scale(1.05)"/><use href="#cane" transform="translate(420 586) scale(.95)"/>
        <use href="#cane" transform="translate(373 604) scale(.81)"/><use href="#cane" transform="translate(318 625) scale(.7)"/>
      </g>
      <g fill="#0a4339">
        <use href="#cane" transform="translate(5 660) scale(1.14)"/><use href="#cane" transform="translate(75 660) scale(.74)"/>
        <use href="#cane" transform="translate(206 678) scale(.73)"/><use href="#cane" transform="translate(290 655) scale(.56)"/>
        <use href="#cane" transform="translate(367 690) scale(1.12)"/><use href="#cane" transform="translate(449 694) scale(1.23)"/>
        <use href="#cane" transform="translate(516 643) scale(1.37)"/>
        <path d="M0 529Q78 570 184 553T330 583Q444 543 520 531V620H0Z"/>
      </g>
    </svg>
  </div>
</main>
<script nonce="${nonce}">
const form = document.getElementById("login");
const error = document.getElementById("error");
const button = form.querySelector('button[type="submit"]');
const status = button.querySelector("span");
const password = document.getElementById("password");
const reveal = document.getElementById("reveal");
const byId = id => document.getElementById(id);
const savedIdKey="ddc.crm.rememberedEmployee";
const desktop=window.matchMedia("(min-width:1024px)");
const tr=(th,en)=>document.documentElement.lang==="en"?en:th;
if(desktop.matches)try {
  const id=localStorage.getItem(savedIdKey);
  if(id){byId("username").value=id;byId("remember").checked=true;}
} catch { /* The form remains usable without browser storage. */ }
byId("remember").onchange=()=>{if(!byId("remember").checked)try{localStorage.removeItem(savedIdKey)}catch{}};
byId("forgot").onclick=()=>{
 byId("help").showModal();
 byId("forgot").setAttribute("aria-expanded","true");
};
byId("help-close").onclick=()=>byId("help").close();
byId("help").onclose=()=>byId("forgot").setAttribute("aria-expanded","false");
for(const lang of ["th","en"]) byId(lang).onclick=()=>{
 document.documentElement.lang=lang;
 for(const key of ["th","en"])byId(key).setAttribute("aria-pressed",String(key===lang));
 byId("welcome").textContent=tr("ยินดีต้อนรับ","Welcome");
 byId("user-label").textContent=tr("รหัสพนักงาน (Employee ID)","Employee ID");
 byId("pass-label").textContent=tr("รหัสผ่าน (Password)","Password");
 byId("remember-label").textContent=tr("จำรหัสพนักงาน","Remember employee ID");
 byId("forgot").textContent=tr("ลืมรหัสผ่าน?","Forgot password?");
 byId("help-title").textContent=byId("forgot").textContent;
 byId("help-close").textContent=tr("ปิด","Close");
 byId("help-copy").textContent=tr("ติดต่อผู้ดูแลระบบ CRM เพื่อขอตั้งรหัสผ่านใหม่","Contact your CRM administrator to reset your password.");
 byId("footer").textContent=tr("หากลืมรหัสผ่านหรือต้องการขอบัญชี กรุณาติดต่อผู้ดูแลระบบ","For access and account assistance, contact your CRM administrator.");
 status.textContent=tr("เข้าสู่ระบบ","Sign in");
 setPasswordVisible(password.type==="text");
};
function setPasswordVisible(visible) {
  password.type = visible ? "text" : "password";
  reveal.setAttribute("aria-pressed", String(visible));
  reveal.setAttribute("aria-label", visible ? tr("ซ่อนรหัสผ่าน","Hide password") : tr("แสดงรหัสผ่าน","Show password"));
}
reveal.addEventListener("click", () => setPasswordVisible(password.type === "password"));
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = tr("กำลังเข้าสู่ระบบ…","Signing in…");
  setPasswordVisible(false);
  error.hidden = true;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    if (!response.ok) {
      error.textContent = response.status === 401
        ? tr("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง","Incorrect username or password")
        : response.status === 429
          ? tr("ลองเข้าสู่ระบบใหม่ในอีกสักครู่","Please try again later")
          : tr("เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่","Could not sign in. Try again.");
      error.hidden = false;
      if (response.status === 401) {
        password.focus();
        password.select();
      }
      return;
    }
    if(desktop.matches && byId("remember").checked)try{localStorage.setItem(savedIdKey,byId("username").value)}catch{}
    const orderLink = location.hash === "#/fulfillment" || location.hash.startsWith("#/fulfillment?");
    const dashboardPeriod = /^#[/][?]from=[0-9]{4}-[0-9]{2}-[0-9]{2}&to=[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(location.hash);
    const destination = orderLink || dashboardPeriod || (location.hash === "#/work" || location.hash.startsWith("#/work?")) ? "/" + location.hash : "/#/work";
    history.replaceState(null, "", destination);
    location.reload();
  } catch {
    error.textContent = tr("เชื่อมต่อไม่ได้ กรุณาตรวจสอบเครือข่ายแล้วลองใหม่","Check your network and try again.");
    error.hidden = false;
  } finally {
    status.textContent = tr("เข้าสู่ระบบ","Sign in");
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
      "Content-Security-Policy": `default-src 'none'; img-src data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
    },
  });
}
