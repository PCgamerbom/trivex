import { getCreators } from "./api.js";
import { esc, LOGO, safeUrl } from "./util.js";
import { blockSkeleton } from "./skeleton.js";

export function mountCreators(root) {
  root.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1>MEET THE TEAM</h1>
        <p class="muted">The people building every TriveX accessory.</p>
      </header>
      <div class="team" id="team">${blockSkeleton(3, "member")}</div>
    </section>`;
  const box = root.querySelector("#team");
  let alive = true;

  const draw = (creators) => {
    box.innerHTML = creators.map((c) => {
      const img = safeUrl(c.avatar, "img");
      return `
      <article class="member glass">
        <div class="portrait">${img ? `<img src="${esc(img)}" alt="Roblox avatar of ${esc(c.username)}" width="420" height="420" loading="lazy">` : `<img src="${LOGO}" alt="" style="mix-blend-mode:screen;opacity:.4;width:40%;height:auto">`}</div>
        <div class="member-body">
          <h3>${esc(c.username)}</h3>
          <span class="role">${esc(c.role)}</span>
          <a class="btn btn-ghost btn-sm" href="${esc(safeUrl(c.profileUrl))}" target="_blank" rel="noopener noreferrer">View Roblox profile</a>
        </div>
      </article>`;
    }).join("");
  };

  const load = () => getCreators().then((d) => alive && draw(d.creators)).catch(() => {
    if (!alive) return;
    box.innerHTML = `<div class="state" style="grid-column:1/-1"><h3>Team unavailable</h3><p>We couldn't reach Roblox right now.</p><button class="btn btn-ghost" data-retry-creators>Try again</button></div>`;
  });
  box.addEventListener("click", (e) => { if (e.target.closest("[data-retry-creators]")) { box.innerHTML = blockSkeleton(3, "member"); load(); } });
  load();
  return { update() {}, destroy() { alive = false; } };
}
