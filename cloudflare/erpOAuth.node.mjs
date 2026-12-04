import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  disconnectErpOAuth,
  erpOAuthStatus,
  finishErpOAuth,
  getErpAccessToken,
  invalidateErpAccessToken,
  startErpOAuth,
} from "./erpOAuth.ts";

const origin = "https://crm.example.test";
const tenant = "b9313e4a-150a-4e58-80cc-70b179e603f5";
const scope = "https://ddcthailand.operations.dynamics.com/mcp/mcp.tools";
const opaque = () => randomBytes(32).toString("hex");

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    "PRAGMA foreign_keys = ON; CREATE TABLE crm_sessions(token TEXT PRIMARY KEY)",
  );
  db.exec(
    readFileSync(
      new URL("./migrations/0003_erp_mcp_read.sql", import.meta.url),
      "utf8",
    ),
  );
  const session = opaque();
  const otherSession = opaque();
  const createSession = db.prepare(
    "INSERT INTO crm_sessions(token) VALUES (?)",
  );
  createSession.run(session);
  createSession.run(otherSession);
  const env = {
    ERP_CLIENT_ID: randomUUID(),
    ERP_CLIENT_SECRET: opaque(),
    ERP_TENANT_ID: tenant,
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          bind(...values) {
            return {
              first: () => statement.get(...values),
              run: () => ({
                meta: { changes: statement.run(...values).changes },
              }),
            };
          },
        };
      },
    },
  };
  return { env, db, session, otherSession };
}

