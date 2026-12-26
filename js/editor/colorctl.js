// The ONE colour control (2026-12-25, Mingjie: "use exactly the
// same color popup with function set color fields for
// lead/package/marking. Limit the colors to the common ones for
// them."): a swatch chip + value field + chevron whose menu is a
// swatch grid of presets plus a Custom row (native colour input,
// live apply). Function sets use it with the full grouped palette
// (their colours are user-defined); the Lead / Package / Marking
// zones in the panel use the SAME control, configured with their
// zone's common colours from the js/data.js tables — one
// implementation, per-caller presets, never a lookalike.
//
// Config: label (top label), get()/set(v) (the paint value: a
// #rrggbb hex, or a zone special — null / "none" / the gradient
// string), presets ([{name, value}]; default = the grouped set
// palette as bare hex entries), nameOf(value) -> the preset name
// a value displays as (zones; sets leave it unset so a value
// displays as its own hex), seed (the hex the native picker
// starts from when the current paint is not a hex), bgOf(value)
// -> the CSS background a swatch paints with (zones pass app.js's
// dotBg, which draws the Auto split / Transparent checker / gold
// gradient; default = the value itself). Every caller's menu
// uses the one swatch-grid layout — the CSS 7-wide grid the
// function-set popup has (Mingjie 2026-12-25: "Like function set
// popup, 7 colors in a row"); the zones' earlier 3-wide narrow
// menu was a workaround for the panel card's overflow clipping,
// which the portaled top-layer menu (below) removed. The
// returned element is the control; it also carries
// repaint() (re-sync from get()) and setOff(bool) (the greyed-out
// gate: header marking, lead on image packages).
import { DD_SVG, dotBg, groupedColors } from "../app.js";

/* The open menu lives on the top layer: while open it is portaled
   to <body> and position:fixed (the .blockPopup convention in
   popups.js), because as an in-flow absolute child of the control
   it was clipped by every overflow ancestor — the panel cards
   (.step{overflow:hidden}) for the zones, and the set popup's own
   scroll box when the control sits inside one (Mingjie 2026-12-25:
   "Showing on wrong layer", on desktop and on phone). One menu
   floats at a time; the module handlers below serve whichever
   control owns it: an outside pointerdown closes it, scroll and
   resize re-place it against its control (the menus' "move"
   convention in popups.js), Escape closes it, and if the owning
   control leaves the DOM (its host popup closed) the menu goes
   with it. On close the menu returns to its control, hidden. */
let floatingApi = null;
const anchorWatch = new MutationObserver(() => {
  if (floatingApi && !floatingApi.wrap.isConnected) floatingApi.close();
});
function floatListeners(on) {
  const m = on ? "addEventListener" : "removeEventListener";
  document[m]("pointerdown", onFloatPointerDown, true);
  document[m]("scroll", onFloatScroll, true);
  document[m]("keydown", onFloatKeydown, true);
  window[m]("resize", onFloatPlace);
  window.visualViewport?.[m]("resize", onFloatPlace);
  window.visualViewport?.[m]("scroll", onFloatPlace);
  if (on) anchorWatch.observe(document.body, { childList: true, subtree: true });
  else anchorWatch.disconnect();
}
function onFloatPointerDown(e) {
  if (!floatingApi) return;
  if (floatingApi.menu.contains(e.target) ||
      floatingApi.wrap.contains(e.target)) return;
  floatingApi.close();
}
function onFloatScroll(e) {
  if (!floatingApi) return;
  if (floatingApi.menu.contains(e.target)) return; // its own scrolling
  floatingApi.place();
}
function onFloatPlace() { floatingApi?.place(); }
function onFloatKeydown(e) {
  if (!floatingApi || e.key !== "Escape") return;
  if (floatingApi.wrap.contains(e.target)) return; // the hex field's own Esc
  floatingApi.close();
}

export function parseHex(v) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
  return "#" + h.toLowerCase();
}
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");

