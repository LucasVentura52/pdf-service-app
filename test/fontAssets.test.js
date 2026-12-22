import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "../src/app.js";

test("fontes publicas sao servidas com CORS para o frontend", async (context) => {
  const { app } = buildApp();
  const server = app.listen(0, "127.0.0.1");
  context.after(() => new Promise((resolve) => server.close(resolve)));

  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const response = await fetch(
    `http://127.0.0.1:${address.port}/fonts/documentos/roboto/roboto-regular.woff2`,
    { headers: { Origin: "http://localhost:5173" } }
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.equal(response.headers.get("content-type"), "font/woff2");
  assert.ok((await response.arrayBuffer()).byteLength > 0);

  const opaqueOriginResponse = await fetch(
    `http://127.0.0.1:${address.port}/fonts/documentos/roboto/roboto-regular.woff2`,
    { headers: { Origin: "null" } }
  );
  assert.equal(opaqueOriginResponse.status, 200);
  assert.equal(opaqueOriginResponse.headers.get("access-control-allow-origin"), "*");
});
