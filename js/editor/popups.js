// Popup shell + menus: the one showPopup shell, the confirm
// dialog and the colour-zone menu (repo-structure Phase 2).
import { $, dotBg, redo, render, state, syncColorZones, undo } from "../app.js";
import { chipLabel } from "./blockint.js";

export function showConfirm({ title, body, confirmLabel, onConfirm, returnFocus }) {
  closePopup();
  const back = document.createElement("div"); back.className = "modalBack";
  const card = document.createElement("div"); card.className = "modalCard";
  card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true");
  const h = document.createElement("h3");
  h.textContent = title;
  card.setAttribute("aria-label", h.textContent);
  card.appendChild(h);
  for (const part of Array.isArray(body) ? body : [body]) {
    if (part == null) continue;
    if (typeof part !== "string") { card.appendChild(part); continue; }
    const note = document.createElement("p"); note.className = "modalNote";
    note.textContent = part;
    card.appendChild(note);
  }
  const btns = document.createElement("div"); btns.className = "modalBtns";
  const cancel = document.createElement("button"); cancel.type = "button";
  cancel.textContent = "Cancel";
  const ok = document.createElement("button"); ok.type = "button";
  ok.className = "primary"; ok.textContent = confirmLabel;
  btns.append(cancel, ok);
  card.appendChild(btns); back.appendChild(card);
  document.body.appendChild(back);
  const close = () => {
    back.remove(); removeEventListener("keydown", onKey, true);
    returnFocus?.focus({ preventScroll: true });
  };
  const onKey = e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  };
  addEventListener("keydown", onKey, true);
  back.addEventListener("pointerdown", e => { if (e.target === back) close(); });
  cancel.addEventListener("click", close);
  ok.addEventListener("click", () => { if (onConfirm) onConfirm(close); else close(); });
  cancel.focus(); // safe default
}
export let popupEl = null;
/* Phone view = the <=600px layout breakpoint, measured on the
   visual viewport (the same signal positionPopup centres on).
   The one check the mobile bundles key off — never a second
   breakpoint. */
export const phoneView = () =>
  (window.visualViewport?.width ?? innerWidth) <= 600;
export function closePopup() {
  if (!popupEl) return;
  const el = popupEl; popupEl = null;
  el._cleanups?.forEach(fn => fn()); el.remove();
  el._onClose?.();
}
document.addEventListener("pointerdown", e => {
  if (popupEl && !popupEl.contains(e.target)) {
    // A menu's own anchor toggles it: leave the popup for the
    // anchor's click handler instead of closing it here.
    if (popupEl._isAnchorTarget?.(e.target)) return;
    // Keep typed text: a block popup with text commits on outside
    // click instead of discarding it (Esc still cancels).
    if (popupEl._outsideCommit?.()) return;
    closePopup();
  }
}, true);
/* showPopup(anchor, build, opts): the one popup shell. opts (menus,
   bundle 4): cls extra class(es); menuKey identifies an open menu
   for toggle checks; align "left"/"right" instead of centred;
   gap overrides the shell's 8px anchor gap (a menu whose old
   hand-rolled geometry used a different gap keeps it exactly);
   liveAnchor keeps the real element as anchor (menus reposition /
   close on scroll, opts.scroll "move"|"close"); prep(pop) runs at
   every positionPopup (menu width / max-height); focus(pop)
   overrides the default first-input focus; onClose() runs after
   removal (aria-expanded reset); globalEsc closes on any Esc;
   isAnchorTarget(target) marks the anchor for toggle clicks. */
