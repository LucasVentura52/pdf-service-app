import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { buildApp } from "../src/app.js";
import { config } from "../src/config.js";
import { createBrowserService } from "../src/services/browserService.js";
import { PDF_FONT_URL_PREFIX, resolveLocalFontPath } from "../src/utils/localFontAssets.js";

test("resolve arquivos locais de fonte apenas para o prefixo privado", () => {
  const resolved = resolveLocalFontPath(
    `${PDF_FONT_URL_PREFIX}/roboto/roboto-regular.woff2`
  );

  assert.ok(resolved);
  assert.ok(resolved.endsWith("public/fonts/documentos/roboto/roboto-regular.woff2"));
  assert.equal(resolveLocalFontPath(`${PDF_FONT_URL_PREFIX}/../secrets.txt`), null);
  assert.equal(
    resolveLocalFontPath(
      "https://api.example.test/fonts/documentos/roboto/roboto-regular.woff2"
    ),
    null
  );
});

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

test("chromium carrega fontes locais sem requisicao de rede", { skip: !existsSync(chromium.executablePath()) }, async (context) => {
  const browserService = createBrowserService({
    ...config,
    pdfBlockPrivateNetwork: true,
    normalizedAllowedAssetOrigins: new Set(),
  });
  const session = await browserService.createPageWithRecovery();
  context.after(() => browserService.closeBrowser());

  const css = config.sharedCss.replaceAll(
    "__PDF_FONT_ASSET_BASE_URL__/fonts/documentos",
    PDF_FONT_URL_PREFIX
  );
  await session.page.setContent(
    `<style>${css}</style><p style="font-family:Roboto">áção</p>`
  );

  const loaded = await session.page.evaluate(async () => {
    await document.fonts.load('16px "Roboto"');
    return document.fonts.check('16px "Roboto"');
  });

  assert.equal(loaded, true);
  assert.equal(session.assetRequests.size, 0);
});
