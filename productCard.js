import { esc, LOGO, priceHTML, safeUrl } from "./util.js";

export const productKey = (p) => `${p.type}:${p.id}`;

export function productCard(p, i = 0) {
  const url = safeUrl(p.url);
  const img = safeUrl(p.image, "img");
  const name = esc(p.name);
  return `
  <article class="card glass" style="--i:${i}" data-key="${productKey(p)}">
    <button class="card-media" data-view data-key="${productKey(p)}" aria-label="View ${name}">
      ${img ? `<img src="${esc(img)}" alt="${name}" width="420" height="420" loading="lazy" decoding="async">` : `<span class="ph"><img src="${LOGO}" alt="" width="150" height="150"></span>`}
    </button>
    <div class="card-body">
      <span class="cat">${esc(p.category)}</span>
      <h3><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}</a></h3>
      <p class="price">${priceHTML(p.price)}</p>
      <div class="card-actions">
        <button class="btn btn-ghost btn-sm" data-view data-key="${productKey(p)}">View</button>
        <a class="btn btn-primary btn-sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Buy on Roblox</a>
      </div>
    </div>
  </article>`;
}
