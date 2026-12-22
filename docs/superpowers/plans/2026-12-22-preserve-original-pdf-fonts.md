# Preserve Original PDF Fonts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve original document font families in generated PDFs and use bundled licensed fonts only as fallbacks.

**Architecture:** Keep the existing PDF-only HTML normalization boundary. Change normalization to retain legacy family names and append their licensed replacement before any generic family, so Chromium selects an installed original first and a bundled face only if needed.

**Tech Stack:** Node.js ESM, `node:test`, Chromium/Playwright PDF service.

**Spec:** Approved design in this conversation on 2026-12-22: preserve original families; licensed equivalents are fallback-only; do not modify saved template HTML.

## Global Constraints

- Keep every original TinyMCE font option and its stored HTML unchanged.
- Apply changes only to the HTML copy rendered by the PDF service.
- Preserve current WOFF2 assets, licenses, and public font-serving behavior.
- Do not introduce dependencies or commit without explicit authorization.

## Review Focus

- Original family available: its name remains first and is not rewritten; regression test asserts retained family order.
- Original family unavailable: the mapped licensed family is appended before `serif`, `sans-serif`, `cursive`, or `monospace`; regression test asserts fallback order.
- Multiple legacy aliases map to one bundled face: append that face only once; regression test covers alias stacks such as Palatino.
- Already-bundled family or generic-only stack: leave it unchanged; existing tests remain in place.
- Persisted source HTML: normalization remains limited to the render copy; service test verifies the caller's HTML is not mutated.

---

### Task 1: Preserve original families and append licensed fallbacks

**Files:**
- Modify: `test/documentFonts.test.js`
- Modify: `src/utils/documentFonts.js`
- Modify: `test/renderService.test.js`
- Modify: `../chat-vue-vite/docs/documentacao-tecnica-modulos.md:1013-1014`

**Interfaces:**
- Keep the public function `normalizeDocumentFontFamilies(html)` unchanged.
- The output must preserve each explicit original family in its original order and append the corresponding bundled family once, immediately before the first generic family (or at the end if there is no generic family).

- [x] **Step 1: Add regression tests**

  Update `test/documentFonts.test.js` to assert:
  - `Arial, Helvetica, sans-serif` becomes `Arial, Helvetica, Inter, sans-serif`.
  - `Georgia, serif` becomes `Georgia, 'EB Garamond', serif`.
  - `Palatino Linotype, Book Antiqua, Palatino, serif` retains all three originals and adds `'EB Garamond'` only once before `serif`.
  - `Roboto, Arial, sans-serif` retains both originals and adds `Inter` once.
  - `Roboto, monospace` and a generic-only stack remain unchanged.

- [x] **Step 2: Run the focused test and verify it fails**

  Run: `node --test test/documentFonts.test.js`
  
  Expected: the new assertions fail because legacy names are currently replaced.

- [x] **Step 3: Implement fallback-only normalization**

  Update `normalizeDocumentFontFamilies` in `src/utils/documentFonts.js` to preserve original family tokens and insert one matching licensed family before the first generic family. Do not change the HTML outside the `font-family` declaration, and do not mutate the input string.

- [x] **Step 4: Verify focused service tests**

  Run: `node --test test/documentFonts.test.js test/renderService.test.js`
  
  Expected: all tests pass, including existing checks that normalization occurs only in HTML sent to Chromium.

- [x] **Step 5: Update module documentation**

  Replace the description at `docs/documentacao-tecnica-modulos.md:1013-1014` so it states that original families remain first and licensed families are appended as PDF-only fallbacks.

- [x] **Step 6: Verify the full service suite and diff**

  Run: `npm test && git diff --check`
  
  Expected: all service tests pass and `git diff --check` produces no output.
