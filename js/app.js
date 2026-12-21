import { PACKAGES, CATALOGUE, blankPart, pkgById, DEFAULT_SETS, GENERIC_EXAMPLE, normalizeState } from "./data.js";
import { renderSVG } from "./render.js";
import { encodeState, decodeState } from "./codec.js";

const $ = id => document.getElementById(id);
let state = structuredClone(CATALOGUE[0]);
let view = "full", query = "", linkTimer = null, selectedSet = 0;

const PALETTE = [ // predefined block/text color pairs
  ["#1e9bf0","#ffffff"],["#ff0000","#ffffff"],["#424242","#ffffff"],["#ff7043","#ffffff"],
  ["#bbdefb","#0d2a6b"],["#ffc400","#111111"],["#c04df0","#ffffff"],["#0d2a6b","#ffffff"],
  ["#ec008c","#ffffff"],["#00796b","#ffffff"],["#b6f000","#111111"],["#00bcd4","#ffffff"],
  ["#00bfa5","#ffffff"],["#90a4ae","#ffffff"],["#607d8b","#ffffff"],["#37474f","#ffffff"],
  ["#9e9d24","#111111"],["#5e35b1","#ffffff"],["#00897b","#ffffff"],["#ef6c00","#ffffff"],
  ["#6d4c41","#ffffff"],["#283593","#ffffff"],["#ad1457","#ffffff"],["#2e7d32","#ffffff"],
];
const setOf = name => (state.sets || []).find(s => s.name === name)
  || { name, bg:"#78909c", fg:"#ffffff" };

function render() {
  $("chart").innerHTML = renderSVG(state, { view, query });
  const p = state.pkg === "Custom" && state.pkgCustom
    ? { body:`${state.pkgCustom.bodyW} × ${state.pkgCustom.bodyL} mm`,
        span:`${state.pkgCustom.span} mm`, pitch:`${state.pkgCustom.pitch} mm`,
        lead:`${state.pkgCustom.lead} mm`, aliases:[] }
    : pkgById(state.pkg);
  $("pkgInfo").textContent = `${p.body} · incl. leads ${p.span} · pitch ${p.pitch} · lead ${p.lead}` +
    (p.aliases?.length ? ` · aka ${p.aliases.join(", ")}` : "");
  clearTimeout(linkTimer);
  linkTimer = setTimeout(async () => {
    const frag = await encodeState({ ...state, view });
    history.replaceState(null, "", "#" + frag);
    $("status").textContent = `Share link ready (${frag.length} chars) — nothing is stored on a server.`;
  }, 350);
}

/* ---------- Function sets: dense chips + palette dropdown ---------- */
let customColors = false;
$("paletteBtn").addEventListener("click", e => {
  e.stopPropagation();
  $("paletteMenu").hidden = !$("paletteMenu").hidden;
});
document.addEventListener("click", e => {
  if (!e.target.closest(".paletteWrap")) $("paletteMenu").hidden = true;
});
function buildSets() {
  state.sets = state.sets?.length ? state.sets : structuredClone(DEFAULT_SETS);
  selectedSet = Math.min(selectedSet, state.sets.length - 1);
  const wrap = $("setChips"); wrap.innerHTML = "";
  state.sets.forEach((set, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "setChip" + (i === selectedSet ? " sel" : "");
    b.style.background = set.bg; b.style.color = set.fg; b.textContent = set.name;
    b.addEventListener("click", () => { selectedSet = i; buildSets(); });
    wrap.appendChild(b);
  });
  const cur = state.sets[selectedSet];
  $("setName").value = cur.name; $("setBg").value = cur.bg; $("setFg").value = cur.fg;
  // Color pickers always visible; label follows the values:
  // a palette pair reads Predefined, anything user-changed reads Custom.
  const isPredefined = PALETTE.some(([bg, fg]) => bg === cur.bg && fg === cur.fg);
  customColors = !isPredefined;
  $("paletteBtn").innerHTML =
    `<span class="sw"><i style="background:${cur.bg}"></i><i style="background:${cur.fg}"></i></span>` +
    `${customColors ? "Custom" : "Predefined"}<span class="caret">▾</span>`;
  const menu = $("paletteMenu"); menu.innerHTML = "";
  for (const [bg, fg] of PALETTE) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pair"; b.title = `${bg} / ${fg}`;
    b.innerHTML = `<i style="background:${bg}"></i><i style="background:${fg}"></i>`;
    b.addEventListener("click", () => {
      cur.bg = bg; cur.fg = fg; menu.hidden = true;
      buildSets(); buildPins(); render();
    });
    menu.appendChild(b);
  }
  const cb = document.createElement("button");
  cb.type = "button"; cb.className = "customBtn"; cb.textContent = "Custom…";
  cb.addEventListener("click", () => { menu.hidden = true; $("setBg").focus(); $("setBg").click(); });
  menu.appendChild(cb);
}
$("setName").addEventListener("input", e => {
  const cur = state.sets[selectedSet], old = cur.name;
  cur.name = e.target.value;
  for (const pin of state.pins) for (const b of pin.rows.flat())
    if (b.cat === old) b.cat = cur.name;
  buildSets(); buildPins(); render();
});
$("setBg").addEventListener("input", e => { state.sets[selectedSet].bg = e.target.value; buildSets(); buildPins(); render(); });
$("setFg").addEventListener("input", e => { state.sets[selectedSet].fg = e.target.value; buildSets(); buildPins(); render(); });
$("addSet").addEventListener("click", () => {
  state.sets.push({ name:"NewSet", bg:"#607d8b", fg:"#ffffff" });
  selectedSet = state.sets.length - 1; buildSets(); render();
});
$("delSet").addEventListener("click", () => {
  if (state.sets.length > 1) state.sets.splice(selectedSet, 1);
  buildSets(); buildPins(); render();
});

