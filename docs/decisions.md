# Pinout Atlas Decisions

Recorded 2026-12-21. Check this file before changing UI behavior.

## Chart
- Static vanilla-JS site, free for anybody. No author header, URL, or CC badge on charts.
- IC and title exactly centered, perfect mirror symmetry. Margin 48 units all sides.
- Every function is an equal-size block (default 132x54, user-adjustable). Legend blocks are the same size.
- No pill/pad/annotation concepts. SWIO is an ordinary function block. Pin 0 (exposed pad) shows `*`, toggleable.
- User defines function sets and colors; no assumed label coloring. Legend auto-built from used sets, excludes Ground/Reset.
- Definition order runs outward from IC. Badge columns: A/5V first, P/IO/G second.
- Badge reserve = max real badges on any pin. Empty reserve slots are layout space after existing badges, never auto-inserted spacer blocks, never before a badge.
- Badge spacer only where user explicitly adds it, only in an empty reserve slot; adding one never increases reserve or touches other pins. Removing one is blocked if it would make the row shorter than the longest badge run.
- Dashed block = remapping, hidden in No Remapping view. "No Remapping" badge top-right, toggleable.
- Pin bands plain gray, no stroke, toggleable, on by default.
- White chart area, no border, on gray page, top-aligned.
- Default lead Silver, package Black. Gold is an option, not default.
- Fonts: Sans default for all text except function blocks Mono. Title 104, Block 40, Spec 38, Silkscreen 0=auto pt.
- Footprint dimension drawing small, true proportion, mm + extension lines, never overlaps pinout, toggleable. Asymmetric packages: more-pins side at bottom.
- QFN: pin 14 aligns with pin 1 (pin 0 GND is different). Leaders pure 45 degrees + short horizontal + circled number column.

## Editor
- Chart left, editor right, draggable splitter (click-drag only, two short vertical lines), fits 14-inch laptop.
- Six steps: Part, Package, Function Sets, Pins, Display, Share. One accordion open at a time.
- Unified controls: section padding 8px all sides expanded or collapsed; every labeled control is `.field` (label on top, control full width); `.check` is the only exception. Do not append override blocks; edit the unified block. Prototype first before restructuring controls/layout.
- Title Case labels, US English (Color, Center).
- Units inside textbox: mm in custom-package fields, pt in font size. Rotate icon borderless inside marking textarea, vertically centered right.
- Custom package fields order: Pin Count, Lead Width, Pitch / Body Length, Body Width, With Leads. Symmetric pin counts only.
- Function-set chips and pin blocks same size in editor (80x22). Set popup same placement as block popup.
- Popup editors, not browser-built-in controls. Block popup: set dropdown left, text field right, type samples badge/badge-spacer/function/spacer/comment. Anchor rect captured before build.
- Pins: rows of blocks like a text editor; badge leads row, comment ends row; spacers visible dashed; duplicate on hover; caret after last block when clicking whitespace; typing opens popup pre-filled; Space inserts spacer; Enter confirms.
- Display Show order: Remapping Functions, "No Remapping" Badge, GND Pad, Pin Bands, Footprint Dimensions, Legend, Spec Strip. All positive, checked by default.
- Layout: Package Chart Left/Right, Legend+Spec Left/Center/Right, never same side. Labels and Bold buttons vertically centered, 32px font rows.
- Examples in header dropdown, standalone JSON in `examples/` + sorted `index.json`, JSON only. Original PNG/SVG in `reference/`. Default start is generic EXAMPLE.
- Share link `#p2.` is source of truth; no reopening JSON/SVG, no embedded SVG metadata. Refresh restores draft in same tab.
- Hosted embed endpoint tabled over cost; do not build without reopening.
- GitHub access restricted to Pinout-Atlas repo only, fine-grained token in Secure Vault.
