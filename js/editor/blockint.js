// Unified block interaction: drag placeholder + block drag
// machinery shared by pin blocks and function-set blocks
// (repo-structure Phase 2, split from app.js).
import { $ } from "../app.js";
import { closePopup, phoneView } from "./popups.js";
import { parseLabelRuns } from "../markup.js";

function clearDropMarks() {
  document.querySelectorAll(".dropTarget,.dropBefore,.dropAfter")
    .forEach(el => el.classList.remove("dropTarget", "dropBefore", "dropAfter"));
}
/* Live sortable placeholder, shared by pin blocks, badges and sets:
   the source hides, a dashed slot of the same size occupies the exact
   landing position and neighbours shift around it. Insertion uses
   the pre-drag slot grid (see movePlaceholder) — never
   elementFromPoint at release, which disagreed with the marks shown
   during the drag. */
export function makeDropPlaceholder(label, badge) {
  const ph = document.createElement("span");
  ph.className = "dropPlaceholder" + (badge ? " badgePh" : "");
  ph.textContent = label;
  return ph;
}
export function movePlaceholder(ph, parent, items, x, y, endAnchor) {
  // Native-math sensitivity (2026-12-22 root cause): insertion is
  // computed against the PRE-DRAG slot grid, captured before the
  // placeholder enters a container, never against neighbours the
  // placeholder has already shifted. Same-row thresholds are the
  // midpoints between original slots, so one swap takes half a pitch
  // (42px for 80px blocks, 15px for badges) — the old live-centre
  // math needed a full 84px pitch and showed no feedback meanwhile.
  // Entering a different row/container uses item centres (native
  // half-chip: left half = before, right half = after), still on
  // captured centres so it cannot oscillate as neighbours shift.
  if (!ph._dragSource) {
    const r = ph.getBoundingClientRect();
    ph._dragSource = { parent: ph.parentNode,
      cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }
  if (ph._grid?.parent !== parent) {
    const rows = [];
    for (const el of items) {
      const r = el.getBoundingClientRect();
      const row = rows.find(q => Math.abs(q.top - r.top) < 4);
      const item = { el, cx: r.left + r.width / 2, w: r.width };
      if (row) row.items.push(item);
      else rows.push({ top: r.top, cy: r.top + r.height / 2, items: [item] });
    }
    ph._grid = { parent, rows };
  }
  const rows = ph._grid.rows;
  let before = null;
  if (rows.length) {
    let ri = 0, best = 1e9;
    rows.forEach((row, i) => {
      const d = Math.abs(y - row.cy);
      if (d < best) { best = d; ri = i; }
    });
    const src = ph._dragSource;
    const sameRow = parent === src.parent &&
      Math.abs(rows[ri].cy - src.cy) < 4;
    const hit = rows[ri].items.find(q => {
      const half = q.w / 2 + 2; // half pitch (block + 4px gap)
      const threshold = !sameRow ? q.cx
        : q.cx + (q.cx < src.cx ? half : -half);
      return x < threshold;
    });
    before = hit ? hit.el : (rows[ri + 1]?.items[0]?.el || null);
  }
  if (before) {
    if (ph.parentNode !== parent || ph.nextSibling !== before)
      parent.insertBefore(ph, before);
  } else {
    const anchor = endAnchor?.parentNode === parent ? endAnchor : null;
    if (ph.parentNode !== parent || ph.nextSibling !== anchor)
      parent.insertBefore(ph, anchor);
  }
}
export function placeholderCovered(ph, ghostRect) {
  if (!ghostRect) return;
  const r = ph.getBoundingClientRect();
  const overlap =
    Math.max(0, Math.min(r.right, ghostRect.right) - Math.max(r.left, ghostRect.left)) *
    Math.max(0, Math.min(r.bottom, ghostRect.bottom) - Math.max(r.top, ghostRect.top));
  // Ghost mostly over its slot: hide the dashed outline so it cannot
  // peek out behind the chip and look like a stray dashed box.
  ph.classList.toggle("covered", overlap > 0.2 * r.width * r.height);
}
const LOCK_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
export function attachBlockInteraction(el, { badge = false, canRemove = true,
    locked = false, lockTip = "",
    edit, duplicate, remove, drop, dragOver, dragStart, dragCancel } = {}) {
  el.classList.add("blkInteract", badge ? "badgeEars" : "stripBlock");
  if (!canRemove && !locked) el.classList.add("noRemove");
  if (locked) el.classList.add("locked");
  for (const [cls, glyph] of [["dup", "⧉"], ["del", "×"]]) {
    const z = document.createElement("span");
    z.className = "blkZone " + cls;
    // In-use set: plain white lock outline (no emoji, no colour)
    // instead of x; the zone explains itself via the custom tooltip.
    if (cls === "del" && locked) { z.innerHTML = LOCK_SVG; z.dataset.tip = lockTip; }
    else z.textContent = glyph;
    z.setAttribute("aria-hidden", "true");
    el.appendChild(z);
  }
  const zoneOf = e => {
    // Phone: the ears are hidden and every action lives in the
    // popup (mobile bundle, Mingjie 2026-12-24) — a tap anywhere
    // on the block is an edit tap, never a positional duplicate /
    // remove. Drag (the >=4px path below) is unaffected.
    if (phoneView()) return "center";
    const zoneEl = e.target.closest?.(".blkZone");
    if (badge) return zoneEl ? (zoneEl.classList.contains("dup") ? "dup" : "del") : "center";
    const r = el.getBoundingClientRect(), x = e.clientX - r.left;
    if (x < 18) return "dup";
    if (x > r.width - 18) return locked ? "lock" : canRemove ? "del" : "center";
    return "center";
  };
  let press = null;
  const cleanup = () => {
    if (press?.onBlur) removeEventListener("blur", press.onBlur);
    if (press?.onKey) removeEventListener("keydown", press.onKey, true);
    press?.ghost?.remove();
    el.classList.remove("dragSource", "dragHidden");
    document.body.classList.remove("blockDragging");
    clearDropMarks();
    press = null;
  };
  el.addEventListener("pointerdown", e => {
    if (e.button !== 0 || press) return;
    const r = el.getBoundingClientRect();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, zone: zoneOf(e),
      dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height,
      active: false, ghost: null, cancelled: false, onBlur: null, onKey: null };
    // Window blur mid-drag can strand the ghost/placeholder if the
    // release happens outside the browser: cancel like Esc.
    press.onBlur = () => {
      if (!press) return;
      const wasActive = press.active;
      press.cancelled = true; cleanup();
      if (wasActive) dragCancel?.();
    };
    addEventListener("blur", press.onBlur);
    // Esc must cancel even when focus is not on the dragged block
    // (pointer capture does not guarantee keyboard focus).
    press.onKey = ev => {
      if (ev.key !== "Escape" || !press?.active) return;
      press.cancelled = true; cleanup(); dragCancel?.();
      ev.preventDefault(); ev.stopPropagation();
    };
    addEventListener("keydown", press.onKey, true);
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.focus?.({ preventScroll: true });
    e.preventDefault(); // no text selection / native drag; click handled on release
  });
  el.addEventListener("pointermove", e => {
    if (!press || e.pointerId !== press.id || press.cancelled) return;
    if (!press.active) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) return;
      press.active = true;
      closePopup();
      document.querySelectorAll(".blkGhost").forEach(g => g.remove());
      // Capture look before dragStart hides the source: ghost lives on
      // <body>, outside the scoped chip CSS (badge circle, spacer and
      // comment colours would otherwise be lost).
      const cs = getComputedStyle(el);
      const look = { borderRadius: cs.borderRadius, background: cs.backgroundColor,
        color: cs.color, border: cs.border, font: cs.font };
      dragStart?.();
      const ghost = el.cloneNode(true);
      ghost.classList.add("blkGhost");
      ghost.classList.remove("sel", "dragHidden", "dragSource");
      ghost.removeAttribute("id");
      Object.assign(ghost.style, look);
      ghost.style.width = press.w + "px"; ghost.style.height = press.h + "px";
      document.body.appendChild(ghost);
      press.ghost = ghost;
      el.classList.add("dragSource");
      document.body.classList.add("blockDragging");
    }
    press.ghost.style.left = (e.clientX - press.dx) + "px";
    press.ghost.style.top = (e.clientY - press.dy) + "px";
    // Insertion follows the GHOST centre, not the pointer: grabbing a
    // block near its left edge otherwise lets the ghost cover the next
    // chip while the pointer is still left of its centre, so the
    // placeholder never moves and the drop returns to the original.
    press.gx = e.clientX - press.dx + press.w / 2;
    press.gy = e.clientY - press.dy + press.h / 2;
    // Panel edge auto-scroll (native HTML5 drag had it; pointer drag
    // lost it, so off-screen pin rows were unreachable).
    { const panel = $("panel"), pr = panel?.getBoundingClientRect();
      if (pr && e.clientX >= pr.left && e.clientX <= pr.right) {
        if (e.clientY < pr.top + 48) panel.scrollTop -= 14;
        else if (e.clientY > pr.bottom - 48) panel.scrollTop += 14;
      } }
    dragOver?.(press.gx, press.gy, press.ghost.getBoundingClientRect());
  });
  const finish = (e, cancelled) => {
    if (!press || e.pointerId !== press.id) return;
    const was = press;
    cleanup();
    if (cancelled || was.cancelled) { if (was.active) dragCancel?.(); return; }
    if (!was.active) {
      if (was.zone === "dup") duplicate?.();
      else if (was.zone === "del" && !locked) remove?.();
      else if (was.zone === "lock") { /* in use: plain lock, no remove */ }
      else edit?.();
    } else drop?.(was.gx ?? e.clientX, was.gy ?? e.clientY);
  };
  el.addEventListener("pointerup", e => finish(e, false));
  el.addEventListener("pointercancel", e => finish(e, true));
  el.addEventListener("lostpointercapture", e => {
    if (press?.active) finish(e, true);
  });
  el.addEventListener("keydown", e => {
    if (e.key === "Escape" && press?.active) {
      press.cancelled = true; cleanup(); dragCancel?.();
      e.preventDefault(); e.stopPropagation();
    } else if (e.key === "Enter") {
      e.preventDefault(); e.stopPropagation(); edit?.();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
      e.preventDefault(); e.stopPropagation(); duplicate?.();
    } else if (e.key === "Delete" && (canRemove || locked)) {
      e.preventDefault(); e.stopPropagation();
      if (!locked) remove?.();
    }
  });
  // Pointer clicks are handled on pointerup above; only keyboard
  // activation (detail 0, e.g. Space on a <button> set block) edits here.
  el.addEventListener("click", e => { if (e.detail === 0) edit?.(); });
}
export function chipLabel(text) {
  const t = document.createElement("span");
  t.className = "chipLabel"; t.textContent = text;
  return t;
}
// Markup-aware sibling of chipLabel for the pin list's function /
// badge / comment chips (B42 §4.4): builds DOM nodes run by run —
// text nodes for run text (never innerHTML with user text), a
// <sub> for subscript runs, and ONE wrapper per maximal overline
// span (nested <sub>s inside it when both flags are set).
// The bar is a border-top on an inline-block wrapper, NOT CSS
// text-decoration: .chipLabel is overflow:hidden at line-height:1
// (css/style.css), and Chromium paints a CSS overline just above
// that 12px box, where the cage clips it — verified in isolation:
// text-decoration bars survive only on labels whose <sub> happens
// to grow the line box, while the border-top wrapper renders for
// every overline span, inside the chip, at a fixed offset. (The
// popup samples keep the design's text-decoration form via
// markupToHtml — their CSS context has no such cage.)
export function chipMarkupLabel(text) {
  const t = document.createElement("span");
  t.className = "chipLabel";
  const runs = parseLabelRuns(text);
  for (let i = 0; i < runs.length;) {
    const r = runs[i];
    if (r.over) {
      const w = document.createElement("span");
      w.style.display = "inline-block";
      w.style.borderTop = "1.5px solid currentColor";
      w.style.paddingTop = "0.5px";
      while (i < runs.length && runs[i].over) {
        const rr = runs[i++];
        if (rr.sub) {
          const sub = document.createElement("sub");
          sub.textContent = rr.t;
          w.appendChild(sub);
        } else w.appendChild(document.createTextNode(rr.t));
      }
      t.appendChild(w);
    } else if (r.sub) {
      const sub = document.createElement("sub");
      sub.textContent = r.t;
      t.appendChild(sub);
      i++;
    } else { t.appendChild(document.createTextNode(r.t)); i++; }
  }
  return t;
}

