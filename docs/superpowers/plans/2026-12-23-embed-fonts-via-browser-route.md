# Local Browser Font Fulfillment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load the bundled WOFF2 fonts during PDF rendering without any public font URL or gateway change.

**Architecture:** Use a fixed, private `http://pdf-fonts.invalid/documentos/...` URL in the injected `@font-face` CSS (Chromium rejects custom schemes before route interception). Intercept those requests in the existing Chromium `context.route("**/*")` handler and fulfill them from `public/fonts/documentos/` before network policy runs, so no HTTP request leaves the PDF service.

**Tech Stack:** Node.js ESM, Express, Playwright, `node:test`.

**Spec:** Approved design on 2026-12-23: intercept WOFF2 requests inside Chromium; no gateway/public font route; keep original font families with licensed fallbacks; preserve WOFF2 assets and licenses.

## Global Constraints

- Do not modify the API gateway or require a public font URL.
- Keep every original TinyMCE font option and stored HTML unchanged.
- Keep original font families first and bundled licensed families as fallbacks.
- Preserve all 24 WOFF2 files and their OFL notices.
- Do not commit without explicit authorization.

## Review Focus

- Request to `pdf-font://documentos/...` is fulfilled locally, never by the network; browser-level test asserts the response body matches the local WOFF2.
- Path traversal or unknown local font path is rejected; test asserts `pdf-font://documentos/../secret` is not fulfilled.
- Font requests are not blocked by `pdfBlockPrivateNetwork` or asset allowlists; test asserts interception happens before network policy.
- Production config with an inaccessible or empty `PDF_FONT_ASSET_BASE_URL` still yields a PDF with bundled fonts; end-to-end proof uses `PDF_FONT_ASSET_BASE_URL` unset and a mocked 401 font URL for legacy compatibility.
- Public `/fonts` static route remains unchanged for local use; existing font asset test still passes.

---

### Task 1: Serve WOFF2 from Chromium routes via a private URL scheme

**Files:**
- Modify: `src/styles/render.css`
- Modify: `src/services/renderService.js`
- Modify: `src/services/browserService.js`
- Create: `src/utils/localFontAssets.js`
- Modify: `test/renderService.test.js`
- Modify: `test/fontAssets.test.js`
- Modify: `README.md`
- Modify: `.env.example`
- Modify: `../chat-vue-vite/docs/documentacao-tecnica-modulos.md`

**Interfaces:**
- Export `PDF_FONT_URL_PREFIX = "http://pdf-fonts.invalid/documentos"` and `resolveLocalFontPath(requestUrl)` from `src/utils/localFontAssets.js`. `resolveLocalFontPath` returns the absolute WOFF2 path for valid `http://pdf-fonts.invalid/documentos/<family>/<file>.woff2` URLs and `null` otherwise.
- `createBrowserService(config)` fulfills matching local font requests from `public/fonts/documentos/` via `route.fulfill({ path, contentType: "font/woff2" })`, before `isRequestUrlAllowed`.
- `createRenderService(browserService, config)` resolves `__PDF_FONT_ASSET_BASE_URL__` to `PDF_FONT_URL_PREFIX` regardless of `config.pdfFontAssetBaseUrl`.
- `PDF_FONT_ASSET_BASE_URL` is optional and no longer used by the PDF renderer.

- [x] **Step 1: Write failing tests**

  Add to `test/fontAssets.test.js`:
  - `resolveLocalFontPath("http://pdf-fonts.invalid/documentos/roboto/roboto-regular.woff2")` returns a path ending with `public/fonts/documentos/roboto/roboto-regular.woff2`.
  - `resolveLocalFontPath("http://pdf-fonts.invalid/documentos/../secrets.txt")` returns `null`.
  - `resolveLocalFontPath("https://api.example.test/fonts/documentos/roboto/roboto-regular.woff2")` returns `null`.

  Add to `test/renderService.test.js`:
  - With `pdfFontAssetBaseUrl: "https://api.maisgerencia.com.br/api/service/pdf"`, `calls.setContent[0].html` contains `http://pdf-fonts.invalid/documentos/inter/inter-regular.woff2` and does not contain `api.maisgerencia.com.br`.

- [x] **Step 2: Run focused tests and verify they fail**

  Run: `node --test test/fontAssets.test.js test/renderService.test.js`
  
  Expected: new assertions fail because the CSS still uses the public URL prefix.

- [x] **Step 3: Implement local font asset resolver and browser route fulfillment**

  Create `src/utils/localFontAssets.js` with `PDF_FONT_URL_PREFIX` and `resolveLocalFontPath`. Add a local-font branch at the top of `context.route("**/*")` in `src/services/browserService.js`, fulfilling valid paths with `contentType: "font/woff2"`.

- [x] **Step 4: Switch CSS resolution to the private scheme**

  In `src/services/renderService.js`, replace `__PDF_FONT_ASSET_BASE_URL__/fonts/documentos` with `PDF_FONT_URL_PREFIX`. `src/styles/render.css` was unchanged.

- [x] **Step 5: Verify focused tests and a real Chromium PDF**

  Run: `node --test test/fontAssets.test.js test/renderService.test.js`
  
  Expected: all focused tests pass.
  
  Then generate a PDF from the live service with `PDF_FONT_ASSET_BASE_URL` unset and `PDF_LOG_ASSET_ORIGINS=1`; confirm with `pdffonts` that bundled fallback faces are embedded and no font asset origin is logged.

- [x] **Step 6: Update documentation and verify full suite**

  Remove the obsolete `PDF_FONT_ASSET_BASE_URL` requirement from `README.md`, `.env.example`, and `docs/documentacao-tecnica-modulos.md`; document the local Chromium fulfillment. Run `npm test && git diff --check` in both repositories.
  
  Expected: all tests pass and diffs are clean.
