// Theme pickers: chart theme menu + editor Light/Dark/Auto
// (repo-structure Phase 2, split from app.js).
import { THEMES } from "../themes.js";
import { $, render, state, syncCtl } from "../app.js";
import { closePopup, popupEl, showPopup } from "./popups.js";
import { engineType } from "./package.js";
import { storeGet, storeSet } from "../storage.js";

const themeSwatch = t =>
  `<span class="themeSw" aria-hidden="true" style="background:${t.bg}">` +
  `<i style="background:${t.ink}"></i><i style="background:${t.muted}"></i>` +
  `<i style="background:${t.band}"></i></span>`;
function buildThemeMenu(pop) {
  // Menu order is grouped; theme index (wire format) is not, so walk
  // groups in display order and keep index order inside each group.
  const groups = ["Professional", "Screen", "Accessibility", "Print", "Fun"]
    .filter(g => THEMES.some(t => t.group === g));
  const order = groups.flatMap(g =>
    THEMES.map((t, i) => [t, i]).filter(([t]) => t.group === g));
  let lastGroup = "", groupEl = null;
  order.forEach(([t, i]) => {
    if (t.group !== lastGroup) { lastGroup = t.group;
      groupEl = document.createElement("div");
      groupEl.className = "themeGroupWrap";
      groupEl.setAttribute("role", "group");
      groupEl.setAttribute("aria-label", t.group);
      const h = document.createElement("div"); h.className = "themeGroup";
      h.textContent = t.group; groupEl.appendChild(h); pop.appendChild(groupEl); }
    const o = document.createElement("div");
    o.className = "themeOption"; o.dataset.theme = i; o.tabIndex = -1;
    o.id = "themeOpt" + i;
    o.setAttribute("role", "option"); o.setAttribute("aria-label", t.name);
    o.innerHTML = themeSwatch(t) +
      `<span class="themeOptName">${t.name}</span><span class="themeCheck" aria-hidden="true">✓</span>`;
    o.addEventListener("click", () => selectTheme(i));
    o.addEventListener("mousemove", () => { if (document.activeElement !== o) o.focus(); });
    groupEl.appendChild(o);
  });
  syncThemePicker();
}
export function syncThemePicker() {
  const cur = Math.min(THEMES.length - 1, Math.max(0, state.style?.chartTheme ?? 0));
  const t = THEMES[cur];
  $("themeSelectSw").outerHTML =
    themeSwatch(t).replace('class="themeSw"', 'id="themeSelectSw" class="themeSw"');
  syncCtl($("themeSelectName"), { text: t.name });
  syncCtl($("hdrThemeChip"), { text: t.name });
  document.querySelectorAll(".themeOption").forEach(o =>
    syncCtl(o, { on: +o.dataset.theme === cur, aria: "selected" }));
}
function selectTheme(i) {
  (state.style = state.style || {}).chartTheme = i;
  // Paper Notebook: pin bands default off (ruled lines are the rows);
  // the user can turn them back on in Layout.
  if (THEMES[i]?.id === "notebook") state.showPinBands = false;
  syncThemePicker(); closePopup(); render();
  $("themeSelectBtn").focus();
}
function openThemeMenu(focusCur = true) {
  const btn = $("themeSelectBtn");
  showPopup(btn, pop => {
    pop.classList.add("themePopup");
    pop.setAttribute("role", "listbox");
    pop.setAttribute("aria-label", "Chart Theme");
    buildThemeMenu(pop);
    pop.addEventListener("keydown", e => {
      const opts = [...pop.querySelectorAll(".themeOption")];
      const i = opts.indexOf(document.activeElement);
      const move = j => { e.preventDefault();
        const o = opts[Math.max(0, Math.min(opts.length - 1, j))];
        o.focus(); o.scrollIntoView({ block: "nearest" }); };
      if (e.key === "ArrowDown") move(i + 1);
      else if (e.key === "ArrowUp") move(i - 1);
      else if (e.key === "Home") move(0);
      else if (e.key === "End") move(opts.length - 1);
      else if (e.key === "PageDown") move(i + 8);
      else if (e.key === "PageUp") move(i - 8);
      else if ((e.key === "Enter" || e.key === " ") && i >= 0) {
        e.preventDefault(); selectTheme(+opts[i].dataset.theme); }
      else if (e.key === "Escape") { e.preventDefault(); closePopup();
        btn.focus(); }
      else if (e.key === "Tab") closePopup();
      else if (/^[a-z0-9]$/i.test(e.key)) { // typeahead by first letter
        const from = i + 1;
        const hit = [...opts.slice(from), ...opts.slice(0, from)]
          .find(o => THEMES[+o.dataset.theme].name.toLowerCase()
            .startsWith(e.key.toLowerCase()));
        if (hit) move(opts.indexOf(hit)); }
    });
  }, {
    menuKey: "theme", align: "left", liveAnchor: true, scroll: "move",
    isAnchorTarget: t => btn.contains(t),
    prep: pop => {
      const r = btn.getBoundingClientRect();
      const below = innerHeight - r.bottom - 12, above = r.top - 12;
      const up = below < 240 && above > below;
      pop.style.width = r.width + "px";
      pop.style.maxHeight =
        Math.max(160, Math.min(440, up ? above : below)) + "px";
    },
    onClose: () => btn.setAttribute("aria-expanded", "false"),
    focus: focusCur ? pop => {
      const cur = pop.querySelector(".themeOption.on") ||
        pop.querySelector(".themeOption");
      cur?.focus(); cur?.scrollIntoView({ block: "nearest" });
    } : null,
  });
  btn.setAttribute("aria-expanded", "true");
}
$("themeSelectBtn").addEventListener("click", () =>
  popupEl?._menuKey === "theme" ? closePopup() : openThemeMenu());
