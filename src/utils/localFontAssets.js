import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, sep } from "node:path";

export const PDF_FONT_URL_PREFIX = "http://pdf-fonts.invalid/documentos";

const fontsDirectory = fileURLToPath(
  new URL("../../public/fonts/documentos", import.meta.url)
);

export function resolveLocalFontPath(requestUrl) {
  const raw = String(requestUrl || "");
  const prefix = `${PDF_FONT_URL_PREFIX}/`;
  if (!raw.startsWith(prefix)) return null;

  let pathname;
  try {
    pathname = new URL(raw).pathname;
  } catch {
    return null;
  }
  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname.slice("/documentos/".length));
  } catch {
    return null;
  }
  const segments = relativePath.split("/");
  if (
    segments.length !== 2 ||
    segments.some((segment) => !segment || segment === "." || segment === ".." || segment.includes("\\"))
  ) {
    return null;
  }
  if (!segments[1].endsWith(".woff2")) return null;

  const resolvedPath = resolve(fontsDirectory, ...segments);
  if (!resolvedPath.startsWith(fontsDirectory + sep)) return null;
  if (!existsSync(resolvedPath)) return null;

  return resolvedPath;
}
