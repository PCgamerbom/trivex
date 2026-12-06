import { esc, fmt, LOGO, priceHTML, safeUrl, truncate } from "./util.js";

export function openProduct(p) {
  const dlg = document.getElementById("modal");
  const url = safeUrl(p.url);
  const img = safeUrl(p.image, "img");
  dlg.innerHTML = `
    <div class="modal-card glass">
      <button class="modal-close" data-close aria-label="Close">×</button>
      <div class="modal-media">
        <img src="${esc(img || LOGO)}" alt="${esc(p.name)}" width="420" height="420">
      </div>
      <div class="modal-info">
        <span class="cat">${esc(p.category)}</span>
        <h2 id="modal-title">${esc(p.name)}</h2>
        <p class="price">${priceHTML(p.price)}</p>
        ${p.description ? `<p class="desc">${esc(truncate(p.description, 700))}</p>` : ""}
        <div class="modal-meta"><span>${fmt(p.favorites || 0)} favorites</span><span>Item ID ${esc(p.id)}</span></div>
        <div class="modal-actions">
          <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Buy on Roblox</a>
          <a class="btn btn-ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open item page</a>
        </div>
      </div>
    </div>`;
  if (!dlg.open) dlg.showModal();
}

export function initModal() {
  const dlg = document.getElementById("modal");
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
  });
}