$("themeSelectBtn").addEventListener("keydown", e => {
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
    e.preventDefault(); openThemeMenu(); } });

/* ---------- Controls ---------- */
/* Package taxonomy layer (2026-12-23, prototypes pkg-row-unified
   v1–v3): the Package row speaks Type -> Family/Kind -> Package in
   the panel's one labelled-row grammar. Three branches — ICs,
   Image, Connector — over the untouched engine: engineType()
   reports the family string the pre-taxonomy code expected from
   the Type select, and every engine read goes through it. The
   middle select (#hdrKindSel) carries package Families for ICs
   (the presets' `type` field) and connector Kinds for Connector
   (Pin Header / Pin Socket over the engine kind values
   header/socket). Common USB connectors live in the Library as
   Image parts, not as drawn Connector packages. */
/* ---------- Editor theme: Light / Dark / Auto ----------
   Viewer preference only: localStorage, never in the share link or JSON.
   The chart SVG stays light; only editor chrome follows the theme.
   The inline <head> script sets the initial theme before first paint. */
{
  const btn = $("themeBtn"), mq = matchMedia("(prefers-color-scheme: dark)");
  const order = ["auto", "light", "dark"];
  // Fixed 19px SVG icons (same as every other nav icon): a text glyph
  // changed size with font. Auto's filled half shows the
  // effective system scheme: right filled = system Dark, left = Light.
  const svg = inner => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const icon = {
    autoDark: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none"/>'),
    autoLight: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17Z" fill="currentColor" stroke="none"/>'),
    light: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>'),
    dark: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>'),
  };
  const apply = pref => {
    if (!order.includes(pref)) pref = "auto";
    const effective = pref === "auto" ? (mq.matches ? "dark" : "light") : pref;
    document.documentElement.dataset.themePref = pref;
    document.documentElement.dataset.theme = effective;
    btn.innerHTML = pref === "auto" ? icon[effective === "dark" ? "autoDark" : "autoLight"] : icon[pref];
    btn.dataset.tip = `Editor Theme: ${pref[0].toUpperCase() + pref.slice(1)}` +
      (pref === "auto" ? ` (system ${mq.matches ? "Dark" : "Light"})` : "");
    btn.setAttribute("aria-pressed", String(pref !== "auto"));
    btn.setAttribute("aria-label", `Editor Theme: ${pref[0].toUpperCase() + pref.slice(1)}` +
      (pref === "auto" ? `, currently ${effective}` : ""));
    storeSet("uiTheme", pref);
  };
  apply(storeGet("uiTheme") || "auto");
  btn.addEventListener("click", () =>
    apply(order[(order.indexOf(document.documentElement.dataset.themePref) + 1) % 3]));
  mq.addEventListener?.("change", () => {
    if (document.documentElement.dataset.themePref === "auto") apply("auto");
  });
}

