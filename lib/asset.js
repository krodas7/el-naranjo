export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function asset(src) {
  if (typeof src !== "string" || !src) return "";
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  const path = src.startsWith("/") ? src : `/${src}`;
  if (basePath && (path === basePath || path.startsWith(`${basePath}/`))) return path;
  return `${basePath}${path}`;
}

export function mediaSrc(src) {
  if (typeof src !== "string" || !src) return "";
  const path = basePath && src.startsWith(basePath) ? src.slice(basePath.length) : src;
  if (!(path.startsWith("/media/") || path.startsWith("/uploads/"))) return "";
  return `${basePath}${path}`;
}
