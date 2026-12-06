export const LOGO = "/logo.png";
export const $ = (sel, root = document) => root.querySelector(sel);

const ENT = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ENT[c]);
export const fmt = (n) => Number(n).toLocaleString("en-US");
export const truncate = (s, n) => (s.length > n ? s.slice(0, n).trimEnd() + "…" : s);

// Only ever render links/images that point at Roblox, even if an API response were tampered with.
export function safeUrl(u, kind = "link") {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:") return "";
    const ok = kind === "img" ? /(^|\.)rbxcdn\.com$|(^|\.)roblox\.com$/ : /(^|\.)roblox\.com$/;
    return ok.test(x.hostname) ? x.href : "";
  } catch {
    return "";
  }
}

export const priceHTML = (p) =>
  p === 0 ? "Free" : p == null ? "—" : `<small>R$</small>${fmt(p)}`;

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return "just now";
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  return `${Math.round(s / 3600)} h ago`;
}
