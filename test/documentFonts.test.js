import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDocumentFontFamilies } from "../src/utils/documentFonts.js";

test("preserva familias legadas e acrescenta fontes licenciadas como fallback", () => {
  const html = [
    '<p style="font-family: Calibri, \'Segoe UI\', sans-serif">Contrato</p>',
    '<span style="font-family: Consolas, monospace">Código</span>',
    '<div style="font-family: Times New Roman, Times, serif">Texto</div>',
    "<style>body { font-family: 'Comic Sans MS', cursive; }</style>",
  ].join("");

  assert.equal(
    normalizeDocumentFontFamilies(html),
    [
      '<p style="font-family: Calibri, \'Segoe UI\', Carlito, Inter, sans-serif">Contrato</p>',
      '<span style="font-family: Consolas, \'Roboto Mono\', monospace">Código</span>',
      "<div style=\"font-family: 'Times New Roman', Times, 'EB Garamond', serif\">Texto</div>",
      "<style>body { font-family: 'Comic Sans MS', 'Open Sans', cursive; }</style>",
    ].join("")
  );
});

test("preserva familias redistribuiveis e conteudo sem declaracao de fonte", () => {
  const html = [
    '<p style="font-family: Roboto, sans-serif">Olá</p>',
    '<p style="font-family: Roboto, monospace">Código</p>',
    '<p style="font-family: serif">Genérica</p>',
    "<p>Sem estilo</p>",
  ].join("");

  assert.equal(normalizeDocumentFontFamilies(html), html);
});

test("preserva todas as familias antigas do menu antes do fallback licenciado", () => {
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
    const normalizedLegacyFamily = /\s/.test(legacyFamily)
      ? `'${legacyFamily}'`
      : legacyFamily;
    const normalizedPdfFamily = /\s/.test(pdfFamily) ? `'${pdfFamily}'` : pdfFamily;

    assert.equal(
      normalizeDocumentFontFamilies(html),
      `<p style="font-family:${normalizedLegacyFamily}, ${normalizedPdfFamily}, sans-serif">x</p>`,
      legacyFamily
    );
  }
});

test("acrescenta cada fallback uma vez antes da primeira familia generica", () => {
  const html =
    '<p style="font-family: Palatino Linotype, Book Antiqua, Palatino, serif">x</p>';

  assert.equal(
    normalizeDocumentFontFamilies(html),
    '<p style="font-family: \'Palatino Linotype\', \'Book Antiqua\', Palatino, \'EB Garamond\', serif">x</p>'
  );
});

test("nao duplica fallback que ja esteja na familia", () => {
  const html = '<p style="font-family: Arial, Inter, sans-serif">x</p>';

  assert.equal(normalizeDocumentFontFamilies(html), html);
});
