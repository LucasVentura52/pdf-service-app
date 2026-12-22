const LEGACY_FONT_FAMILIES = new Map([
  ["arial", "Inter"],
  ["helvetica", "Inter"],
  ["system ui", "Inter"],
  ["system-ui", "Inter"],
  ["-apple-system", "Inter"],
  ["blinkmacsystemfont", "Inter"],
  ["tahoma", "Inter"],
  ["geneva", "Inter"],
  ["segoe ui", "Inter"],
  ["trebuchet ms", "Inter"],
  ["verdana", "Inter"],
  ["calibri", "Carlito"],
  ["candara", "Carlito"],
  ["georgia", "EB Garamond"],
  ["times new roman", "EB Garamond"],
  ["times", "EB Garamond"],
  ["garamond", "EB Garamond"],
  ["palatino linotype", "EB Garamond"],
  ["palatino", "EB Garamond"],
  ["baskerville", "EB Garamond"],
  ["book antiqua", "EB Garamond"],
  ["comic sans ms", "Open Sans"],
  ["impact", "Open Sans"],
  ["charcoal", "Open Sans"],
  ["lucida sans", "Open Sans"],
  ["lucida sans unicode", "Open Sans"],
  ["lucida grande", "Open Sans"],
  ["courier new", "Roboto Mono"],
  ["courier", "Roboto Mono"],
  ["lucida console", "Roboto Mono"],
  ["consolas", "Roboto Mono"],
  ["monaco", "Roboto Mono"],
]);

const GENERIC_FONT_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
]);

function normalizeFontFamilyName(name) {
  const trimmed = name.trim();
  const unquoted = trimmed.replace(/^(['"])(.*)\1$/, "$2").trim();
  return {
    name: unquoted,
    css: /\s/.test(unquoted) ? `'${unquoted}'` : unquoted,
  };
}

export function normalizeDocumentFontFamilies(html) {
  return String(html || "").replace(
    /(font-family\s*:\s*)([^;}]*?)(?=;|}|["']\s*\/?>)/gi,
    (_declaration, prefix, families) => {
      const fontFamilies = families.split(",").map(normalizeFontFamilyName);
      const knownFamilies = new Set(
        fontFamilies.map(({ name }) => name.toLowerCase())
      );
      const fallbackFamilies = [];

      for (const { name } of fontFamilies) {
        const fallback = LEGACY_FONT_FAMILIES.get(name.toLowerCase());
        if (!fallback || knownFamilies.has(fallback.toLowerCase())) continue;

        knownFamilies.add(fallback.toLowerCase());
        fallbackFamilies.push(normalizeFontFamilyName(fallback));
      }

      const genericIndex = fontFamilies.findIndex(({ name }) =>
        GENERIC_FONT_FAMILIES.has(name.toLowerCase())
      );
      const insertIndex = genericIndex === -1 ? fontFamilies.length : genericIndex;
      fontFamilies.splice(insertIndex, 0, ...fallbackFamilies);

      return `${prefix}${fontFamilies.map(({ css }) => css).join(", ")}`;
    }
  );
}