export function showPopup(anchor, build, opts = {}) {
  closePopup();
  popupEl = document.createElement("div"); popupEl.className = "blockPopup";
  if (opts.cls) popupEl.classList.add(...opts.cls.split(" "));
  popupEl._menuKey = opts.menuKey || null;
  popupEl._isAnchorTarget = opts.isAnchorTarget || null;
  popupEl._prep = opts.prep || null;
  popupEl._align = opts.align || null;
  popupEl._gap = opts.gap ?? null;
  popupEl._onClose = opts.onClose || null;
  popupEl._cleanups = [];
  if (opts.globalEsc) {
    const onKey = e => { if (e.key === "Escape") closePopup(); };
    document.addEventListener("keydown", onKey);
    popupEl._cleanups.push(() => document.removeEventListener("keydown", onKey));
  }
  if (opts.scroll) {
    const onScroll = e => {
      if (e.target === popupEl) return; // the menu's own scrolling
      if (opts.scroll === "close") closePopup(); else positionPopup();
    };
    document.addEventListener("scroll", onScroll, true);
    popupEl._cleanups.push(() =>
      document.removeEventListener("scroll", onScroll, true));
  }
  document.body.appendChild(popupEl);
  const rect = anchor?.getBoundingClientRect?.();
  popupEl._anchor = opts.liveAnchor ? anchor
    : rect ? { getBoundingClientRect: () => rect } : anchor;
  build(popupEl);
  positionPopup(); requestAnimationFrame(positionPopup);
  if (opts.focus) opts.focus(popupEl);
  else {
    popupEl.querySelector("input")?.focus();
    popupEl.querySelector("input")?.select();
  }
}
export function positionPopup() {
  if (!popupEl?._anchor || popupEl._anchor.isConnected === false) return;
  popupEl._prep?.(popupEl);
  // Menus (any popup with a menuKey) never exceed the viewport: cap
  // width/height to the viewport minus the shell's 8px margins and
  // scroll internally when capped. A prep-set max-height (theme)
  // smaller than the cap is kept. Non-menu popups are untouched, and
  // on a desktop viewport the caps are larger than every menu, so
  // desktop geometry is unchanged.
  if (popupEl._menuKey) {
    const capH = innerHeight - 16, curH = parseFloat(popupEl.style.maxHeight);
    popupEl.style.maxHeight =
      (Number.isFinite(curH) ? Math.min(curH, capH) : capH) + "px";
    popupEl.style.maxWidth = (innerWidth - 16) + "px";
    popupEl.style.overflowY = "auto";
  }
  const r = popupEl._anchor.getBoundingClientRect();
  // Narrow screens (<= 600px, the phone layout breakpoint): the
  // popup centres STRICTLY on the visual viewport — both axes —
  // instead of anchoring to its trigger (an anchored popup hugs an
  // edge, and any visual-viewport shift on a phone — iOS focus
  // zoom, pinch — cuts its far side). The box is first capped to
  // the visual viewport minus the shell's 8px margins; a popup
  // taller than that ends up top-anchored at the margin by the
  // centring math itself and scrolls internally. Above 600px the
  // anchored placement below is byte-for-byte the old behaviour.
  const vv = window.visualViewport;
  const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;
  if (vw <= 600) {
    const capH = vh - 16, curH = parseFloat(popupEl.style.maxHeight);
    popupEl.style.maxHeight =
      (Number.isFinite(curH) ? Math.min(curH, capH) : capH) + "px";
    popupEl.style.maxWidth = (vw - 16) + "px";
    popupEl.style.overflowY = "auto";
    const w = popupEl.offsetWidth, h = popupEl.offsetHeight;
    const vx = vv?.offsetLeft ?? 0, vy = vv?.offsetTop ?? 0;
    if (popupEl._menuKey === "navMenu") {
      // The nav menu overlay hangs off its own button: top right,
      // directly below the nav bar — never screen-centred
      // (Mingjie 2026-12-24). The anchor is live, so r is the
      // button's current rect; the horizontal clamp keeps the
      // panel inside the visual viewport.
      popupEl.style.left = Math.max(vx + 8, Math.min(
        r.right - w, vx + vw - w - 8)) + "px";
      popupEl.style.top = (r.bottom + (popupEl._gap ?? 8)) + "px";
      return;
    }
    // Software keyboard open (the visual viewport shrinks well
    // below the layout viewport): the popup rides to the TOP of
    // the visible region instead of centring, so it never sits
    // behind the keyboard (Mingjie 2026-12-24). Keyboard closed,
    // the centring below is the previous behaviour untouched.
    const kbOpen = !!vv && innerHeight - vh > 120;
    popupEl.style.left = (vx + Math.max(8, (vw - w) / 2)) + "px";
    popupEl.style.top = (vy + (kbOpen ? 8 : Math.max(8, (vh - h) / 2))) + "px";
    return;
  }
  const w = popupEl.offsetWidth, h = popupEl.offsetHeight;
  // centred on the clicked block (menus align an edge instead),
  // clamped into the viewport
  const rawLeft = popupEl._align === "left" ? r.left
    : popupEl._align === "right" ? r.right - w
    : r.left + r.width / 2 - w / 2;
  popupEl.style.left = Math.max(8, Math.min(
    rawLeft, innerWidth - w - 8)) + "px";
  const gap = popupEl._gap ?? 8;
  const below = r.bottom + gap;
  const chosenTop = below + h <= innerHeight - 8 ? below
    : Math.max(8, r.top - h - gap);
  // Final clamp: top stays inside [8, innerHeight - h - 8] whenever
  // the popup fits the viewport height at all (identical to the old
  // below/above results in that case); a taller popup pins to 8.
  popupEl.style.top = Math.max(8, Math.min(
    chosenTop, innerHeight - h - 8)) + "px";
}
addEventListener("resize", positionPopup);
// The visual viewport moves without a window resize when the
// phone keyboard opens/closes (and shifts under pinch zoom):
// re-anchor the open popup against the visible region.
window.visualViewport?.addEventListener("resize", positionPopup);
window.visualViewport?.addEventListener("scroll", positionPopup);
// One popup for every block type. Default: function. Badge and comment
// are the same popup with different options.
/* Hex text -> #rrggbb (the function sets' parseHex, sets.js,
   mirrored here: sets.js imports this module, so it cannot be
   shared the other way). */