export function makeColorControl({ label, get, set, presets, nameOf, seed, bgOf }) {
  const entries = presets ?? groupedColors().map(c => ({ value: c }));
  const bg = v => (bgOf ?? dotBg)(v);
  const text = v => nameOf?.(v) ?? (isHex(v) ? v.toUpperCase() : String(v));
  const wrap = document.createElement("span"); wrap.className = "colorWrap";
  const top = document.createElement("span"); top.className = "colorTopLabel";
  top.textContent = label;
  const ctl = document.createElement("span"); ctl.className = "colorCtl";
  const sw = document.createElement("span"); sw.className = "sw";
  const hex = document.createElement("input");
  hex.className = "hexInput"; hex.spellcheck = false;
  hex.setAttribute("aria-label", `${label} color hex`);
  const btn = document.createElement("button"); btn.type = "button";
  btn.className = "caret ddHandle";
  btn.innerHTML = DD_SVG;
  btn.setAttribute("aria-label", `${label} color palette`);
  const menu = document.createElement("span"); menu.className = "colorMenu";
  menu.hidden = true;
  const paint = () => {
    sw.style.background = bg(get());
    if (document.activeElement !== hex)
      hex.value = text(get());
    hex.classList.remove("invalid");
    hex.removeAttribute("aria-invalid");
    menu.querySelectorAll(".swatch").forEach(el =>
      el.classList.toggle("on", el._value === get()));
    const picker = menu.querySelector('input[type="color"]');
    if (picker) picker.value = isHex(get()) ? get() : (seed ?? "#000000");
  };
  hex.addEventListener("input", () => {
    const v = parseHex(hex.value);
    hex.classList.toggle("invalid", !v);
    hex.setAttribute("aria-invalid", String(!v));
    if (v) { set(v); sw.style.background = bg(v);
      menu.querySelectorAll(".swatch").forEach(el =>
        el.classList.toggle("on", el._value === v));
      const picker = menu.querySelector('input[type="color"]');
      if (picker) picker.value = v; }
  });
  hex.addEventListener("blur", paint); // normalize / revert invalid
  hex.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); hex.blur(); }
    if (e.key === "Escape") { hex.value = text(get()); hex.blur(); }
  });
  hex.addEventListener("pointerdown", e => e.stopPropagation());
  for (const entry of entries) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b._value = entry.value;
    b.style.background = bg(entry.value);
    const tip = entry.name ?? (isHex(entry.value)
      ? entry.value.toUpperCase() : String(entry.value));
    b.dataset.tip = tip;
    b.setAttribute("aria-label", tip);
    b.addEventListener("click", () => { if (wrap.classList.contains("off")) return;
      set(entry.value); closeMenu(); paint(); });
    menu.appendChild(b);
  }
  const custom = document.createElement("label"); custom.className = "customColor";
  custom.innerHTML = `Custom <input type="color" value="${isHex(get()) ? get() : (seed ?? "#000000")}">`;
  custom.querySelector("input").addEventListener("input", e => { set(e.target.value); paint(); });
  menu.appendChild(custom);
  // The whole control opens the palette (swatch, hex field or
  // chevron); typing a hex still applies live. Opening portals
  // the menu to <body> (see the module note); closing returns it.
  const api = { wrap, menu, close: null, place: null };
  const placeMenu = () => {
    if (menu.hidden) return;
    const vv = window.visualViewport;
    const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;
    const r = ctl.getBoundingClientRect();
    if (!wrap.isConnected || r.bottom < 0 || r.top > innerHeight ||
        r.right < 0 || r.left > innerWidth) { closeMenu(); return; }
    menu.style.maxHeight = Math.min(330, vh - 16) + "px";
    menu.style.maxWidth = (vw - 16) + "px";
    const w = menu.offsetWidth, h = menu.offsetHeight;
    if (vw <= 600) {
      // Phone: centre on the visual viewport, like positionPopup's
      // menus (an anchored menu hugs an edge and gets cut); with
      // the keyboard up it rides to the top of the visible region.
      const kbOpen = !!vv && innerHeight - vh > 120;
      menu.style.left = ((vv?.offsetLeft ?? 0) + Math.max(8, (vw - w) / 2)) + "px";
      menu.style.top = ((vv?.offsetTop ?? 0) +
        (kbOpen ? 8 : Math.max(8, (vh - h) / 2))) + "px";
      return;
    }
    const below = r.bottom + 6;
    const top = below + h <= innerHeight - 8 ? below
      : Math.max(8, r.top - h - 6);
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) + "px";
  };
  const closeMenu = () => {
    if (menu.hidden) return;
    menu.hidden = true;
    wrap.classList.toggle("menuOpen", !menu.hidden);
    menu.classList.remove("floating");
    menu.style.left = menu.style.top =
      menu.style.maxHeight = menu.style.maxWidth = "";
    if (menu.parentElement !== wrap) wrap.appendChild(menu);
    if (floatingApi === api) { floatingApi = null; floatListeners(false); }
  };
  const openMenu = () => {
    if (wrap.classList.contains("off")) return;
    floatingApi?.close();
    document.body.appendChild(menu);
    menu.classList.add("floating");
    menu.hidden = false;
    wrap.classList.toggle("menuOpen", !menu.hidden);
    floatingApi = api; floatListeners(true);
    placeMenu(); requestAnimationFrame(placeMenu);
  };
  api.close = closeMenu; api.place = placeMenu;
  const toggleMenu = force => {
    if (wrap.classList.contains("off")) return;
    const open = force !== undefined ? force : menu.hidden;
    if (open) openMenu(); else closeMenu();
  };
  btn.addEventListener("click", e => { e.stopPropagation(); toggleMenu(); });
  sw.addEventListener("click", e => { e.stopPropagation(); toggleMenu(); });
  hex.addEventListener("click", e => { e.stopPropagation(); if (menu.hidden) toggleMenu(true); });
  ctl.append(sw, hex, btn);
  wrap.append(top, ctl, menu); paint();
  wrap.repaint = paint;
  wrap.setOff = off => {
    wrap.classList.toggle("off", !!off);
    hex.disabled = !!off; btn.disabled = !!off;
    custom.querySelector("input").disabled = !!off;
    if (off) closeMenu();
  };
  return wrap;
}