function request(method = "GET", body, cookie, site = origin) {
  const headers = new Headers({
    origin: site,
    "Content-Type": "application/json",
  });
  if (cookie) headers.set("Cookie", cookie);
  return new Request(origin + "/api/erp/test", {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
}

async function begin(env, session) {
  const result = await startErpOAuth(request("POST"), env, session);
  assert.equal(result.status, 200);
  const { authorizationUrl, state } = await result.json();
  const url = new URL(authorizationUrl);
  const cookie = result.headers.get("Set-Cookie");
  assert.match(cookie, /^__Host-ddc_erp_oauth=/);
  for (const flag of ["Secure", "HttpOnly", "SameSite=Strict", "Path=/"])
    assert.ok(cookie.includes(flag));
  assert.equal(url.origin, "https://login.microsoftonline.com");
  assert.equal(url.pathname, `/${tenant}/oauth2/v2.0/authorize`);
  assert.equal(url.searchParams.get("scope"), scope);
  assert.equal(url.searchParams.get("state"), state);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("response_mode"), "fragment");
  assert.equal(url.searchParams.get("redirect_uri"), origin + "/");
  const code = opaque();
  const finish = () => request("POST", { state, code }, cookie.split(";")[0]);
  return { url, code, finish };
}

function mockExchange(t, env, flow, token = opaque()) {
  const mock = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(
      url,
      `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    );
    assert.equal(
      new Headers(init.headers).get("content-type"),
      "application/x-www-form-urlencoded",
    );
    assert.equal(init.redirect, "manual");
    const form = new URLSearchParams(init.body);
    assert.equal(form.get("code"), flow.code);
    assert.equal(form.get("client_secret"), env.ERP_CLIENT_SECRET);
    assert.equal(form.get("scope"), scope);
    const challenge = createHash("sha256")
      .update(form.get("code_verifier"))
      .digest("base64url");
    assert.equal(challenge, flow.url.searchParams.get("code_challenge"));
    return Response.json({
      access_token: token,
      token_type: "Bearer",
      expires_in: 3600,
      scope,
    });
  });
  return { token, mock };
}

test("PKCE exchange is single-use and its encrypted grant belongs to one live session", async (t) => {
  const { env, db, session, otherSession } = fixture(t);
  const flow = await begin(env, session);
  const { token, mock } = mockExchange(t, env, flow);
  assert.equal(
    (await finishErpOAuth(flow.finish(), env, otherSession)).status,
    409,
  );
  assert.equal(mock.mock.callCount(), 0);
  const responses = await Promise.all([
    finishErpOAuth(flow.finish(), env, session),
    finishErpOAuth(flow.finish(), env, session),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  assert.equal(mock.mock.callCount(), 1);
  const status = await (await erpOAuthStatus(request(), env, session)).json();
  assert.ok(
    status.configured &&
      status.connected &&
      Date.parse(status.expiresAt) > Date.now(),
  );
  const grant = db.prepare("SELECT * FROM crm_erp_grants").get();
  assert.ok(!JSON.stringify(grant).includes(token));
  assert.equal(await getErpAccessToken(request(), env, session), token);
  assert.equal(await getErpAccessToken(request(), env, otherSession), null);
  assert.equal(
    await getErpAccessToken(
      request(),
      { ...env, ERP_CLIENT_SECRET: opaque() },
      session,
    ),
    null,
  );
  await invalidateErpAccessToken(request(), env, session, opaque());
  assert.equal(await getErpAccessToken(request(), env, session), token);
  await invalidateErpAccessToken(request(), env, session, token);
  assert.equal(
    (await (await erpOAuthStatus(request(), env, session)).json()).connected,
    false,
  );
});

test("superseded, disconnected and expired flows cannot issue or restore a grant", async (t) => {
  const { env, db, session } = fixture(t);
  const first = await begin(env, session);
  const second = await begin(env, session);
  const { mock } = mockExchange(t, env, second);
  assert.equal(
    (await finishErpOAuth(first.finish(), env, session)).status,
    409,
  );
  const disconnected = await disconnectErpOAuth(request("POST"), env, session);
  assert.equal(disconnected.status, 200);
  assert.equal(
    (await finishErpOAuth(second.finish(), env, session)).status,
    409,
  );
  const third = await begin(env, session);
  t.mock.method(Date, "now", () => new Date("2100-01-01").getTime());
  assert.equal(
    (await finishErpOAuth(third.finish(), env, session)).status,
    409,
  );
  assert.equal(mock.mock.callCount(), 0);
  db.prepare("DELETE FROM crm_sessions WHERE token = ?").run(session);
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM crm_erp_grants").get().n,
    0,
  );
});

test("Entra may return the canonical Dynamics ERP permission URI", async (t) => {
  const { env, session } = fixture(t);
  const flow = await begin(env, session);
  const token = opaque();
  t.mock.method(globalThis, "fetch", () =>
    Response.json({
      access_token: token,
      token_type: "Bearer",
      expires_in: 3600,
      scope: "https://erp.dynamics.com/mcp/mcp.tools",
    }),
  );
  assert.equal((await finishErpOAuth(flow.finish(), env, session)).status, 200);
  assert.equal(await getErpAccessToken(request(), env, session), token);
});

test("the Worker refuses a redirect from the token endpoint without forwarding the authorization code", async (t) => {
  const { env, session } = fixture(t);
  const flow = await begin(env, session);
  const calls = [];
  t.mock.method(globalThis, "fetch", (url, init) => {
    calls.push(url);
    assert.equal(init.redirect, "manual");
    return Response.redirect("https://example.test/unexpected", 307);
  });
  const result = await finishErpOAuth(flow.finish(), env, session);
  assert.equal(result.status, 502);
  assert.equal(calls.length, 1);
  assert.equal(await getErpAccessToken(request(), env, session), null);
});

test("a failed Microsoft exchange clears its claim and returns only the numeric support code", async (t) => {
  const { env, db, session } = fixture(t);
  const flow = await begin(env, session);
  t.mock.method(globalThis, "fetch", () =>
    Response.json(
      {
        error_codes: [7000215],
        error_description: "private upstream diagnostic",
      },
      { status: 400 },
    ),
  );
  const response = await finishErpOAuth(flow.finish(), env, session);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Microsoft token exchange failed (AADSTS7000215).",
  });
  assert.equal(
    db.prepare("SELECT pending_state FROM crm_erp_grants").get().pending_state,
    null,
  );
  assert.equal(await getErpAccessToken(request(), env, session), null);
});

test("a disconnect during exchange wins over an in-flight completion", async (t) => {
  const { env, session } = fixture(t);
  const flow = await begin(env, session);
  const entered = Promise.withResolvers();
  const answer = Promise.withResolvers();
  t.mock.method(globalThis, "fetch", () => {
    entered.resolve();
    return answer.promise;
  });
  const finishing = finishErpOAuth(flow.finish(), env, session);
  await entered.promise;
  await disconnectErpOAuth(request("POST"), env, session);
  answer.resolve(
    Response.json({
      access_token: opaque(),
      expires_in: 3600,
      token_type: "Bearer",
      scope,
    }),
  );
  assert.equal((await finishing).status, 409);
  assert.equal(await getErpAccessToken(request(), env, session), null);
});

test("wrong tenant, cross-origin writes, oversized input and scope failures remain closed", async (t) => {
  const { env, session } = fixture(t);
  const wrongEnv = { ...env, ERP_TENANT_ID: randomUUID() };
  const status = await (
    await erpOAuthStatus(request(), wrongEnv, session)
  ).json();
  assert.deepEqual(status, {
    configured: false,
    connected: false,
    expiresAt: null,
  });
  assert.equal(
    (await startErpOAuth(request("POST"), wrongEnv, session)).status,
    503,
  );
  assert.equal((await startErpOAuth(request(), env, session)).status, 405);
  assert.equal(
    (
      await startErpOAuth(
        request("POST", null, null, "https://other.example"),
        env,
        session,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await finishErpOAuth(
        request("POST", { code: "x".repeat(40000) }),
        env,
        session,
      )
    ).status,
    400,
  );
  const flow = await begin(env, session);
  t.mock.method(globalThis, "fetch", () =>
    Response.json({
      access_token: opaque(),
      expires_in: 3600,
      token_type: "Bearer",
      scope: "User.Read",
    }),
  );
  assert.equal((await finishErpOAuth(flow.finish(), env, session)).status, 400);
  assert.equal(await getErpAccessToken(request(), env, session), null);
});