/* ---------- Pin builder: rows of blocks, like a text editor ----------
   Each pin is rows of blocks. A block is a function chip or a spacer
   holding one slot. Add: pick the function set from the dropdown first,
   then type the label inside the chip; Enter commits and opens the next. */
let popupEl = null;
function closePopup() { popupEl?.remove(); popupEl = null; }
document.addEventListener("pointerdown", e => {
  if (popupEl && !popupEl.contains(e.target)) closePopup();
}, true);
function showPopup(anchor, build) {
  closePopup();
  popupEl = document.createElement("div"); popupEl.className = "blockPopup";
  document.body.appendChild(popupEl);
  build(popupEl);
  const r = anchor.getBoundingClientRect(), w = popupEl.offsetWidth;
  popupEl.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  popupEl.style.top = (r.bottom + 8 + popupEl.offsetHeight > innerHeight
    ? r.top - popupEl.offsetHeight - 8 : r.bottom + 8) + "px";
  popupEl.querySelector("input")?.focus();
  popupEl.querySelector("input")?.select();
}
// One popup for every block type. Default: function. Badge and comment
// are the same popup with different options.
const BADGE_COLORS = [["#1e9bf0","#fff"],["#ffc400","#111"],["#ff0000","#fff"],
  ["#424242","#fff"],["#607d8b","#fff"],["#2e7d32","#fff"],["#6a1b9a","#fff"],["#ef6c00","#fff"]];
