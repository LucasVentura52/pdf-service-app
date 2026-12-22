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

test("converte todas as familias antigas do menu sem mudar os rótulos do editor", () => {
  const substitutions = new Map([
    ["Helvetica", "Inter"],
    ["Arial", "Inter"],
    ["System UI", "Inter"],
    ["Tahoma", "Inter"],
    ["Trebuchet MS", "Inter"],
    ["Verdana", "Inter"],
    ["Calibri", "Carlito"],
    ["Candara", "Carlito"],
    ["Georgia", "EB Garamond"],
    ["Garamond", "EB Garamond"],
    ["Palatino Linotype", "EB Garamond"],
    ["Palatino", "EB Garamond"],
    ["Times New Roman", "EB Garamond"],
    ["Baskerville", "EB Garamond"],
    ["Book Antiqua", "EB Garamond"],
    ["Comic Sans MS", "Open Sans"],
    ["Impact", "Open Sans"],
    ["Courier New", "Roboto Mono"],
    ["Lucida Console", "Roboto Mono"],
    ["Lucida Sans Unicode", "Open Sans"],
    ["Lucida Grande", "Open Sans"],
    ["Consolas", "Roboto Mono"],
    ["Monaco", "Roboto Mono"],
    ["Segoe UI", "Inter"],
  ]);

  for (const [legacyFamily, pdfFamily] of substitutions) {
    const html = `<p style="font-family:${legacyFamily}, sans-serif">x</p>`;
    const normalized = normalizeDocumentFontFamilies(html);
    const expectedFamily = /\s/.test(pdfFamily) ? `'${pdfFamily}'` : pdfFamily;

    assert.equal(
      normalized,
      `<p style="font-family:${expectedFamily}, sans-serif">x</p>`,
      legacyFamily
    );
  }
});
