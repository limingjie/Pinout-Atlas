// Pinout Atlas brand (B2, 2026-12-22): I = resistor, O = round QFN chip
// with leads on all 4 sides, N/U tight so side leads nearly touch them.
// One geometry for nav wordmark, chart title-row brand and favicon O chip.
export const BRAND_BLUE = "#1e9bf0";
const f = n => (+n).toFixed(1);

export function chipGroup(cx, cy, r, { ink = "#111820", blue = BRAND_BLUE, hole = "#ffffff", plScale = 0.42 } = {}) {
  const pw = Math.max(1.8, r * 0.20), pl = r * plScale, out = [];
  for (const o of [-0.52, 0, 0.52]) {
    out.push(`<rect x="${f(cx + o * r - pw / 2)}" y="${f(cy - r - pl + 2)}" width="${f(pw)}" height="${f(pl)}" rx="${f(pw / 2)}" fill="${ink}"/>`);
    out.push(`<rect x="${f(cx + o * r - pw / 2)}" y="${f(cy + r - 2)}" width="${f(pw)}" height="${f(pl)}" rx="${f(pw / 2)}" fill="${ink}"/>`);
    out.push(`<rect x="${f(cx - r - pl + 2)}" y="${f(cy + o * r - pw / 2)}" width="${f(pl)}" height="${f(pw)}" rx="${f(pw / 2)}" fill="${ink}"/>`);
    out.push(`<rect x="${f(cx + r - 2)}" y="${f(cy + o * r - pw / 2)}" width="${f(pl)}" height="${f(pw)}" rx="${f(pw / 2)}" fill="${ink}"/>`);
  }
  out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${blue}"/>`);
  out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.46)}" fill="${hole}"/>`);
  out.push(`<circle cx="${f(cx - r * 0.58)}" cy="${f(cy - r * 0.58)}" r="${f(Math.max(1, r * 0.15))}" fill="#ffffff"/>`);
  return out.join("");
}

// Approx bold-sans glyph advances (em) — wordmark only, letters placed
// individually so the resistor/chip slots are exact.
const ADV = { P: .66, N: .76, U: .76, T: .66, A: .72, t: .36, l: .28, a: .60, s: .55 };
// Sum of advances + chip slot = 7.13em; reserve 7.32em so the final
// "s" is never cropped by font-metric differences (nav viewBox was
// 7.10em + 2px offset, clipping the s by ~1.5px at 22px).
export const BRAND_W_EM = 7.32;
export const brandWidth = fs => fs * BRAND_W_EM;

export function brandGroup(x, base, fs, { ink = "#111820", blue = BRAND_BLUE, hole = "#ffffff" } = {}) {
  const cap = fs * 0.716, out = [];
  let cx = x;
  const text = (s, col) => {
    out.push(`<text x="${f(cx)}" y="${f(base)}" font-size="${f(fs)}" font-weight="700" fill="${col}">${s}</text>`);
    cx += ADV[s] * fs;
  };
  text("P", ink);
  { // I = resistor zigzag
    const w = 0.54 * fs, c = cx + w / 2, top = base - cap;
    const y0 = top + cap * 0.14, y1 = base - cap * 0.14, amp = w * 0.38;
    const pts = [[c, top], [c, y0]];
    for (let i = 0; i < 4; i++) pts.push([c + (i % 2 ? -amp : amp), y0 + (y1 - y0) * (i + 0.5) / 4]);
    pts.push([c, y1], [c, base]);
    out.push(`<polyline points="${pts.map(p => p.map(f).join(",")).join(" ")}" fill="none" stroke="${blue}" stroke-width="${f(Math.max(1.6, fs * 0.095))}" stroke-linejoin="round" stroke-linecap="round"/>`);
    cx += w + fs * 0.02;
  }
  text("N", ink);
  { // O = enlarged round chip (diameter ~cap height), 4-side leads, tight kerning
    const r = cap * 0.52, pl = r * 0.34, w = 2 * r + 2 * pl - fs * 0.06; // enlarged O, leads nearly touch N/U
    out.push(chipGroup(cx + w / 2, base - cap / 2, r, { ink, blue, hole, plScale: 0.34 }));
    cx += w;
  }
  text("U", ink); text("T", ink);
  cx += fs * 0.28;
  for (const ch of "Atlas") text(ch, blue);
  return `<g data-brand-mark="1">${out.join("")}</g>`;
}
