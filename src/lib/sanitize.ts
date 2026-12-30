const HTML_TAG_REGEX = /<[^>]*>/g;
const ANGLE_BRACKETS_REGEX = /[<>]/g;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;

export function sanitizeText(value: unknown, maxLength: number = 100): string {
  if (value === null || value === undefined) return '';
  const cleaned = String(value)
    .replace(HTML_TAG_REGEX, '')
    .replace(ANGLE_BRACKETS_REGEX, '')
    .replace(CONTROL_CHARS_REGEX, '')
    .trim();
  return cleaned.slice(0, Math.max(0, maxLength));
}

export function sanitizeStoreName(value: unknown): string {
  return sanitizeText(value, 80);
}

export function sanitizeLicenseKey(value: unknown): string {
  return sanitizeText(value, 128);
}

export function sanitizeEmployeeName(value: unknown): string {
  return sanitizeText(value, 80);
}

export function sanitizeItemName(value: unknown): string {
  return sanitizeText(value, 120);
}

export function sanitizeCustomerName(value: unknown): string {
  return sanitizeText(value, 80);
}

export function sanitizeSearchQuery(value: unknown): string {
  return sanitizeText(value, 80);
}

export function sanitizeSafeUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) return null;
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
