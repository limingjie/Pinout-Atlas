// Layout + fonts: the Layout diagram sync, font rows and
// text growing (repo-structure Phase 2, split from app.js).
import { DEFAULT_SPACING, fmtNum } from "../format.js";
import { ratioCapable } from "../model.js";
import { pkgOf } from "../render.js";
import { $, bindNumField, layoutPct, measureMode, readNumField, render, state, syncCtl } from "../app.js";

export const growText = el => { if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.max(44, el.scrollHeight + 2) + "px"; };
export const growSpec = () => growText($("spec"));
export const growPartText = () => { growText($("marking")); growText($("spec")); };
const FONT_ROWS = [["title","Title","titleFs",100],["subtitle","Subtitle","subtitleFs",42],
                   ["block","Block","blockFs",36],
                   ["spec","Spec","specFs",36],["silk","Marking","silkFs",0]];
const DEFAULT_FONT_PRESETS = ["Condensed","Mono","Sans","Serif","Arial","Arial Narrow","Avenir Next","Avenir Next Condensed","DIN Condensed","Futura","Gill Sans","Helvetica","Helvetica Neue","Impact","Optima","Palatino","Times New Roman","Georgia","Verdana","Tahoma","Trebuchet MS","Courier New","Menlo","Monaco","Consolas","SF Mono","Roboto","Open Sans","Noto Sans","Noto Sans Condensed","Inter","IBM Plex Sans","IBM Plex Mono","Source Code Pro","JetBrains Mono"];
let FONT_PRESETS = [...DEFAULT_FONT_PRESETS];
export function buildFontRows() {
  // Fonts A (attached segmented table): label | family | size pt | B I.
  // Size zone shrunk to 3 digits; family takes the freed width.
  const wrap = $("fontRows"); wrap.innerHTML = "";
  for (const [key, label, fsKey, def] of FONT_ROWS) {
    const row = document.createElement("div"); row.className = "fontRow";
    const name = document.createElement("span"); name.className = "muted"; name.textContent = label;
    const seg = document.createElement("div"); seg.className = "segCtl fontSeg";
    const font = document.createElement("select"); font.className = "fontSel";
    const cur = state.style?.fonts?.[key] ||
      (key === "block" || key === "silk" ? "Mono" : "Sans");
    const names = FONT_PRESETS.includes(cur) ? FONT_PRESETS : [cur, ...FONT_PRESETS];
    // Options are built as DOM nodes, never an innerHTML string
    // (audit #1, 2026-12-24): a family name is text, not markup, so
    // no name — stored, preset or OS-supplied — can inject elements
    // through this select.
    font.replaceChildren(...names.map(f => {
      const opt = document.createElement("option");
      opt.textContent = f; opt.selected = f === cur;
      opt.style.fontFamily = f;
      return opt;
    }));
    font.setAttribute("aria-label", label + " font");
    font.addEventListener("change", () => {
      state.style = state.style || {}; state.style.fonts = state.style.fonts || {};
      state.style.fonts[key] = font.value; render(); });
    const size = document.createElement("input"); size.type = "number"; size.step = 2;
    size.min = 5;
    size.dataset.fsKey = fsKey;
    size.value = state.style?.[fsKey] ?? (key === "silk" ? "" : def);
    if (key === "silk") size.placeholder = "auto";
    size.setAttribute("aria-label", label + " size (pt)" + (key==="silk" ? ", blank = auto" : ""));
    // One number-field helper: complete numbers apply live (0 or
    // a cleared field = undefined, i.e. the default / silk auto —
    // the cleared case lands on commit, like every other field).
    // 5 pt floor (Mingjie 2026-12-27): a complete number under 5
    // clamps to 5 in set and commit alike, and the min registered
    // with bindNumField stops the stepper's own text at 5 — a
    // font size can no longer be decremented to 0 or below, or
    // typed at 1–4. 0 keeps its reset meaning (undefined above).
    const clampFs = v => !v ? undefined : Math.max(5, v);
    const sizeCtl = bindNumField(size, { unit: "pt", min: 5,
      get: () => state.style?.[fsKey] ??
        // Marking only: with no override the field is blank and
        // its placeholder shows the current AUTO size (render()
        // mirrors the solved size into it), so a stepper press
        // seeds from the number the field shows — never from 0.
        (key === "silk" ? (Number(size.placeholder) || undefined) : undefined),
      set: v => { (state.style = state.style || {})[fsKey] = clampFs(v); render(); },
      commit: () => { const raw = sizeCtl.read(), v = clampFs(raw);
        (state.style = state.style || {})[fsKey] = v;
        // A commit resyncs the field from the model (the
        // bindNumField pattern): when the floor changed the
        // committed number, the field shows the clamped value,
        // never the sub-5 text that was typed.
        if (v !== undefined && raw !== v) size.value = v;
        render(); } });
    const sizeWrap = sizeCtl.wrap;
    const fmt = document.createElement("span"); fmt.className = "fmtBtns";
    for (const [prop, glyph, word] of [["bold","B","Bold"],["italic","I","Italic"]]) {
      const b = document.createElement("button"); b.type = "button";
      b.textContent = glyph;
      const defOn = prop === "bold" &&
        (key === "title" || key === "block");
      const on = state.style?.[prop]?.[key] ?? defOn;
      b.className = "fmt" + glyph + (on ? " on" : "");
      b.setAttribute("aria-label", `${label} ${word}`);
      b.setAttribute("aria-pressed", String(!!on));
      b.addEventListener("click", () => {
        state.style = state.style || {}; state.style[prop] = state.style[prop] || {};
        state.style[prop][key] = !(state.style[prop][key] ?? defOn);
        b.classList.toggle("on", !!state.style[prop][key]);
        b.setAttribute("aria-pressed", String(!!state.style[prop][key]));
        render(); });
      fmt.appendChild(b);
    }
    seg.append(font, sizeWrap, fmt);
    row.append(name, seg); wrap.appendChild(row);
  }
}
$("localFonts").addEventListener("click", async () => {
  if (!window.queryLocalFonts) { $("localFonts").textContent = "System Fonts: Chrome Only"; return; }
  try {
    const fonts = await window.queryLocalFonts();
    const names = [...new Set(fonts.map(f => f.family))].sort();
    FONT_PRESETS = ["Condensed","Mono","Sans","Serif", ...names];
    buildFontRows();
    $("localFonts").textContent = `System Fonts (${names.length})`;
  } catch { $("localFonts").textContent = "System Fonts: Permission Denied"; }
});
$("resetFonts").addEventListener("click", () => {
  if (state.style) for (const k of ["fonts","bold","italic","titleFs","subtitleFs","blockFs","specFs","silkFs"])
    delete state.style[k];
  FONT_PRESETS = [...DEFAULT_FONT_PRESETS]; // forget loaded system fonts too
  $("localFonts").textContent = "System Fonts";
  buildFontRows(); render(); });
