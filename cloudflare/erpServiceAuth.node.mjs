import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { get as httpGet } from "node:http";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import {
  ErpServiceAuthError,
  erpServiceConfigured,
  getErpServiceToken,
  invalidateErpServiceToken,
} from "./erpServiceAuth.ts";

const tenant = "b9313e4a-150a-4e58-80cc-70b179e603f5";
const url = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;
const scope = "https://ddcthailand.operations.dynamics.com/.default";
const opaque = () => randomBytes(32).toString("base64url");
const env = () => ({
  ERP_TENANT_ID: tenant,
  ERP_CLIENT_ID: randomUUID(),
  ERP_CLIENT_SECRET: opaque() + " +&%=",
});
const grant = (token, expires = 3600) =>
  Response.json({
    token_type: "Bearer",
    access_token: token,
    expires_in: expires,
  });
const silence = (t) => ({
  success: t.mock.method(console, "log", () => {}),
  failure: t.mock.method(console, "warn", () => {}),
});

test("uses only the canonical DDC app grant and coalesces acquisition per credential set", async (t) => {
  const audit = silence(t);
  const cfg = env();
  const value = opaque();
  const call = t.mock.method(globalThis, "fetch", async (endpoint, init) => {
    assert.equal(endpoint, url);
    assert.equal(init.redirect, "manual");
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(init.method, "POST");
    assert.deepEqual(Object.fromEntries(new URLSearchParams(init.body)), {
      client_id: cfg.ERP_CLIENT_ID,
      client_secret: cfg.ERP_CLIENT_SECRET,
      grant_type: "client_credentials",
      scope,
    });
    return grant(value);
  });
  assert.equal(erpServiceConfigured(cfg), true);
  assert.deepEqual(
    await Promise.all([
      getErpServiceToken(cfg),
      getErpServiceToken({ ...cfg }),
    ]),
    [value, value],
  );
  assert.equal(await getErpServiceToken(cfg), value);
  assert.equal(call.mock.callCount(), 1);
  assert.deepEqual(
    audit.success.mock.calls.map((c) => JSON.parse(c.arguments[0])),
    [{ event: "erp_service_token", status: 200 }],
  );
});

test("rejects wrong tenant, missing secret and malformed application ID without any network request", async (t) => {
  const call = t.mock.method(globalThis, "fetch", () => {
    throw Error();
  });
  for (const invalid of [
    { ERP_TENANT_ID: randomUUID() },
    { ERP_CLIENT_SECRET: " " },
    { ERP_CLIENT_ID: "other" },
  ]) {
    const cfg = { ...env(), ...invalid };
    assert.equal(erpServiceConfigured(cfg), false);
    await assert.rejects(getErpServiceToken(cfg), {
      code: "erp_service_not_configured",
      status: 503,
    });
  }
  assert.equal(call.mock.callCount(), 0);
});

test("token rejection only evicts the matching token and matching credentials", async (t) => {
  silence(t);
  const cfg = env();
  const call = t.mock.method(globalThis, "fetch", () => grant(opaque()));
  const first = await getErpServiceToken(cfg);
  invalidateErpServiceToken({ ...cfg, ERP_CLIENT_SECRET: opaque() }, first);
  assert.equal(await getErpServiceToken(cfg), first);
  invalidateErpServiceToken(cfg, first);
  const replacement = await getErpServiceToken(cfg);
  assert.notEqual(replacement, first);
  invalidateErpServiceToken(cfg, first);
  assert.equal(await getErpServiceToken(cfg), replacement);
  assert.equal(call.mock.callCount(), 2);
});

test("rotated credentials cannot reuse old cached or in-flight grants", async (t) => {
  silence(t);
  const cfg = env(),
    rotated = { ...cfg, ERP_CLIENT_SECRET: opaque() };
  const older = opaque(),
    newer = opaque();
  const waiting = Promise.withResolvers();
  t.mock.method(globalThis, "fetch", async (_, init) => {
    if (
      new URLSearchParams(init.body).get("client_secret") ===
      cfg.ERP_CLIENT_SECRET
    ) {
      await waiting.promise;
      return grant(older);
    }
    return grant(newer);
  });
  const previous = getErpServiceToken(cfg);
  assert.equal(await getErpServiceToken(rotated), newer);
  waiting.resolve();
  assert.equal(await previous, older);
  assert.equal(await getErpServiceToken(rotated), newer);
});

test("renews before actual expiry and caps storage of long-lived grants", async (t) => {
  silence(t);
  const cfg = env();
  let now = Date.now(),
    lifetime = 10;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", () => grant(opaque(), lifetime));
  const first = await getErpServiceToken(cfg);
  now += 1_000;
  assert.equal(await getErpServiceToken(cfg), first);
  now += 5_000;
  lifetime = 3600;
  const next = await getErpServiceToken(cfg);
  assert.notEqual(next, first);
  now += 15 * 60_000;
  assert.notEqual(await getErpServiceToken(cfg), next);
});