function parseHex(v) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
  return "#" + h.toLowerCase();
}
export function openColorMenu(id, colors, key, def, label) {
  const btn = $(id);
  if (popupEl?._menuKey === "color:" + id) { closePopup(); return; }
  const cur = state.style?.[key] ?? def;
  showPopup(btn, pop => {
    pop.classList.add("colorPopup");
    pop.setAttribute("role", "listbox");
    pop.setAttribute("aria-label", label);
    const opts = [];
    const values = Object.values(colors);
    for (const [name, value] of Object.entries(colors)) {
      const o = document.createElement("div");
      o.className = "colorOption" + (value === cur ? " on" : "");
      o.setAttribute("role", "option"); o.tabIndex = -1;
      o.setAttribute("aria-selected", String(value === cur));
      o.innerHTML = `<span class="colorDot" style="background:${dotBg(value)}"></span>` +
        `<span class="colorName">${name}</span>` +
        (key === "markingColor" && value === null
          ? `<span class="colorHint">white, black on White</span>` : "") +
        `<span class="themeCheck">✓</span>`;
      o.addEventListener("click", () => pick(value));
      pop.appendChild(o); opts.push(o);
    }
    /* Custom…: the function sets' colour pattern (sets.js
       makeColorDropdown) — a native colour input + a hex field,
       applying live. Since C3 the state takes the picked #rrggbb
       itself; the picker seeds from the current paint when it is
       a hex, else from the zone's representative preset paint. */
    const seed = /^#[0-9a-f]{6}$/i.test(cur || "") ? cur
      : key === "markingColor" ? "#ffffff"
      : key === "pkgColor" ? "#111111" : "#d4a017";
    const custom = document.createElement("div");
    custom.className = "colorOption colorCustom";
    custom.innerHTML = `<span class="colorName">Custom…</span>` +
      `<input type="color" class="colorPicker" value="${seed}" aria-label="${label} custom colour">` +
      `<input class="hexInput" value="${seed.toUpperCase()}" aria-label="${label} custom hex" spellcheck="false">`;
    const picker = custom.querySelector(".colorPicker");
    const hex = custom.querySelector(".hexInput");
    const applyCustom = v => {
      state.style = { ...(state.style || {}), [key]: v };
      picker.value = v;
      if (document.activeElement !== hex) hex.value = v.toUpperCase();
      hex.classList.remove("invalid"); hex.removeAttribute("aria-invalid");
      opts.forEach((o, i) => {
        const on = values[i] === v;
        o.classList.toggle("on", on);
        o.setAttribute("aria-selected", String(on));
      });
      syncColorZones(); render();
    };
    picker.addEventListener("input", e => applyCustom(e.target.value));
    hex.addEventListener("input", () => {
      const v = parseHex(hex.value);
      hex.classList.toggle("invalid", !v);
      hex.setAttribute("aria-invalid", String(!v));
      if (v) applyCustom(v);
    });
    hex.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); hex.blur(); }
      if (e.key === "Escape") {
        const cv = state.style?.[key];
        hex.value = /^#[0-9a-f]{6}$/i.test(cv || "") ? cv.toUpperCase() : seed.toUpperCase();
        hex.blur();
      }
    });
    hex.addEventListener("pointerdown", e => e.stopPropagation());
    picker.addEventListener("pointerdown", e => e.stopPropagation());
    pop.appendChild(custom);
    function pick(value) {
      state.style = { ...(state.style || {}), [key]: value };
      closePopup(); syncColorZones(); render(); btn.focus();
    }
    pop.addEventListener("keydown", e => {
      const i = opts.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); closePopup(); btn.focus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)]?.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[Math.max(0, i - 1)]?.focus(); }
      else if (e.key === "Home") { e.preventDefault(); opts[0]?.focus(); }
      else if (e.key === "End") { e.preventDefault(); opts[opts.length - 1]?.focus(); }
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); if (i >= 0) pick(values[i]); }
    });
  }, {
    menuKey: "color:" + id, align: "left", liveAnchor: true,
    scroll: "close",
    isAnchorTarget: t => btn.contains(t),
    prep: pop => {
      const r = btn.getBoundingClientRect();
      pop.style.width = Math.max(r.width, 168) + "px";
    },
    onClose: () => btn.setAttribute("aria-expanded", "false"),
    focus: pop => (pop.querySelector(".colorOption.on") ||
      pop.querySelector(".colorOption"))?.focus(),
  });
  btn.setAttribute("aria-expanded", "true");
}

