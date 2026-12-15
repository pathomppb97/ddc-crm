import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { handleWorkspaceMedia } from "./workspaceMedia.ts";
import { fixture } from "./workerdFixture.mjs";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const seller = { id: 1, username: "seller", role_key: "sales_rep" };
const admin = { id: 5, username: "admin", role_key: "super_admin" };
const viewer = { id: 6, username: "viewer", role_key: "read_only" };
const mediaSql = await readFile(
  new URL("./workspaceMedia.sql", import.meta.url),
  "utf8",
);

test("private media migration, role gates, validated uploads and chunked D1 recovery", async (t) => {
  const { db } = await fixture(t);
  const schema = await readFile(
    new URL("./schema.sql", import.meta.url),
    "utf8",
  );
  assert.ok(
    schema
      .replaceAll("\r\n", "\n")
      .includes(mediaSql.replaceAll("\r\n", "\n").trim()),
  );
  const migrate = async () => {
    for (const statement of mediaSql.split(";").filter((s) => s.trim()))
      await db.prepare(statement).run();
  };
  await migrate();
  const run = (account, path, method = "GET", body) => {
    const url = new URL(path, "https://crm.example.test");
    return handleWorkspaceMedia(
      new Request(url, { method, body }),
      db,
      url,
      account,
    );
  };
  const upload = (account, folder, bytes = png, type = "image/png") => {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type }), "sample");
    form.append("folder", folder);
    return run(account, "/api/media/upload", "POST", form);
  };
  assert.equal((await upload(null, "field-visits")).status, 401);
  assert.equal(
    (await upload({ ...seller, disabled: 1 }, "field-visits")).status,
    401,
  );
  assert.equal((await upload(viewer, "field-visits")).status, 403);
  assert.equal((await upload(seller, "parts")).status, 403);
  assert.equal((await upload(seller, "avatars")).status, 403);
  assert.equal((await upload(seller, "attachments")).status, 403);
  assert.equal((await upload(seller, "unknown")).status, 400);
  assert.equal(
    (await upload(seller, "field-visits", Buffer.from("not an image"))).status,
    400,
  );
  assert.equal(
    (await upload(seller, "field-visits", png, "image/jpeg")).status,
    400,
  );
  assert.equal(
    (await upload(seller, "field-visits", Buffer.alloc(0))).status,
    400,
  );
  assert.equal((await upload(admin, "avatars")).status, 201);
  const part = await upload(
    { id: 4, username: "reviewer", role_key: "engineering" },
    "parts",
  );
  assert.equal(part.status, 201);
  assert.match(
    (await part.json()).url,
    /^\/api\/media\/media\/d1-parts\/[a-f0-9-]+\.png$/,
  );

  const visit = await upload(seller, "field-visits");
  assert.equal(visit.status, 201);
  const { key, url, size, storage } = await visit.json();
  assert.equal(storage, "d1");
  assert.equal(size, png.length);
  assert.equal(url, "/api/media/" + key);
  await migrate();
  assert.equal((await run(null, url)).status, 401);
  assert.equal(
    (await run({ ...viewer, role_key: "finance" }, url)).status,
    403,
  );
  assert.equal(
    (await run({ ...viewer, role_key: "unrecognized" }, url)).status,
    403,
  );
  assert.equal((await run(admin, url, "DELETE")).status, 405);
  const file = await run(viewer, url);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get("cache-control"), "private, no-store");
  assert.equal(file.headers.get("content-type"), "image/png");
  assert.equal(file.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), png);

  const max = 5 * 1024 * 1024;
  const bytes = Buffer.alloc(max, 32);
  bytes.write("%PDF-1.4\n");
  bytes.write("%%EOF", max - 5);
  assert.equal(
    (
      await upload(
        admin,
        "attachments",
        Buffer.alloc(max + 1),
        "application/pdf",
      )
    ).status,
    413,
  );
  const doc = await upload(admin, "attachments", bytes, "application/pdf");
  assert.equal(doc.status, 201);
  const attachment = await doc.json();
  assert.equal((await run(seller, attachment.url)).status, 403);
  const downloaded = await run(admin, attachment.url);
  assert.equal(downloaded.status, 200);
  assert.match(downloaded.headers.get("content-disposition"), /^attachment/);
  assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), bytes);
  assert.equal(
    await db
      .prepare(
        "SELECT count(*) AS n FROM crm_workspace_media_chunks WHERE media_key=?",
      )
      .bind(attachment.key)
      .first("n"),
    20,
  );
  assert.equal(
    await db
      .prepare(
        "SELECT count(*) AS n FROM crm_audit_logs WHERE action='media_upload'",
      )
      .first("n"),
    4,
  );
  assert.equal(
    await db
      .prepare(
        "SELECT count(*) AS n FROM crm_collections WHERE name IN ('activity_photos','products')",
      )
      .first("n"),
    0,
  );
});
