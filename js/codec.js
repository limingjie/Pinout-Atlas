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
  const libIdx = sets.map(s => DEFAULT_SETS.findIndex(d =>
    d.name === s.name && d.bg === s.bg && d.fg === s.fg));
  const isLibrarySubset = libIdx.every(i => i >= 0);
  const ascending = libIdx.every((v, i) => i === 0 || v > libIdx[i - 1]);
  const libMask = ascending ? -libIdx.reduce((m, i) => m | (1 << i), 0) : null;
  const idx = name => Math.max(0, sets.findIndex(s => s.name === name));
  return [
    state.part, state.pkg, state.marking || [], state.logo || "", state.spec || "",
    state.view === "no-remap" ? 1 : 0,
    // Style slot 16 = defaults version. v1 (2026-12-22): Title/Block/Spec bold by default, silkscreen normal
    // (slot 12 is the explicit effective mask, 0 = all regular), silkscreen
    // Mono + 90° CW, Title 100 / Block 36 / Spec 36, blocks 150x50.
    // Links without slot 16 keep the old defaults on decode (see unpack).
    state.style ? trim([state.style.chipW || 0, state.style.chipH || 0,
      state.style.leadColor || "", state.style.pkgColor || "", state.style.silkRot ?? 90, 0, state.style.titleFs || 0,
      state.style.blockFs || 0, state.style.specFs || 0, state.style.silkFs || 0,
      state.style.blockFont || "",
      [state.style.fonts?.title || "", state.style.fonts?.block || "",
       state.style.fonts?.spec || "", state.style.fonts?.silk || ""],
      ((state.style.bold?.title ?? true)?1:0)|((state.style.bold?.block ?? true)?2:0)|
      ((state.style.bold?.spec ?? true)?4:0)|((state.style.bold?.silk ?? false)?8:0),
      [state.style.showPkgName === false ? 1 : 0,
       state.style.footPos === "right" ? 1 : 0,
       {left:1,centre:0,right:2}[state.style.legendPos] || 0, state.style.showSpec === false ? 1 : 0],
      state.style.spacing || 0, state.style.footW || 0, 1]) : 0,
    (state.showFootprint === false ? 1 : 0) | (state.showLegend === false ? 2 : 0) | (state.showNoRemapBadge === false ? 4 : 0) /* bit 4 reserved: No Remapping badge removed 2026-12-22, never reuse */ | (state.showGndPad === false ? 8 : 0) | (state.showPinBands === false ? 16 : 0) | (state.ep ? 32 : 0) | (state.showBrand === false ? 64 : 0), // bit 32: EP on (default off); bit 64: chart brand OFF (default on, incl. old links; stage-2 p3 will carry it natively)
    isDefaultSets ? 0 : libMask !== null && isLibrarySubset ? libMask : isLibrarySubset ? libIdx : sets.map(s => [s.name, s.bg.replace("#",""), s.fg.replace("#","")]),
    state.pkgCustom ? [state.pkgCustom.pins, state.pkgCustom.bodyW, state.pkgCustom.bodyL,
                       state.pkgCustom.span, state.pkgCustom.pitch, state.pkgCustom.lead,
                       ["SOIC","DIP","QFN","SOT"].indexOf(state.pkgCustom.type || "SOIC"),
                       (state.pkgCustom.auto || []).reduce((m,k) =>
                         m | (1 << ["bodyW","bodyL","span"].indexOf(k)), 0)] : 0,
    0, // slot 10: annotations, removed; kept for link compatibility
    normalizeState(state).pins.map(pin => pin.rows.map(row => [
      ...(row.lead ? ["L"] : []),
      ...row.map(b => b.badgeSpacer ? ["",-3] : b.spacer ? 0 : b.badge ? trim([b.badge, -1, b.cat ? idx(b.cat) : undefined])
        : b.comment ? [b.comment, -2]
        : trim([b.label, idx(b.cat), b.kind === "r" ? 1 : 0])),
    ])),
    state.pins.some(p => p.n !== state.pins.indexOf(p) + 1)
      ? state.pins.map(p => p.n) : 0,
  ];
}
export function unpack(a) {
  const sets = !a[8] ? structuredClone(DEFAULT_SETS)
    : typeof a[8] === "number"
      ? DEFAULT_SETS.filter((_, i) => (-a[8]) & (1 << i)).map(s => structuredClone(s))
    : typeof a[8][0] === "number"
      ? a[8].map(i => structuredClone(DEFAULT_SETS[i]))
      : a[8].map(([name,bg,fg]) => ({ name, bg:"#"+bg, fg:"#"+fg }));
  return {
    part:a[0], pkg:a[1], marking:a[2], logo:a[3], spec:a[4],
    view: a[5] ? "no-remap" : "full",
    // No slot 16 = link made before the 2026-12-22 defaults: pin the old
    // defaults explicitly so it renders exactly as before. Slot 16 = 1:
    // 0/absent means the new defaults; bold mask + silkRot are explicit.
    style: a[6] ? { chipW:a[6][0] || (a[6][16] ? undefined : 132),
      chipH:a[6][1] || (a[6][16] ? undefined : 54),
      leadColor:a[6][2] || undefined, pkgColor:a[6][3] || undefined,
      silkRot:a[6][16] ? (a[6][4] ?? 90) : (a[6][4] || 0),
      // legacy Text size % (slot 5) folds into the pt sizes (old bases)
      titleFs: a[6][5] ? Math.round((a[6][6] || 104) * a[6][5] / 100)
        : (a[6][6] || (a[6][16] ? undefined : 104)),
      blockFs: a[6][5] ? Math.round((a[6][7] || 40) * a[6][5] / 100)
        : (a[6][7] || (a[6][16] ? undefined : 40)),
      specFs: a[6][5] ? Math.round((a[6][8] || 38) * a[6][5] / 100)
        : (a[6][8] || (a[6][16] ? undefined : 38)),
      silkFs:a[6][9] || undefined, blockFont:a[6][10] || undefined,
      fonts: { title:a[6][11]?.[0]||undefined, block:a[6][11]?.[1]||undefined,
        spec:a[6][11]?.[2]||undefined,
        silk:a[6][11]?.[3] || (a[6][16] ? undefined : "Sans") },
      bold: { title:!!(a[6][12]&1), block:!!(a[6][12]&2),
        spec:!!(a[6][12]&4), silk:!!(a[6][12]&8) },
      showPkgName: a[6][13]?.[0] ? false : undefined,
      footPos: a[6][13]?.[1] ? "right" : undefined,
      legendPos: ["centre","left","right"][a[6][13]?.[2] || 0],
      spacing: a[6][14] || undefined, footW: a[6][15] || undefined,
      showSpec: a[6][13]?.[3] ? false : undefined } : undefined,
    showFootprint: !(a[7] & 1), showLegend: !(a[7] & 2), showNoRemapBadge: !(a[7] & 4), showGndPad: !(a[7] & 8), showPinBands: !(a[7] & 16), ep: !!(a[7] & 32), showBrand: !(a[7] & 64), sets,
    pkgCustom: a[9] ? { pins:a[9][0], bodyW:a[9][1], bodyL:a[9][2],
                        span:a[9][3], pitch:a[9][4], lead:a[9][5],
                        type:["SOIC","DIP","QFN","SOT"][a[9][6] || 0],
                        auto:["bodyW","bodyL","span"].filter((_,i) => (a[9][7] || 0) & (1 << i)) } : undefined,
    pins: a[11].map((pin, i) => {
      const pinNo = a[12] ? a[12][i] : i + 1;
      // current: pin = rows; legacy: [badges, note, leadLine, padsOrRows]
      const rowsData = Array.isArray(pin[0]) || pin[0] === "L" || !pin.length ? pin : pin[3];
      const legacy = rowsData !== pin
        ? { badges: pin[0] ? pin[0].split(" ") : [], note: pin[1] || undefined, leadLine: pin[2] || 0 }
        : {};
      if (typeof rowsData?.[0]?.[0] === "string" && Array.isArray(rowsData[0][1]?.[0]))
        return { n: pinNo, ...legacy, pads: rowsData.map(([name, fns]) => ({ name,
          fns: fns.map(([label, si, r, col, line]) => ({
            label, cat: sets[si]?.name || "Default",
            kind: r ? "r" : undefined, col: col || 0, line: line || 0 })) })) };
      return { n: pinNo, ...legacy, rows: (rowsData || [[]]).map(rowData => {
        const row = rowData.filter(b => b !== "L").map(b =>
          b === 0 ? { spacer:true }
          : b[1] === -3 ? { badgeSpacer:true }
          : b[1] === -1 ? { badge: b[0], cat: b[2] != null ? sets[b[2]]?.name : undefined }
          : b[1] === -2 ? { comment: b[0] }
          : { label: b[0], cat: sets[b[1]]?.name || "Default",
              kind: b[2] ? "r" : undefined });
        if (rowData[0] === "L") row.lead = true;
        return row;
      }) };
    }),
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
  if (!Array.isArray(data)) { // p1 predates 2026-12-22 defaults: pin old ones
    state.style = { chipW:132, chipH:54, silkRot:0, titleFs:104, blockFs:40,
      specFs:38, ...(state.style || {}) };
    state.style.fonts = { silk:"Sans", ...(state.style.fonts || {}) };
    state.style.bold = { title:false, block:false, spec:false, silk:false,
      ...(state.style.bold || {}) };
  }
  if (!state || !Array.isArray(state.pins) || !state.part) throw new Error("bad pinout data");
  return state;
}