function openBlockPopup(pin, ri, ci, block, anchor, startType) {
  let type = startType || (block?.badge ? "badge" : block?.comment ? "comment" : "function");
  let cat = block?.cat || state.sets[selectedSet]?.name || "Default";
  let dashed = block?.kind === "r";
  let badgeColor = block?.bg ? [block.bg, block.fg || "#fff"] : BADGE_COLORS[0];
  showPopup(anchor, pop => {
    const types = document.createElement("div"); types.className = "popTypes";
    for (const t of ["function", "badge", "comment"]) {
      const b = document.createElement("button"); b.type = "button";
      b.className = "popType"; b.dataset.type = t;
      b.textContent = t[0].toUpperCase() + t.slice(1);
      b.addEventListener("click", () => { type = t; paint(); input.focus(); });
      types.appendChild(b);
    }
    const preview = document.createElement("div"); preview.className = "popPreview";
    const input = document.createElement("input");
    input.value = block?.label || block?.badge || block?.comment || "";
    const grid = document.createElement("div"); grid.className = "popGrid";
    for (const s of state.sets) {
      const b = document.createElement("button"); b.type = "button";
      b.className = "popSet"; b.dataset.name = s.name; b.textContent = s.name;
      b.style.background = s.bg; b.style.color = s.fg;
      b.addEventListener("click", () => { cat = s.name; paint(); input.focus(); });
      grid.appendChild(b);
    }
    const colorRow = document.createElement("div"); colorRow.className = "popGrid";
    for (const [bg, fg] of BADGE_COLORS) {
      const b = document.createElement("button"); b.type = "button";
      b.className = "popBadgeColor"; b.dataset.bg = bg; b.textContent = "A";
      b.style.background = bg; b.style.color = fg;
      b.addEventListener("click", () => { badgeColor = [bg, fg]; paint(); input.focus(); });
      colorRow.appendChild(b);
    }
    const styleRow = document.createElement("label"); styleRow.className = "popStyle";
    styleRow.innerHTML = `<input type="checkbox" ${dashed ? "checked" : ""}>
      <span class="dashIcon"></span>
      <span>Dashed border — remap function, hidden in No Remapping view</span>`;
    styleRow.querySelector("input").addEventListener("change", e => {
      dashed = e.target.checked; paint(); });
    const note = document.createElement("div"); note.className = "muted";
    const paint = () => {
      pop.querySelectorAll(".popType").forEach(el =>
        el.classList.toggle("on", el.dataset.type === type));
      pop.querySelectorAll(".popSet").forEach(el =>
        el.classList.toggle("on", el.dataset.name === cat));
      pop.querySelectorAll(".popBadgeColor").forEach(el =>
        el.classList.toggle("on", el.dataset.bg === badgeColor[0]));
      grid.style.display = type === "function" ? "" : "none";
      styleRow.style.display = type === "function" ? "" : "none";
      colorRow.style.display = type === "badge" ? "" : "none";
      note.textContent = type === "badge" ? "Circle at the beginning of the row."
        : type === "comment" ? "Longer text at the end of the row." : "";
      input.placeholder = type === "badge" ? "IO, A, 5V, P, G…"
        : type === "comment" ? "2.7-5.5V" : "label, e.g. T2CH3_";
      preview.className = "popPreview" + (type === "badge" ? " badgePrev" : "")
        + (type === "function" && dashed ? " remap" : "");
      if (type === "function") { const s = setOf(cat);
        preview.style.background = s.bg; preview.style.color = s.fg; }
      else if (type === "badge") {
        preview.style.background = badgeColor[0]; preview.style.color = badgeColor[1]; }
      else { preview.style.background = "#fff"; preview.style.color = "#555";
        preview.style.border = "1.5px solid #b0bec5"; }
      if (type !== "comment") preview.style.border = "";
      preview.textContent = input.value.trim() || type.toUpperCase();
    };
    const foot = document.createElement("div"); foot.className = "popFoot";
    const commit = next => {
      const label = input.value.trim();
      if (!label) { closePopup(); return; }
      const b = type === "badge" ? { badge: label, bg: badgeColor[0], fg: badgeColor[1] }
        : type === "comment" ? { comment: label }
        : { label, cat, kind: dashed ? "r" : undefined };
      const row = pin.rows[ri];
      if (ci < row.length) row[ci] = b;
      else if (type === "badge") {
        const at = row.findIndex(x => !x.badge);
        row.splice(at < 0 ? row.length : at, 0, b);
      } else if (type === "function") {
        const at = row.findIndex(x => x.comment);
        row.splice(at < 0 ? row.length : at, 0, b);
      } else row.push(b);
      // keep badge-first / comment-last whatever the conversion was
      const sorted = [...row.filter(x => x.badge),
                      ...row.filter(x => !x.badge && !x.comment),
                      ...row.filter(x => x.comment)];
      row.length = 0; row.push(...sorted);
      buildPins(); render();
      if (next && type === "function")
        openBlockPopup(pin, ri, row.length, null, anchor);
      else closePopup();
    };
    if (block) {
      const del = document.createElement("button"); del.type = "button";
      del.className = "popDel"; del.textContent = "Delete";
      del.addEventListener("click", () => {
        pin.rows[ri].splice(ci, 1); closePopup(); buildPins(); render(); });
      foot.appendChild(del);
    }
    const done = document.createElement("button"); done.type = "button";
    done.className = "popDone"; done.textContent = block ? "Done" : "Add";
    done.addEventListener("click", () => commit(!block));
    foot.appendChild(done);
    input.addEventListener("input", paint);
    input.addEventListener("keydown", e => {
      if (e.key === "Enter" || (e.key === " " && type === "function")) {
        e.preventDefault(); commit(true); }
      if (e.key === "Tab" && type === "function") { e.preventDefault();
        const names = state.sets.map(s => s.name);
        cat = names[(names.indexOf(cat) + (e.shiftKey ? -1 : 1) + names.length) % names.length];
        paint(); }
      if (e.key === "Escape") closePopup();
    });
    pop.append(types, preview, input, grid, colorRow, styleRow, note, foot);
    paint();
  });
}
function dropBlock(e, pin, ri, ci) {
  const d = JSON.parse(e.dataTransfer.getData("text/plain"));
  const from = state.pins.find(p => p.n === d.pin);
  if (!from) return;
  const [moved] = from.rows[d.ri].splice(d.ci, 1);
  if (!moved) return;
  const row = pin.rows[ri];
  row.splice(Math.min(ci, row.length), 0, moved);
  // badges only at the beginning, comment only at the end
  const sorted = [...row.filter(b => b.badge),
                  ...row.filter(b => !b.badge && !b.comment),
                  ...row.filter(b => b.comment)];
  row.length = 0; row.push(...sorted);
  buildPins(); render();
}
function buildPins() {
  normalizeState(state);
  const wrap = $("pinBuilder"); wrap.innerHTML = "";
  for (const pin of state.pins) {
    const card = document.createElement("div"); card.className = "pinCard";
    const head = document.createElement("div"); head.className = "pinHead";
    head.innerHTML = `<b>${pin.n}</b>`;
    card.appendChild(head);

    pin.rows.forEach((row, ri) => {
      const rowEl = document.createElement("div");
      rowEl.className = "fnRow";
      row.forEach((block, ci) => {
        const chip = document.createElement("span");
        chip.draggable = true;
        if (block.badge || block.comment) {
          chip.className = "fnChip " + (block.badge ? "badgeChip" : "commentChip");
          chip.title = block.badge ? "Badge (row beginning only) — click to edit"
                                   : "Comment (row end only) — click to edit";
          if (block.badge && block.bg) { chip.style.background = block.bg; chip.style.color = block.fg || "#fff"; }
          chip.innerHTML = `${block.badge || block.comment}<button type="button" title="Remove">×</button>`;
          chip.addEventListener("click", e => {
            if (e.target.tagName === "BUTTON") return;
            openBlockPopup(pin, ri, ci, block, chip);
          });
        } else if (block.spacer) {
          chip.className = "fnChip spacer"; chip.title = "Spacer — drag to move";
          chip.innerHTML = `<button type="button" title="Remove spacer">×</button>`;
        } else {
          const set = setOf(block.cat);
          chip.className = "fnChip" + (block.kind === "r" ? " remap" : "");
          chip.style.background = set.bg; chip.style.color = set.fg;
          chip.title = `${block.cat} — click to edit · drag to move`;
          chip.innerHTML = `${block.label}<button type="button" title="Remove">×</button>`;
          chip.addEventListener("click", e => {
            if (e.target.tagName === "BUTTON") return;
            openBlockPopup(pin, ri, ci, block, chip);
          });
        }
        chip.querySelector("button").addEventListener("click", () => {
          row.splice(ci, 1); buildPins(); render(); });
        chip.addEventListener("dragstart", e =>
          e.dataTransfer.setData("text/plain", JSON.stringify({ pin: pin.n, ri, ci })));
        chip.addEventListener("dragover", e => e.preventDefault());
        chip.addEventListener("drop", e => {
          e.preventDefault(); e.stopPropagation();
          dropBlock(e, pin, ri, ci);
        });
        rowEl.appendChild(chip);
      });
      const tools = document.createElement("span"); tools.className = "rowTools";
      const mk = (label, title, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = label; b.title = title;
        b.addEventListener("click", () => fn(b)); tools.appendChild(b);
      };
      mk("+ badge", "Add badge at the beginning of this row", btn =>
        openTextPopup("Badge (IO, A, 5V, P, G…)", "", btn, v => {
          const at = row.findIndex(b => !b.badge);
          row.splice(at < 0 ? row.length : at, 0, { badge: v });
        }));
      mk("+ function", "Add block: function (default), badge or comment", btn =>
        openBlockPopup(pin, ri, row.length, null, btn));
      mk("␣", "Add spacer (holds one block slot)", () => {
        const at = row.findIndex(b => b.comment);
        row.splice(at < 0 ? row.length : at, 0, { spacer:true });
        buildPins(); render(); });
      mk("+ comment", "Add comment at the end of this row", btn =>
        openBlockPopup(pin, ri, row.length, null, btn, "comment"));
      mk("↵", "Break: new row below", () => {
        pin.rows.splice(ri + 1, 0, []); buildPins(); render(); });
      rowEl.addEventListener("dragover", e => e.preventDefault());
      rowEl.addEventListener("drop", e => { e.preventDefault(); dropBlock(e, pin, ri, row.length); });
      rowEl.appendChild(tools);
      card.appendChild(rowEl);
    });
    wrap.appendChild(card);
  }
}

