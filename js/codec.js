// Falstad-style URL sharing, no persistence — the link is the file.
// p2: compact tuple schema -> deflate-raw -> base64url (no padding).
// p1 (plain JSON) and p0 (uncompressed) links still decode.
import { DEFAULT_SETS, normalizeState } from "./data.js";

const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64url = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
const pipe = async (bytes, stream) =>
  new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
const trim = a => { while (a.length && (a[a.length-1] == null || a[a.length-1] === "")) a.pop(); return a; };

// Compact packing: tuples instead of objects, set names -> indices,
// default function sets omitted entirely, trailing defaults trimmed.
export function pack(state) {
  const sets = state.sets?.length ? state.sets : DEFAULT_SETS;
  const isDefaultSets = JSON.stringify(sets) === JSON.stringify(DEFAULT_SETS);
  const idx = name => Math.max(0, sets.findIndex(s => s.name === name));
  return [
    state.part, state.pkg, state.marking || [], state.logo || "", state.spec || "",
    state.view === "no-remap" ? 1 : 0,
    state.style ? [state.style.chipW || 0, state.style.chipH || 0] : 0,
    (state.showFootprint === false ? 1 : 0) | (state.showLegend === false ? 2 : 0),
    isDefaultSets ? 0 : sets.map(s => [s.name, s.bg.replace("#",""), s.fg.replace("#","")]),
    state.pkgCustom ? [state.pkgCustom.pins, state.pkgCustom.bodyW, state.pkgCustom.bodyL,
                       state.pkgCustom.span, state.pkgCustom.pitch, state.pkgCustom.lead] : 0,
    (state.annotations || []).map(a =>
      trim([a.type, a.fromPin, a.toPin, a.label, a.color || ""])),
    normalizeState(state).pins.map(pin => trim([
      (pin.badges || []).join(" "), pin.note || "", pin.leadLine || 0,
      pin.rows.map(row => row.map(b => b.spacer ? 0 :
        trim([b.label, idx(b.cat), b.kind === "r" ? 1 : 0]))),
    ])),
  ];
}
export function unpack(a) {
  const sets = a[8] ? a[8].map(([name,bg,fg]) => ({ name, bg:"#"+bg, fg:"#"+fg }))
                     : structuredClone(DEFAULT_SETS);
  return {
    part:a[0], pkg:a[1], marking:a[2], logo:a[3], spec:a[4],
    view: a[5] ? "no-remap" : "full",
    style: a[6] ? { chipW:a[6][0] || undefined, chipH:a[6][1] || undefined } : undefined,
    showFootprint: !(a[7] & 1), showLegend: !(a[7] & 2), sets,
    pkgCustom: a[9] ? { pins:a[9][0], bodyW:a[9][1], bodyL:a[9][2],
                        span:a[9][3], pitch:a[9][4], lead:a[9][5] } : undefined,
    annotations: (a[10] || []).map(([type,fromPin,toPin,label,color]) =>
      ({ type, fromPin, toPin, label, color: color || undefined })),
    pins: a[11].map((pin, i) => ({
      n: i + 1,
      badges: pin[0] ? pin[0].split(" ") : [],
      note: pin[1] || undefined, leadLine: pin[2] || 0,
      // rows of blocks; a legacy pad entry [name, fns] also lands here and
      // is converted by normalizeState in the app/renderer.
      ...(typeof pin[3]?.[0]?.[0] === "string" && Array.isArray(pin[3][0][1])
        ? { pads: pin[3].map(([name, fns]) => ({ name,
            fns: fns.map(([label, si, r, col, line]) => ({
              label, cat: sets[si]?.name || "Default",
              kind: r ? "r" : undefined, col: col || 0, line: line || 0 })) })) }
        : { rows: (pin[3] || [[]]).map(row => row.map(b => b === 0 ? { spacer:true } : {
            label: b[0], cat: sets[b[1]]?.name || "Default",
            kind: b[2] ? "r" : undefined })) }),
    })),
  };
}

export async function encodeState(state) {
  const json = new TextEncoder().encode(JSON.stringify(pack(state)));
  if (typeof CompressionStream !== "undefined") {
    const packed = await pipe(json, new CompressionStream("deflate-raw"));
    return "p2." + b64url(packed);
  }
  return "p0." + b64url(json);
}
export async function decodeState(fragment) {
  const m = /^#?(p[012])\.([A-Za-z0-9\-_]+)$/.exec(fragment.trim());
  if (!m) throw new Error("not a pinout link");
  const bytes = unb64url(m[2]);
  const raw = m[1] === "p0" ? bytes
    : await pipe(bytes, new DecompressionStream("deflate-raw"));
  const data = JSON.parse(new TextDecoder().decode(raw));
  const state = Array.isArray(data) ? unpack(data) : data; // p2 tuple vs p1 object
  if (!state || !Array.isArray(state.pins) || !state.part) throw new Error("bad pinout data");
  return state;
}
