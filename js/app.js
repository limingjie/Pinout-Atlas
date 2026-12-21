import { PACKAGES, CATALOGUE, blankPart, pkgById, DEFAULT_SETS } from "./data.js";
import { renderSVG } from "./render.js";
import { encodeState, decodeState } from "./codec.js";

const $ = id => document.getElementById(id);
let state = structuredClone(CATALOGUE[0]);
let view = "full", query = "", linkTimer = null;

const tok = f => `${f.cat && f.cat !== "Default" ? f.cat + ":" : ""}${f.label}` +
  (f.kind === "r" && !f.label.endsWith("_") ? "*" : "");
const padsToText = pin => pin.pads.map(p => {
  const head = p.fns.find(f => f.label === p.name);
  const rest = p.fns.filter(f => f !== head).map(tok).join(" ");
  return `${head ? tok(head) : p.name} | ${rest}`.replace(/\|\s*$/, "|");
}).join("\n");
function textToPads(text) {
  return text.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const [namePart, fnPart = ""] = line.split("|").map(s => s.trim());
    const parse = t => {
      const remap = t.endsWith("*") || t.endsWith("_");
      const body = t.replace(/\*$/, "");
      const i = body.indexOf(":");
      return i > 0
        ? { label: body.slice(i+1), cat: body.slice(0,i), kind: remap ? "r" : undefined }
        : { label: body, cat: "Default", kind: remap ? "r" : undefined };
    };
    const head = parse(namePart.split(/\s+/)[0] || "");
    const name = head.label;
    const tokens = (fnPart || namePart.split(/\s+/).slice(1).join(" ")).split(/[\s,]+/).filter(Boolean);
    const fns = [head];
    for (const t of tokens) {
      const f = parse(t);
      if (f.label && f.label !== name) fns.push(f);
    }
    return { name, fns };
  });
}

