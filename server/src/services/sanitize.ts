// Minimal, dependency-free sanitizer for ingested RSS text.
// We store plain text only — never raw HTML — so any downstream render is safe.

const TAG_RE = /<\/?[^>]+>/g;
const WS_RE = /\s+/g;

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

export function stripHtml(input: string | undefined | null): string {
  if (!input) return '';
  let out = input.replace(TAG_RE, ' ');
  out = out.replace(/&#(\d+);/g, (_, d) => {
    const code = Number(d);
    return code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
  });
  out = out.replace(/&[a-z]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? '');
  // Remove control chars.
  out = out.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return out.replace(WS_RE, ' ').trim();
}

export function clamp(input: string, max: number): string {
  if (input.length <= max) return input;
  return input.slice(0, max - 1).trimEnd() + '…';
}

// Only allow http(s) URLs. Reject javascript:, data:, etc.
export function safeUrl(input: string | undefined | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    return null;
  } catch {
    return null;
  }
}