/* ---------- Annotations ---------- */
function buildAnnotations() {
  state.annotations = state.annotations || [];
  const wrap = $("annotationRows"); wrap.innerHTML = "";
  state.annotations.forEach((ann, i) => {
    const row = document.createElement("div"); row.className = "row";
    row.innerHTML = `<label>Type <select data-k="type">
        <option value="crystal">Crystal</option></select></label>
      <label>From pin <input data-k="fromPin" type="number" min="1" style="width:70px"></label>
      <label>To pin <input data-k="toPin" type="number" min="1" style="width:70px"></label>
      <label>Label <input data-k="label" placeholder="4-25MHz"></label>
      <label>Color <input data-k="color" type="color" value="${ann.color || "#bbdefb"}"></label>
      <button type="button">Remove</button>`;
    row.querySelector('[data-k="type"]').value = ann.type;
    row.querySelector('[data-k="fromPin"]').value = ann.fromPin;
    row.querySelector('[data-k="toPin"]').value = ann.toPin;
    row.querySelector('[data-k="label"]').value = ann.label;
    row.addEventListener("input", e => {
      const k = e.target.dataset.k; if (!k) return;
      ann[k] = (k === "fromPin" || k === "toPin") ? +e.target.value : e.target.value;
      render();
    });
    row.querySelector("button").addEventListener("click", () => {
      state.annotations.splice(i, 1); buildAnnotations(); render(); });
    wrap.appendChild(row);
  });
}
$("addAnnotation").addEventListener("click", () => {
  (state.annotations = state.annotations || [])
    .push({ type:"crystal", fromPin:1, toPin:2, label:"" });
  buildAnnotations(); render();
});