function render() {
  $("chart").innerHTML = renderSVG(state, { view, query });
  const p = pkgById(state.pkg);
  $("pkgInfo").textContent = `${p.body} · span ${p.span} · pitch ${p.pitch} · lead ${p.lead}` +
    (p.aliases.length ? ` · aka ${p.aliases.join(", ")}` : "");
  clearTimeout(linkTimer);
  linkTimer = setTimeout(async () => {
    const frag = await encodeState({ ...state, view });
    history.replaceState(null, "", "#" + frag);
    $("status").textContent = `Share link ready (${frag.length} chars) — copy it from the address bar or the button. Nothing is stored on a server.`;
  }, 350);
}
function buildEditor() {
  $("part").value = state.part;
  $("pkg").value = state.pkg;
  $("marking").value = (state.marking || []).join(" / ");
  $("logo").value = state.logo || "";
  buildSets();
  $("spec").value = state.spec || "";
  $("showFootprint").checked = state.showFootprint !== false;
  $("showLegend").checked = state.showLegend !== false;
  $("chipW").value = state.style?.chipW || 132;
  $("chipH").value = state.style?.chipH || 54;
  buildAnnotations();
  const tb = $("pinTable").querySelector("tbody");
  tb.innerHTML = "";
  for (const pin of state.pins) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="pin">${pin.n}</td>
      <td style="width:110px"><input data-f="badges" value="${(pin.badges||[]).join(" ")}"></td>
      <td><textarea data-f="pads" rows="${pin.pads.length}">${padsToText(pin)}</textarea></td>
      <td style="width:110px"><input data-f="note" value="${pin.note||""}" placeholder="2.7-5.5V"></td>
      <td style="width:90px"><input data-f="pill" value="${pin.pill||""}" placeholder="SWIO"></td>
      <td style="width:64px"><input data-f="leadLine" type="number" min="0" value="${pin.leadLine ?? 0}"></td>`;
    tr.querySelector('[data-f="badges"]').addEventListener("input", e => {
      pin.badges = e.target.value.split(/[\s,]+/).filter(Boolean); render();
    });
    tr.querySelector('[data-f="pads"]').addEventListener("input", e => {
      const keep = pin.pads;
      pin.pads = textToPads(e.target.value);
      if (!pin.pads.length) pin.pads = keep;
      render();
    });
    tr.querySelector('[data-f="note"]').addEventListener("input", e => {
      pin.note = e.target.value || undefined; render();
    });
    tr.querySelector('[data-f="pill"]').addEventListener("input", e => {
      pin.pill = e.target.value || undefined; render();
    });
    tr.querySelector('[data-f="leadLine"]').addEventListener("input", e => {
      pin.leadLine = +e.target.value || 0; render();
    });
    tb.appendChild(tr);
  }
  render();
}
function load(newState) {
  state = structuredClone(newState);
  view = state.view || "full";
  for (const [id, key] of [["chipW","chipW"],["chipH","chipH"]])
  $(id).addEventListener("input", e => {
    (state.style = state.style || {})[key] = +e.target.value || undefined; render();
  });
$("showFootprint").addEventListener("change", e => {
  state.showFootprint = e.target.checked; render();
});
$("showLegend").addEventListener("change", e => {
  state.showLegend = e.target.checked; render();
});
$("viewFull").classList.toggle("on", view === "full");
  $("viewNoRemap").classList.toggle("on", view !== "full");
  buildEditor();
}

// controls
for (const p of PACKAGES) {
  $("pkg").add(new Option(`${p.id} (${p.pins} pins)`, p.id));
  $("newPkg").add(new Option(`${p.id} — ${p.body}, pitch ${p.pitch}`, p.id));
}
CATALOGUE.forEach((c, i) => $("catalogue").add(new Option(`${c.part} · ${c.pkg}`, i)));
$("catalogue").addEventListener("change", e => load(CATALOGUE[+e.target.value]));
$("newBtn").addEventListener("click", () => load(blankPart($("newPkg").value)));
$("part").addEventListener("input", e => { state.part = e.target.value; render(); });
$("marking").addEventListener("input", e => {
  state.marking = e.target.value.split("/").map(s => s.trim()).filter(Boolean); render();
});
$("spec").addEventListener("input", e => { state.spec = e.target.value; render(); });
function buildAnnotations() {
  state.annotations = state.annotations || [];
  const wrap = $("annotationRows"); wrap.innerHTML = "";
  state.annotations.forEach((ann, i) => {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<label>Type <select data-k="type">
        <option value="crystal">Crystal</option></select></label>
      <label>From pin <input data-k="fromPin" type="number" min="1" style="width:80px"></label>
      <label>To pin <input data-k="toPin" type="number" min="1" style="width:80px"></label>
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
      state.annotations.splice(i, 1); buildAnnotations(); render();
    });
    wrap.appendChild(row);
  });
}
$("addAnnotation").addEventListener("click", () => {
  (state.annotations = state.annotations || [])
    .push({ type:"crystal", fromPin:1, toPin:2, label:"" });
  buildAnnotations(); render();
});
$("pkg").addEventListener("change", e => {
  const p = pkgById(e.target.value);
  state.pkg = p.id;
  while (state.pins.length < p.pins)
    state.pins.push({ n: state.pins.length + 1, badges: [], pads: [{ name:"", fns:[] }] });
  state.pins = state.pins.slice(0, p.pins);
  buildEditor();
});
for (const [id, key] of [["chipW","chipW"],["chipH","chipH"]])
  $(id).addEventListener("input", e => {
    (state.style = state.style || {})[key] = +e.target.value || undefined; render();
  });
$("showFootprint").addEventListener("change", e => {
  state.showFootprint = e.target.checked; render();
});
$("viewFull").addEventListener("click", () => load({ ...state, view:"full" }));
$("viewNoRemap").addEventListener("click", () => load({ ...state, view:"no-remap" }));
$("query").addEventListener("input", e => { query = e.target.value; render(); });

const download = (name, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
async function svgWithData() {
  const frag = await encodeState({ ...state, view });
  return renderSVG(state, { view }).replace("</svg>",
    `<metadata>${JSON.stringify({ pinoutAtlas: frag })}</metadata></svg>`);
}
$("dlSvg").addEventListener("click", async () =>
  download(`${state.part}_pinout.svg`, new Blob([await svgWithData()], {type:"image/svg+xml"})));
$("dlJson").addEventListener("click", () =>
  download(`${state.part}.pinout.json`,
    new Blob([JSON.stringify({ ...state, view }, null, 2)], {type:"application/json"})));
$("dlPng").addEventListener("click", async () => {
  const svg = await svgWithData();
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.width * 2; c.height = img.height * 2;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => download(`${state.part}_pinout.png`, b), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
});
$("copyLink").addEventListener("click", async () => {
  await navigator.clipboard.writeText(location.href);
  $("status").textContent = "Editor link copied — it opens this exact pinout, editable.";
});
$("copyMd").addEventListener("click", async () => {
  const md = `[![${state.part} pinout](${state.part}_pinout.svg)](${location.href})`;
  await navigator.clipboard.writeText(md);
  $("status").textContent = "Markdown copied — download the SVG next to your README; clicking it opens the editor. (Hosted embed URL comes with the edge renderer.)";
});
$("openFile").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  const text = await file.text();
  try {
    if (file.name.endsWith(".svg")) {
      const m = /"pinoutAtlas"\s*:\s*"(p[01]\.[^"]+)"/.exec(text);
      if (!m) throw new Error("no Pinout Atlas data in this SVG");
      load(await decodeState(m[1]));
    } else load(JSON.parse(text));
    $("status").textContent = `Opened ${file.name}`;
  } catch (err) { $("status").textContent = "Could not open file: " + err.message; }
});

function buildSets() {
  state.sets = state.sets?.length ? state.sets : structuredClone(DEFAULT_SETS);
  const wrap = $("setRows"); wrap.innerHTML = "";
  state.sets.forEach((set, i) => {
    const row = document.createElement("div"); row.className = "setRow";
    row.innerHTML = `<input type="text" value="${set.name}" aria-label="Set name">
      <input type="color" value="${set.bg}" title="Block color">
      <input type="color" value="${set.fg}" title="Text color">
      <button type="button">×</button>`;
    const [nameI, bgI, fgI] = row.querySelectorAll("input");
    nameI.addEventListener("input", () => {
      const old = set.name; set.name = nameI.value;
      for (const pin of state.pins) for (const pad of pin.pads)
        for (const f of pad.fns) if (f.cat === old) f.cat = set.name;
      render();
    });
    bgI.addEventListener("input", () => { set.bg = bgI.value; render(); });
    fgI.addEventListener("input", () => { set.fg = fgI.value; render(); });
    row.querySelector("button").addEventListener("click", () => {
      state.sets.splice(i, 1); buildSets(); render();
    });
    wrap.appendChild(row);
  });
}
$("addSet").addEventListener("click", () => {
  state.sets.push({ name:"NewSet", bg:"#607d8b", fg:"#ffffff" });
  buildSets(); render();
});
$("logo").addEventListener("input", e => { state.logo = e.target.value; render(); });

// draggable splitter between chart and panel
{
  const main = document.querySelector("main"), sp = $("splitter");
  const saved = localStorage.getItem("panelW");
  if (saved) main.style.setProperty("--panelW", saved + "px");
  sp.addEventListener("pointerdown", e => {
    sp.classList.add("drag"); sp.setPointerCapture(e.pointerId);
    const move = ev => {
      const w = Math.min(900, Math.max(320, innerWidth - ev.clientX - 18));
      main.style.setProperty("--panelW", w + "px");
      localStorage.setItem("panelW", w);
    };
    const up = () => { sp.classList.remove("drag");
      sp.removeEventListener("pointermove", move); sp.removeEventListener("pointerup", up); };
    sp.addEventListener("pointermove", move);
    sp.addEventListener("pointerup", up);
  });
}

// boot: shared link wins over catalogue
(async () => {
  if (location.hash.length > 4) {
    try { load(await decodeState(location.hash)); return; }
    catch { $("status").textContent = "That link looks incomplete — showing the catalogue instead."; }
  }
  load(CATALOGUE[0]);
})();
