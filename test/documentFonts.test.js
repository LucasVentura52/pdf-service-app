import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDocumentFontFamilies } from "../src/utils/documentFonts.js";

test("mapeia familias legadas para arquivos de fonte redistribuiveis", () => {
  const html = [
    '<p style="font-family: Calibri, \'Segoe UI\', sans-serif">Contrato</p>',
    '<span style="font-family: Consolas, monospace">Código</span>',
    '<div style="font-family: Times New Roman, serif">Texto</div>',
    "<style>body { font-family: 'Comic Sans MS', cursive; }</style>",
  ].join("");

  assert.equal(
    normalizeDocumentFontFamilies(html),
    [
      '<p style="font-family: Carlito, Inter, sans-serif">Contrato</p>',
      '<span style="font-family: \'Roboto Mono\', monospace">Código</span>',
      '<div style="font-family: \'EB Garamond\', serif">Texto</div>',
      "<style>body { font-family: 'Open Sans', cursive; }</style>",
    ].join("")
  );
});

test("preserva familias redistribuiveis e conteudo sem declaracao de fonte", () => {
  const html = '<p style="font-family: Roboto, sans-serif">Olá</p><p>Sem estilo</p>';

  assert.equal(normalizeDocumentFontFamilies(html), html);
});