/* Custom tooltip only — native title is never used (it clips at the
   viewport edge and overlaps). Short labels only: nav icons, undo/redo,
   info icons, header switches, colour/type identity, and labels that
   are actually truncated (full text, nothing instructional). Block /
   set / cursor guidance lives in the section info-icon help.
   400ms delay so passing the mouse over the editor shows nothing. */
{
  const tip = $("tip"); let timer = null, anchor = null;
  const hide = () => { clearTimeout(timer); tip.hidden = true; anchor = null; };
  const truncatedText = el => {
    const cand = el.closest?.(".setChip,.fnChip,.themeOption,#navTitle,#navSpec");
    if (!cand) return null;
    const label = cand.querySelector(".chipLabel,.themeOptName") || cand;
    return label.scrollWidth > label.clientWidth + 1
      ? { el: cand, text: label.textContent.trim() } : null;
  };
  const show = (el, text) => {
    anchor = el; tip.textContent = text; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + "px";
    tip.style.top = (r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : r.top - h - 6) + "px";
  };
  /* No tooltip while a drag is in progress (Mingjie 2026-12-24:
     "the dragging tooltip is very annoying, remove it"). A tip armed
     by hovering a drag grip showed before the drag and stayed up for
     the whole drag; the grips no longer carry a tip at all, and this
     is the one suppression point for every drag kind: native drags
     (pin / gap rows) fire dragstart / dragend, and the pointer block
     drag marks itself with body.blockDragging, watched here. */
  let dragging = false;
  document.addEventListener("dragstart", () => { dragging = true; hide(); }, true);
  document.addEventListener("dragend", () => { dragging = false; }, true);
  document.addEventListener("drop", () => { dragging = false; }, true);
  new MutationObserver(() => {
    if (document.body.classList.contains("blockDragging")) hide();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  const arm = e => {
    if (dragging || document.body.classList.contains("blockDragging")) return;
    const tipped = e.target.closest?.("[data-tip]");
    const trunc = tipped ? null : truncatedText(e.target);
    const el = tipped || trunc?.el;
    if (!el || el === anchor) return;
    hide(); timer = setTimeout(() => show(el, tipped ? el.dataset.tip : trunc.text), 400);
  };
  document.addEventListener("mouseover", arm);
  document.addEventListener("focusin", arm);
  document.addEventListener("mouseout", e => { if (anchor && !anchor.contains(e.relatedTarget)) hide(); });
  document.addEventListener("focusout", hide);
  document.addEventListener("click", hide, true);
  document.addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
}

/* ---------- Pin header/socket + IC image ---------- */
/* Simplified header config (2026-12-23): the top row squeezes
   Type / Kind / Package (layout D) while the Header family is
   active; the config is a single Pins group — Custom adds a
   [1|2] x [N] count, fixed variants show Pitch + Lead Size only —
   with Numbering under Pins in both states and every other size
   derived from the pitch. Marking colour is greyed out and the
   marking field disabled: a header has no body to print on.
   The pin 1 marker is always shown (no option). */