test("rejects redirects, network failures and invalid envelopes using fixed public errors", async (t) => {
  const audit = silence(t);
  const cfg = env(),
    marker = opaque();
  const failures = [
    [
      () => {
        throw Error(marker);
      },
      "erp_service_auth_unavailable",
      503,
    ],
    [
      () =>
        new Response(marker, {
          status: 307,
          headers: { location: "https://example.invalid" },
        }),
      "erp_service_auth_unavailable",
      503,
    ],
    [
      () => new Response(marker, { status: 401 }),
      "erp_service_auth_rejected",
      503,
    ],
    [
      () => new Response(marker, { status: 429 }),
      "erp_service_auth_unavailable",
      503,
    ],
    [() => new Response("{"), "erp_service_auth_invalid_response", 502],
    [() => grant("line\nbreak"), "erp_service_auth_invalid_response", 502],
    [() => grant(opaque(), 0), "erp_service_auth_invalid_response", 502],
  ];
  const call = t.mock.method(globalThis, "fetch", () => {});
  for (const [impl, code, status] of failures) {
    call.mock.mockImplementation(impl);
    await assert.rejects(getErpServiceToken(cfg), (error) => {
      assert.ok(error instanceof ErpServiceAuthError);
      assert.equal(error.code, code);
      assert.equal(error.status, status);
      assert.equal(error.message.includes(marker), false);
      return true;
    });
  }
  assert.equal(audit.success.mock.callCount(), 0);
  assert.deepEqual(
    audit.failure.mock.calls.map((c) => JSON.parse(c.arguments[0])),
    failures.map(([, code, status]) => ({
      event: "erp_service_token",
      status,
      code,
    })),
  );
  call.mock.mockImplementation(() => grant(marker));
  assert.equal(await getErpServiceToken(cfg), marker);
});

for (const scenario of ["overlap", "disconnect", "completed"])
  test(
    `workerd shares a pending acquisition with separate requests: ${scenario}`,
    { timeout: 15000 },
    async (t) => {
      const started = Promise.withResolvers(),
        release = Promise.withResolvers(),
        joined = Promise.withResolvers();
      const value = opaque();
      let authRequests = 0;
      const script = await build({
        stdin: {
          contents: `
      import { getErpServiceToken } from './erpServiceAuth.ts';
      let requests = 0;
      export default { async fetch(request, env, ctx) {
        const pending = getErpServiceToken(env, ctx);
        if (++requests === 2) await fetch('https://test.example/joined', { method: 'POST' });
        if (new URL(request.url).pathname === '/completed') return new Response(null, {status: 202});
        const token = await pending;
        return new Response(token === env.EXPECTED ? 'ok' : 'wrong');
      } };
    `,
          resolveDir: fileURLToPath(new URL("./", import.meta.url)),
        },
        format: "esm",
        platform: "browser",
        bundle: true,
        write: false,
        logLevel: "silent",
      });
      const runtime = new Miniflare(
        convertV4MiniflareOptions({
          name: "erp-auth-test",
          modules: true,
          script: script.outputFiles[0].text,
          rootPath: tmpdir(),
          host: "127.0.0.1",
          port: 0,
          unsafeDirectSockets: [{ host: "127.0.0.1", port: 0 }],
          cf: false,
          enableDevRegistry: false,
          compatibilityDate: "2026-11-30",
          bindings: { ...env(), EXPECTED: value },
          async outboundService(request) {
            if (request.url === "https://test.example/joined") {
              joined.resolve();
              return new Response(null, { status: 204 });
            }
            assert.equal(request.url, url);
            authRequests++;
            started.resolve();
            await release.promise;
            return grant(value);
          },
        }),
      );
      t.after(() => {
        release.resolve();
        return runtime.dispose();
      });
      const origin = await runtime.unsafeGetDirectURL("erp-auth-test");
      const address = new URL("/" + scenario, origin);
      const client =
        scenario === "disconnect"
          ? httpGet(address, { agent: false })
          : undefined;
      client?.on("error", () => {});
      const first = client ? undefined : fetch(address);
      await started.promise;
      if (scenario === "completed") assert.equal((await first).status, 202);
      const second = fetch(new URL("/two", origin));
      await joined.promise;
      if (client) {
        const closed = Promise.withResolvers();
        const socket = client.socket;
        socket.once("close", closed.resolve);
        client.destroy();
        await closed.promise;
        assert.equal(socket.destroyed, true);
      }
      release.resolve();
      const results = await Promise.all(
        scenario === "overlap" ? [first, second] : [second],
      );
      for (const response of results) {
        assert.equal(response.status, 200);
        assert.equal(await response.text(), "ok");
      }
      assert.equal(authRequests, 1);
    },
  );
