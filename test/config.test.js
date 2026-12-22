import assert from "node:assert/strict";
import test from "node:test";
import { buildNormalizedAllowedAssetOrigins, config } from "../src/config.js";

test("inclui a origem de PDF_PUBLIC_BASE_URL na allowlist de assets", () => {
  const origins = buildNormalizedAllowedAssetOrigins(
    ["https://api.maisgerencia.com.br"],
    "https://sys.maisgerencia.com.br/app"
  );

  assert.deepEqual(Array.from(origins).sort(), [
    "https://api.maisgerencia.com.br",
    "https://sys.maisgerencia.com.br",
  ]);
});

test("inclui a origem da base publica de fontes na allowlist de assets", () => {
  const origins = buildNormalizedAllowedAssetOrigins(
    ["https://api.maisgerencia.com.br"],
    "https://sys.maisgerencia.com.br",
    "http://localhost:3100"
  );

  assert.equal(origins.has("http://localhost:3100"), true);
});

test("inclui as 24 faces e fornece as fontes no css de preview", () => {
  const fontFaceCount = (config.sharedCss.match(/@font-face\s*\{/g) || []).length;

  assert.equal(fontFaceCount, 24);
  assert.match(config.sharedCss, /__PDF_FONT_ASSET_BASE_URL__\/fonts\/documentos/);
  assert.match(config.sharedPreviewCss, /font-family: "Inter"/);
  assert.match(config.sharedPreviewCss, /__PDF_FONT_ASSET_BASE_URL__\/fonts\/documentos/);
});
