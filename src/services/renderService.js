import { normalizeWaitUntil } from "../config.js";
import { normalizeBrowserError } from "./pdfServiceErrors.js";
import {
  hasLikelyVisualAssets,
  shouldNormalizePageBreaks,
  createWaitForAssetsScript,
  createNormalizePageBreaksScript,
} from "../utils/domScripts.js";
import { ensureFullHtmlDocument, injectBaseHref } from "../utils/html.js";
import { normalizeDocumentFontFamilies } from "../utils/documentFonts.js";
import { PDF_FONT_URL_PREFIX } from "../utils/localFontAssets.js";

function injectSharedCss(html, css) {
  if (!css) return html;
  const styleTag = `<style id="render-shared-css">\n${css}\n</style>`;

  if (/<head[\s>]/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>\n${styleTag}`);
  }

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  ${styleTag}
</head>
<body>
  ${html}
</body>
</html>`;
}

export function createRenderService(browserService, config) {
  async function render(html, options = {}) {
    const waitUntil = normalizeWaitUntil(options?.waitUntil, config.pdfDefaultWaitUntil);
    const timeout = options?.timeoutMs || 15000;
    const firstAttemptTimeout =
      waitUntil === "networkidle" ? Math.min(timeout, config.pdfNetworkidleBudgetMs) : timeout;

    const mode = options?.mode || "pdf";
    const sharedCss =
      mode === "preview"
        ? config.sharedPreviewCss.replace(/@font-face\s*\{[^}]*\}/g, "")
        : config.sharedCss
            .replaceAll("__PDF_FONT_ASSET_BASE_URL__/fonts/documentos", PDF_FONT_URL_PREFIX)
            .replaceAll("__PDF_FONT_ASSET_BASE_URL__", PDF_FONT_URL_PREFIX);
    let processedHtml = ensureFullHtmlDocument(normalizeDocumentFontFamilies(html));
    processedHtml = injectSharedCss(processedHtml, sharedCss);
    processedHtml = injectBaseHref(processedHtml, config.pdfPublicBaseUrl);

    const pageSession = await browserService.createPageWithRecovery();
    const { page } = pageSession;

    let usedFallbackWaitUntil = false;
    try {
      await page.setContent(processedHtml, {
        waitUntil,
        timeout: firstAttemptTimeout,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const canRetry = waitUntil === "networkidle" && /timeout/i.test(message);

      if (!canRetry) {
        await pageSession.close();
        throw normalizeBrowserError(error);
      }

      console.warn(
        "[render-service] Timeout com waitUntil=networkidle. Repetindo com domcontentloaded."
      );
      await page.setContent(processedHtml, {
        waitUntil: "domcontentloaded",
        timeout,
      });
      usedFallbackWaitUntil = true;
    }

    const shouldWaitAssets =
      config.pdfAssetWaitTimeoutMs > 0 &&
      hasLikelyVisualAssets(processedHtml) &&
      (waitUntil === "domcontentloaded" || usedFallbackWaitUntil);

    if (shouldWaitAssets) {
      try {
        await page.evaluate(createWaitForAssetsScript(config.pdfAssetWaitTimeoutMs));
      } catch {
        // Nao interrompe a renderizacao por timeout de assets.
      }
    }

    if (shouldNormalizePageBreaks(processedHtml)) {
      try {
        await page.evaluate(createNormalizePageBreaksScript());
      } catch {
        // Nao interrompe a renderizacao por falha ao normalizar paginacao.
      }
    }

    return { page, session: pageSession };
  }

  return { render };
}
