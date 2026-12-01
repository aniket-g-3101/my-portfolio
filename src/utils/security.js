/**
 * Client-side security utilities for URL validation, safe external navigation,
 * input sanitization, and resilient Web Storage access.
 */

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(["https:", "http:"]);
const CONTROL_NEWLINE_RE = /[\r\n]+/g;
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/g;
const DANGEROUS_URI_SCHEME_RE = /\b(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;

function isControlOrBidiCodePoint(code) {
  return (
    (code >= 0x00 && code <= 0x08) ||
    code === 0x0b ||
    code === 0x0c ||
    (code >= 0x0e && code <= 0x1f) ||
    code === 0x7f ||
    code === 0x200e ||
    code === 0x200f ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069)
  );
}

function stripControlAndBidiChars(value) {
  let result = "";
  for (let i = 0; i < value.length; i++) {
    if (!isControlOrBidiCodePoint(value.charCodeAt(i))) {
      result += value[i];
    }
  }
  return result;
}

/**
 * Validates that an external URL uses an explicit http(s) protocol.
 * Returns normalized href or null if unsafe/malformed.
 */
export function sanitizeExternalUrl(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Opens an external URL in a new tab with strict tabnabbing protection.
 */
export function openExternalUrl(rawUrl) {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  if (!safeUrl || typeof window === "undefined") return false;

  const newWindow = window.open(safeUrl, "_blank", "noopener,noreferrer");
  if (newWindow) {
    newWindow.opener = null;
  }
  return true;
}

/**
 * Strips invisible control chars, Unicode Bidi overrides, HTML tags, and
 * dangerous URI schemes from user-supplied text before external transmission.
 */
export function sanitizeTextInput(value, { allowNewlines = false } = {}) {
  if (typeof value !== "string") return "";

  let cleaned = stripControlAndBidiChars(value);
  if (!allowNewlines) {
    cleaned = cleaned.replace(CONTROL_NEWLINE_RE, " ");
  } else {
    cleaned = cleaned.replace(/\r\n?/g, "\n");
  }

  cleaned = cleaned.replace(HTML_TAG_RE, "");
  cleaned = cleaned.replace(DANGEROUS_URI_SCHEME_RE, "");
  return cleaned.trim();
}

/**
 * Validates that a stored rate-limit timestamp is a finite past/present epoch ms.
 */
export function parseValidTimestamp(rawValue, now = Date.now()) {
  if (typeof rawValue !== "string" || !/^\d{1,15}$/.test(rawValue.trim())) {
    return null;
  }
  const parsed = Number(rawValue.trim());
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > now) {
    return null;
  }
  return parsed;
}

/**
 * Safe localStorage getter that tolerates restricted storage environments.
 */
export function safeGetStorage(key) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safe localStorage setter that tolerates restricted storage environments.
 */
export function safeSetStorage(key, value) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
