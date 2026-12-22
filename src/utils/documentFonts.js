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

function normalizeFontFamilyName(name) {
  const trimmed = name.trim();
  const unquoted = trimmed.replace(/^(['"])(.*)\1$/, "$2").trim();
  const normalized = LEGACY_FONT_FAMILIES.get(unquoted.toLowerCase()) || unquoted;
  return /\s/.test(normalized) ? `'${normalized}'` : normalized;
}

export function normalizeDocumentFontFamilies(html) {
  return String(html || "").replace(
    /(font-family\s*:\s*)([^;}]*?)(?=;|}|["']\s*\/?>)/gi,
    (_declaration, prefix, families) =>
      `${prefix}${families
        .split(",")
        .map(normalizeFontFamilyName)
        .join(", ")}`
  );
}