$("footMove").addEventListener("click", () => setLayout("footPos", state.style?.footPos === "right" ? "left" : "right"));
document.querySelectorAll("[data-lpos]").forEach(b =>
  b.addEventListener("click", () => setLayout("legendPos",
    state.style?.legendPos === b.dataset.lpos ? "centre" : b.dataset.lpos)));
export function syncLayoutChart() {
  const right = state.style?.footPos === "right", row = $("layoutRow");
  if (row) {
    // Package column is a fixed 30% of the diagram, whatever the
    // chart package size is; the mini "Pkg" label covers narrow panels.
    // The beside-gap channel (middle column, --chanW wide) is funded
    // from the Package column, floored at 58px — the mini threshold —
    // so the full "Package" label always shows and the Legend/Spec
    // column keeps the exact width it had without the channel.
    const pkgCol = `max(58px, calc(${layoutPct}% - (var(--chanW) + 6px)))`;
    row.style.gridTemplateColumns = right ? `1fr var(--chanW) ${pkgCol}` : `${pkgCol} var(--chanW) 1fr`;
    $("pkgSec").style.gridColumn = right ? "3" : "1";
    for (const [id, r] of [["legendSec", "1"], ["specSec", "3"]]) {
      $(id).style.gridColumn = right ? "1" : "3"; $(id).style.gridRow = r;
    }
    const grp = $("lsGroupBg");
    if (grp) grp.style.gridColumn = right ? "1" : "3";
    const shared = $("sharedRow");
    shared.style.flexDirection = right ? "row-reverse" : "row";
    $("pkgBtnWrap").style.flexBasis = pkgCol;
  }
  // Same direction icons as Legend/Spec: arrow shows where Package moves to.
  const mv = $("footMove");
  if (mv) syncCtl(mv, { text: right ? "⇤" : "⇥",
    label: right ? "Move Package to the Left" : "Move Package to the Right" });
  const align = state.style?.legendPos || "centre";
  // Block labels stay exactly centred (switch floats at the right);
  // alignment buttons move the chart legend/spec, not the block text.
  for (const id of ["pinoutSec","legendSec","specSec"]) { const el = $(id); if (el) el.style.textAlign = "center"; }
  // Show/hide switches + hidden blocks + disabled dependents.
  const shown = { bands: state.showPinBands !== false,
    badges: state.showBadges !== false,
    pkg: state.showFootprint !== false, legend: state.showLegend !== false,
    spec: state.style?.showSpec !== false,
    keepRatio: state.keepRatio !== false,
    measure: measureMode,
    pinNums: state.pinNums !== "hidden" };
  document.querySelectorAll(".tog[data-show]").forEach(b =>
    syncCtl(b, { on: !!shown[b.dataset.show], cls: null, aria: "checked" }));
  // Keep Ratio is disabled where the true-L×W construction
  // cannot apply — the ONE capability verdict (ratioCapable in
  // model.js) the renderer's gate and the load coercion also
  // read, so the switch, the state and the chart never
  // disagree about a part.
  const krBtn = document.querySelector('.tog[data-show="keepRatio"]');
  if (krBtn) syncCtl(krBtn, {
    disabled: !ratioCapable(pkgOf(state), state.pins) });
  for (const [id, on] of [["pkgSec", shown.pkg], ["legendSec", shown.legend],
      ["specSec", shown.spec]]) {
    const el = $(id); if (el) syncCtl(el, { on: !on, cls: "hiddenSec" });
  }
  // Pinout block never greys: its switches have no block bg of their own.
  if (mv) syncCtl(mv, { disabled: !shown.pkg });
  const sizeRow = $("sizeRow");
  if (sizeRow) { syncCtl(sizeRow, { on: !shown.pkg, cls: "disabled" });
    sizeRow.querySelectorAll("input,button")
      .forEach(el => syncCtl(el, { disabled: !shown.pkg })); }
  const sizeBlock = $("sizeBlock");
  if (sizeBlock) syncCtl(sizeBlock, { on: !shown.pkg, cls: "disabled" });
  // Layout diagram matches the chart: empty subtitle = no Subtitle
  // bar and no 12pt gap row (zero extra height).
  const hasSub = !!state.subtitle?.trim();
  if ($("subtitleSec")) syncCtl($("subtitleSec"), { hidden: !hasSub });
  if ($("subtitleGapWrap")) syncCtl($("subtitleGapWrap"), { hidden: !hasSub });
  document.querySelectorAll("[data-lpos]").forEach(b =>
    syncCtl(b, { disabled: !(shown.legend || shown.spec) }));
  const offsetInp = document.querySelector('[data-sp="legendSpecGap"]');
  if (offsetInp) { syncCtl(offsetInp, { disabled: !(shown.legend && shown.spec) });
    offsetInp.closest(".layCtl")?.querySelectorAll(".layStack button")
      .forEach(b => syncCtl(b, { disabled: offsetInp.disabled })); }
  // Beside-gap field (in its channel): live only while the gap it
  // edits exists — package shown and at least one of legend/spec
  // shown. Never hidden: it greys in place, like the blocks.
  const besideInp = document.querySelector('[data-sp="footerBesideGap"]');
  if (besideInp) { const live = shown.pkg && (shown.legend || shown.spec);
    syncCtl(besideInp, { disabled: !live });
    const wrap = besideInp.closest(".layCtl");
    if (wrap) { syncCtl(wrap, { on: !live, cls: "off" });
      wrap.querySelectorAll(".layStack button")
        .forEach(b => syncCtl(b, { disabled: !live })); } }
}
/* Narrow panel / small Package column: vertical "Pkg" instead of truncation. */
if (typeof ResizeObserver !== "undefined") {
  const chart = document.querySelector(".layoutChart"), pkg = $("pkgSec");
  new ResizeObserver(() => {
    if (chart) chart.classList.toggle("narrow", chart.clientWidth <= 350);
    if (pkg) pkg.classList.toggle("mini", pkg.clientWidth < 58);
    syncLayoutChart();
  }).observe(chart);
  if (pkg) new ResizeObserver(() =>
    pkg.classList.toggle("mini", pkg.clientWidth < 58)).observe(pkg);
}
function setLayout(key, val) {
  (state.style = state.style || {})[key] = val;
  // legend/spec align within the area beside the package: left = that
  // area's left edge, right = its right edge, neither = centre. Both
  // buttons always work, whichever side the package is on.
  syncLayoutChart();
  document.querySelectorAll("[data-lpos]").forEach(b =>
    b.classList.toggle("on", b.dataset.lpos === (state.style.legendPos || "centre")));
  render();
}