/* ---------- Editor sync ---------- */
function buildEditor() {
  $("part").value = state.part;
  $("pkg").value = state.pkg;
  $("marking").value = (state.marking || []).join(" / ");
  $("logo").value = state.logo || "";
  $("spec").value = state.spec || "";
  $("showFootprint").checked = state.showFootprint !== false;
  $("showLegend").checked = state.showLegend !== false;
  $("showNoRemapBadge").checked = state.showNoRemapBadge !== false;
  $("chipW").value = state.style?.chipW || 132;
  $("chipH").value = state.style?.chipH || 54;
  syncCustomPkg();
  buildSets(); buildPins(); buildAnnotations(); render();
}
function load(newState) {
  state = normalizeState(structuredClone(newState));
  view = state.view || "full";
  $("viewFull").classList.toggle("on", view === "full");
  $("viewNoRemap").classList.toggle("on", view !== "full");
  buildEditor();
}
function resizePins(count) {
  while (state.pins.length < count)
    state.pins.push({ n: state.pins.length + 1, rows: [[]] });
  state.pins = state.pins.slice(0, count);
  state.pins.forEach((p, i) => p.n = i + 1);
}
function syncCustomPkg() {
  const custom = state.pkg === "Custom";
  $("customPkg").hidden = !custom;
  if (custom) {
    state.pkgCustom = state.pkgCustom ||
      { pins: state.pins.length, bodyW: 3.9, bodyL: 5.0, span: 6.0, pitch: 1.27, lead: 0.45 };
    $("cpPins").value = state.pkgCustom.pins;
    $("cpBodyW").value = state.pkgCustom.bodyW;
    $("cpBodyL").value = state.pkgCustom.bodyL;
    $("cpSpan").value = state.pkgCustom.span;
    $("cpPitch").value = state.pkgCustom.pitch;
    $("cpLead").value = state.pkgCustom.lead;
  }
}

/* ---------- Controls ---------- */
for (const p of PACKAGES) $("pkg").add(new Option(`${p.id} (${p.pins} pins)`, p.id));
$("pkg").add(new Option("Custom…", "Custom"));
CATALOGUE.forEach(c => {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = c.part;
  b.addEventListener("click", () => load(c));
  $("examples").appendChild(b);
});
$("part").addEventListener("input", e => { state.part = e.target.value; render(); });
$("marking").addEventListener("input", e => {
  state.marking = e.target.value.split("/").map(s => s.trim()).filter(Boolean); render(); });
