const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const defaultSiteUrl = process.env.NODE_ENV === "production"
  ? "https://www.youtoo.tech"
  : "http://localhost:3000";

function normalizeSiteUrl(value) {
  const url = new URL(value);
  if (url.hostname.toLowerCase() === "youtoo.tech") url.hostname = "www.youtoo.tech";
  return url.toString().replace(/\/+$/, "");
}

export const SITE_URL = normalizeSiteUrl(configuredSiteUrl || defaultSiteUrl);

export function toMetaDescription(value, fallback, maxLength = 155) {
  const clean = String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const text = clean || String(fallback || "").trim();
  if (text.length <= maxLength) return text;

  const limit = maxLength - 1;
  const boundary = text.lastIndexOf(" ", limit);
  const end = boundary >= Math.floor(maxLength * 0.65) ? boundary : limit;
  return `${text.slice(0, end).trimEnd()}…`;
}

export function toMetaTitle(value, maxLength = 58) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;

  const limit = maxLength - 1;
  const boundary = text.lastIndexOf(" ", limit);
  const end = boundary >= Math.floor(maxLength * 0.65) ? boundary : limit;
  return `${text.slice(0, end).trimEnd()}…`;
}

export function hasSearchUsefulDescription(value, minWords = 25) {
  const text = String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) || [];
  return words.length >= minWords;
}
