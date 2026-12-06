import { getGroups } from "./api.js";
import { esc, fmt, LOGO, safeUrl } from "./util.js";
import { blockSkeleton } from "./skeleton.js";

export function mountGroups(root) {
  root.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1>OUR COMMUNITIES</h1>
        <p class="muted">Join the official TriveX groups on Roblox to get every drop first.</p>
      </header>
      <div class="groups" id="groups">${blockSkeleton(3, "group")}</div>
    </section>`;
  const box = root.querySelector("#groups");
  let alive = true;

  const draw = (groups) => {
    box.innerHTML = groups.map((g, i) => {
      const icon = safeUrl(g.icon, "img");
      return `
      <article class="group glass${i === 0 ? " is-featured" : ""}">
        <div class="group-icon">${icon ? `<img src="${esc(icon)}" alt="${esc(g.name)} icon" width="200" height="200" loading="lazy">` : `<div class="ph"><img src="${LOGO}" alt=""></div>`}</div>
        <div class="group-body">
          <h3>${esc(g.name)}</h3>
          ${g.members != null ? `<span class="members">${fmt(g.members)} members</span>` : ""}
          <p>${esc(g.description)}</p>
          <a class="btn btn-primary" href="${esc(safeUrl(g.url))}" target="_blank" rel="noopener noreferrer">JOIN GROUP</a>
        </div>
      </article>`;
    }).join("");
  };

  const load = () => getGroups().then((d) => alive && draw(d.groups)).catch(() => {
    if (!alive) return;
    box.innerHTML = `<div class="state" style="grid-column:1/-1"><h3>Communities unavailable</h3><p>We couldn't reach Roblox right now.</p><button class="btn btn-ghost" data-retry-groups>Try again</button></div>`;
  });
  box.addEventListener("click", (e) => { if (e.target.closest("[data-retry-groups]")) { box.innerHTML = blockSkeleton(3, "group"); load(); } });
  load();
  return { update() {}, destroy() { alive = false; } };
}