$("logo").addEventListener("input", e => { state.logo = e.target.value; render(); });
$("spec").addEventListener("input", e => { state.spec = e.target.value; render(); });
$("pkg").addEventListener("change", e => {
  state.pkg = e.target.value;
  if (state.pkg !== "Custom") resizePins(pkgById(state.pkg).pins);
  syncCustomPkg(); buildPins(); render();
});
for (const [id, key] of [["cpPins","pins"],["cpBodyW","bodyW"],["cpBodyL","bodyL"],
                         ["cpSpan","span"],["cpPitch","pitch"],["cpLead","lead"]])
  $(id).addEventListener("input", e => {
    state.pkgCustom[key] = +e.target.value || 0;
    if (key === "pins" && state.pkgCustom.pins >= 2) { resizePins(state.pkgCustom.pins); buildPins(); }
    render();
  });
$("viewFull").addEventListener("click", () => load({ ...state, view:"full" }));
$("viewNoRemap").addEventListener("click", () => load({ ...state, view:"no-remap" }));
$("query").addEventListener("input", e => { query = e.target.value; render(); });
for (const [id, key] of [["chipW","chipW"],["chipH","chipH"]])
  $(id).addEventListener("input", e => {
    (state.style = state.style || {})[key] = +e.target.value || undefined; render(); });
$("showFootprint").addEventListener("change", e => { state.showFootprint = e.target.checked; render(); });
$("showLegend").addEventListener("change", e => { state.showLegend = e.target.checked; render(); });
$("showNoRemapBadge").addEventListener("change", e => { state.showNoRemapBadge = e.target.checked; render(); });

const download = (name, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const svgText = () => renderSVG(state, { view });
$("dlSvg").addEventListener("click", async () =>
  download(`${state.part}_pinout.svg`, new Blob([svgText()], {type:"image/svg+xml"})));
$("dlJson").addEventListener("click", () =>
  download(`${state.part}.pinout.json`,
    new Blob([JSON.stringify({ ...state, view }, null, 2)], {type:"application/json"})));
$("dlPng").addEventListener("click", async () => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.width * 2; c.height = img.height * 2;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => download(`${state.part}_pinout.png`, b), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText());
});
$("copyLink").addEventListener("click", async () => {
  await navigator.clipboard.writeText(location.href);
  $("status").textContent = "Editor link copied — it opens this exact pinout, editable.";
});
$("copyMd").addEventListener("click", async () => {
  await navigator.clipboard.writeText(
    `[![${state.part} pinout](${state.part}_pinout.svg)](${location.href})`);
  $("status").textContent = "Markdown copied — download the SVG next to your README; clicking it opens the editor.";
});
/* ---------- Splitter: click-and-drag only ---------- */
{
  const main = document.querySelector("main"), sp = $("splitter");
  const saved = localStorage.getItem("panelW");
  if (saved) main.style.setProperty("--panelW", saved + "px");
  let dragging = false;
  sp.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    dragging = true;
    sp.classList.add("drag"); sp.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  sp.addEventListener("pointermove", e => {
    if (!dragging || !(e.buttons & 1)) return; // hover never moves it
    const w = Math.min(1000, Math.max(320, innerWidth - e.clientX - 18));
    main.style.setProperty("--panelW", w + "px");
    localStorage.setItem("panelW", w);
  });
  const end = () => { dragging = false; sp.classList.remove("drag"); };
  sp.addEventListener("pointerup", end);
  sp.addEventListener("pointercancel", end);
  sp.addEventListener("lostpointercapture", end);
}

(async () => {
  if (location.hash.length > 4) {
    try { load(await decodeState(location.hash)); return; }
    catch { $("status").textContent = "That link looks incomplete — showing the catalogue instead."; }
  }
  load(GENERIC_EXAMPLE); // default: generic example, no specific part
})();

// Accordion: opening a step auto-collapses the others.
document.querySelectorAll("details.step").forEach(step => {
  step.addEventListener("toggle", () => {
    if (!step.open) return;
    document.querySelectorAll("details.step").forEach(other => {
      if (other !== step) other.open = false;
    });
  });
});
