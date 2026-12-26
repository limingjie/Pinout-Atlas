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
// gradient; default = the value itself), menuCols (swatch-grid
// columns; default = the CSS 7 — the zones pass 3, so a 5–6
// preset menu stays narrow enough to never clip the panel card).
// The returned element is the control; it also carries repaint()
// (re-sync from get()) and setOff(bool) (the greyed-out gate:
// header marking, lead on image packages).
import { DD_SVG, dotBg, groupedColors } from "../app.js";

export function parseHex(v) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
  return "#" + h.toLowerCase();
}
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");

export function makeColorControl({ label, get, set, presets, nameOf, seed, bgOf, menuCols }) {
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
  if (menuCols) menu.style.gridTemplateColumns = `repeat(${menuCols},24px)`;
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
      set(entry.value); menu.hidden = true;
      wrap.classList.remove("menuOpen"); paint(); });
    menu.appendChild(b);
  }
  const custom = document.createElement("label"); custom.className = "customColor";
  custom.innerHTML = `Custom <input type="color" value="${isHex(get()) ? get() : (seed ?? "#000000")}">`;
  custom.querySelector("input").addEventListener("input", e => { set(e.target.value); paint(); });
  menu.appendChild(custom);
  // The whole control opens the palette (swatch, hex field or
  // chevron); typing a hex still applies live.
  const toggleMenu = force => {
    if (wrap.classList.contains("off")) return;
    const was = menu.hidden;
    document.querySelectorAll(".colorMenu").forEach(m => m.hidden = true);
    document.querySelectorAll(".colorWrap.menuOpen")
      .forEach(w => w.classList.remove("menuOpen"));
    menu.hidden = force !== undefined ? !force : !was;
    wrap.classList.toggle("menuOpen", !menu.hidden);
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
    if (off) { menu.hidden = true; wrap.classList.remove("menuOpen"); }
  };
  return wrap;
}
