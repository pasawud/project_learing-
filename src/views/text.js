/** Splits "ชื่อไทย (English name)" so the Thai name can lead. */
export function splitTitle(fullTitle) {
  const match = String(fullTitle ?? '').match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  return match
    ? { primary: match[1].trim(), secondary: match[2].trim() }
    : { primary: String(fullTitle ?? ''), secondary: '' };
}