/* Chart theme picker: one dropdown button (current swatch + name);
   custom popup menu, grouped, swatch per theme. Keyboard: arrows /
   Home / End move, Enter/Space select, Esc closes, letter typeahead. */
export function initLayoutFields() {
bindNumField($("footW"), { unit: "pt",
  get: () => state.style?.footW,
  set: v => {
    const st = state.style = state.style || {};
    if (v > 0) { st.footW = v; render(); } // blank handled on commit -> Auto
  },
  commit: () => {
    const el = $("footW"), v = readNumField(el);
    if (!(v > 0)) { // cleared = Auto (chart width / 6)
      if (state.style) delete state.style.footW;
      el.blur(); render();
    } else { // text that held live (e.g. "2.") lands its float here
      (state.style = state.style || {}).footW = v; render();
    }
  } });
$("footSlider").addEventListener("input", e => {
  (state.style = state.style || {}).footW = +e.target.value; render(); });
$("footAuto").addEventListener("click", () => {
  if (state.style?.footW) { delete state.style.footW; } // switch on = Auto
  else { // switch off = Manual: freeze the current effective width
    const fw = +document.querySelector("#chart svg")?.dataset.footW;
    if (fw > 0) (state.style = state.style || {}).footW = fw;
  }
  render(); });
document.querySelectorAll("[data-sp]").forEach(inp => {
  bindNumField(inp, {
    get: () => ({ ...DEFAULT_SPACING, ...(state.style?.spacing || {}) })[inp.dataset.sp],
    set: v => {
      const st = state.style = state.style || {};
      st.spacing = { ...DEFAULT_SPACING, ...(st.spacing || {}) };
      st.spacing[inp.dataset.sp] = v;
      if (inp.dataset.sp === "side") $("spMirror").textContent = v; // side margin mirrored
      render(); },
    // Commit: refill from the model so cleared/invalid text reverts.
    commit: () => {
      if (document.activeElement === inp) return;
      const sp = { ...DEFAULT_SPACING, ...(state.style?.spacing || {}) };
      inp.value = fmtNum(sp[inp.dataset.sp]);
      if (inp.dataset.sp === "side") $("spMirror").textContent = sp.side;
    } });
});
for (const [id, key, unit, tag] of [["chipW","chipW","×","W"],["chipH","chipH","pt","H"]])
  bindNumField($(id), { unit, tag,
    get: () => state.style?.[key],
    set: v => { (state.style = state.style || {})[key] = v || undefined; render(); },
    commit: () => { (state.style = state.style || {})[key] =
      readNumField($(id)) || undefined; render(); } });
}
