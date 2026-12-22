/**
 * Client-side security, input sanitization, and contrast helper utilities.
 * Note: Firestore Security Rules remain the authoritative server-side gate.
 */

export const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

// Removes ASCII control chars (except newlines when allowed) and Unicode bidi override chars used for spoofing.
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const NEWLINE_RE = /[\r\n]+/g;

export function sanitizeText(value: string, maxLength: number, allowNewlines = false): string {
  let clean = value.replace(CONTROL_CHARS_RE, '');
  if (!allowNewlines) {
    clean = clean.replace(NEWLINE_RE, ' ');
  }
  return clean.trim().slice(0, maxLength);
}

export function sanitizeHexColor(val: unknown, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return HEX_COLOR_RE.test(s) ? s : fallback;
}

export function isValidExternalHttpsUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' && Boolean(url.hostname) && url.hostname.includes('.');
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return null;
  if (!isValidExternalHttpsUrl(clean)) return null;
  return clean;
}

/**
 * Checks raw SVG markup for executable or active content before accepting an admin logo upload.
 */
export function isSafeSvgMarkup(svgText: string): boolean {
  const lowered = svgText.toLowerCase();
  const forbiddenPatterns = [
    '<script',
    '</script',
    '<foreignobject',
    '<iframe',
    '<object',
    '<embed',
    'javascript:',
    'vbscript:',
    'data:text/html',
    'xlink:href="http',
    "xlink:href='http",
  ];
  if (forbiddenPatterns.some((pattern) => lowered.includes(pattern))) {
    return false;
  }
  // Reject inline event handlers like onclick=, onload=, onerror=
  if (/\son[a-z]+\s*=/i.test(svgText)) {
    return false;
  }
  return lowered.includes('<svg');
}

const cooldownMap = new Map<string, number>();

/**
 * Lightweight client-side rate limiter to deter accidental double submits and automated spam bursts.
 * Returns remaining milliseconds if blocked, or 0 if allowed.
 */
export function checkActionCooldown(key: string, minIntervalMs: number): number {
  const now = Date.now();
  const last = cooldownMap.get(key) ?? 0;
  const elapsed = now - last;
  if (elapsed < minIntervalMs) {
    return minIntervalMs - elapsed;
  }
  cooldownMap.set(key, now);
  return 0;
}

export function hexToRgb(hex: string): [number, number, number] {
  const safe = sanitizeHexColor(hex, '#000000').replace('#', '');
  return [
    parseInt(safe.slice(0, 2), 16),
    parseInt(safe.slice(2, 4), 16),
    parseInt(safe.slice(4, 6), 16),
  ];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function isLightHex(hex: string): boolean {
  return relativeLuminance(hex) > 0.45;
}
