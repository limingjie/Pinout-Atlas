# Pinout Atlas Decisions

Recorded 2026-12-21, summary updated 2026-12-22. Check this file before changing UI behavior. The Chart/Editor summary is current; "More decisions" is full history, so later entries supersede earlier ones there.

## Chart
- Static vanilla-JS site, free for anybody. No author header, URL, or CC badge on charts.
- IC and title exactly centered, perfect mirror symmetry. Spacing defaults 50 pt (Legend to Spec 25 pt), side margins mirrored.
- Every function is an equal-size block (default 150x50 (2026-12-22), user-adjustable). Legend blocks are the same size.
- No pill/pad/annotation concepts. SWIO is an ordinary function block. Exposed pad is Pin 0 / GND (never `*`): QFN centre row, other packages bottom centre narrow band, dashed connector, circled 0 on the line. EP is a property of the existing package, never drawn in the footprint drawing.
- User defines function sets and colors; no assumed label coloring. Legend auto-built from used sets, excludes Ground/Reset.
- Definition order runs outward from IC. Badge columns: A/5V first, P/IO/G second.
- Badge reserve = max real badges on any pin. In the Pins editor badges live in a separate column of that width; empty slots are column space, not placeholder blocks.
- Dashed block = remapping, hidden in No Remapping view. No "No Remapping" badge on the chart (legend Remap chip only).
- Pin bands plain gray, no stroke, toggleable, on by default.
- White chart area, no border, on gray page, top-aligned.
- Default lead Silver, package Black. Gold is an option, not default.
- Fonts (2026-12-22): Title Sans 100 Bold, Block Mono 36 Bold, Spec Sans 36 Bold, Silkscreen Mono auto-size normal (not bold), rotation 90° CW.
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
- No Show section: Display starts at Layout, with A-switch toggles (38x26) on Package, Legend, Spec, and Pin Bands (Pinout block, plain colour, no bands background). Pins holds "Show Remapping Functions" (greyed when no remapping defined), "Show Exposed Pad (EP)" where EP is optional, and GND Pad where Pin 0 applies; Pin 0 row greys when disabled, data kept.
- Layout (pt): Package moves left/right with one button; Legend+Spec align Left/Center/Right beside it, vertically centred in the footer. Pinout label exactly centred.
- Examples in header dropdown, standalone JSON in `examples/` + sorted `index.json`, JSON only. Original PNG/SVG in `reference/`. Default start is generic EXAMPLE.
- Share link `#p2.` is source of truth; no reopening JSON/SVG, no embedded SVG metadata. Refresh restores draft in same tab.
- Hosted embed endpoint tabled over cost; do not build without reopening.
- GitHub access restricted to Pinout-Atlas repo only, fine-grained token in Secure Vault.

## More decisions (full history)
- Origin: automate hand-made WCH MCU pinout charts; read PNGs as reference, do not assimilate simplified SVG.
- Three-layer model discussed (silicon pads / package mapping / view); current site is package-pin based.
- Package library: type first, then variants incl. Custom last; natural numeric sort within type, types alphabetical; 50 packages; LQFP/TQFP/BGA held back until layouts exist.
- Custom package seeded from previous, auto body-size derivation, warning if body shorter than lead row, grayed extra pins kept when shrinking package and revived when growing.
- Asymmetric SOT: leads opposite pins 1 and 3, nothing opposite pin 2; pitch dimension is lead-centre to one pitch right (SOT-23-3 0.95 mm, SOT-89 1.5 mm, to the middle pin).
- DIP notch cut into body; DIP two-width leads in chosen lead color.
- Package name not drawn above IC in chart; still in footprint drawing and editor.
- Highlight search always in header, matches function name or set.
- Undo/redo buttons + Ctrl/⌘+Z, Ctrl/⌘+Shift+Z / Ctrl+Y.
- Compact default, Comfortable toggle. Pins ruled zebra table, mono pin-number gutter.
- Row cursor: typing opens popup pre-filled, nothing added until confirmed; Space inserts spacer directly; popup Enter confirms, Space confirms+next; Esc/outside cancels; caret after last block, whitespace click puts caret at end.
- Drag blocks within/between rows/pins, badge-first/comment-last enforced.
- Function sets: predefined library, part carries only sets it uses; popup edit with Background/Text color dropdowns separately; renaming a set renames blocks live; badge color defined by its function set.
- Legend order default GPIO Power XTAL ANT USB Timer Debug SPI I2C PWM USART ADC LCD, per-part override allowed.
- Share: Copy Editor Link, Copy Markdown, Download SVG/PNG/JSON. Codec p2 compact tuples + deflate + base64url; p1/p0 still decode; never reuse codec positions/flags.
- Examples are user-submittable: one JSON + one index line per PR. Tests load example JSON, index must match files sorted.
- Terminology protocol + diagram in docs/terminology.md; retired terms pad/pill/chip/category/note/annotation.
- Audit whole class in one shot, do not fix only the pointed instance. Prototype (operable when behavior is complex) before restructuring controls or badge behavior.
- Editor block sizes: set chip = pin block = function spacer = comment, all 80x22. Badge/badge-spacer/newline 26x26.
- Rotate icon vertically centered on textarea height, moves as textarea grows.
- Separate badge column in Pins editor; trailing spacers allowed in both badge and function columns.
- Edit caret takes no layout space: absolute overlay between blocks, anchored on the actual block chips (badges are inside the badge column, so row child indices are not row indices); height matches the block line it is on, including wrapped rows.
- Labels shown exactly as entered; never auto-convert to upper case.
- Function Sets section shows only sets the part uses (plus the selected one).
- Test real page with Playwright headless Chromium (/tmp/pwvenv), not user's browser.
- Workflow: change, validate in Playwright, iterate until effective, then push.
- Alignment geometry pass (2026-12-22, overnight audit, user approved P0+P1+P2): one geometry source in render.js. Package width auto = actual chart content width/6 (field blank=auto, placeholder shows computed; typing overrides, clearing restores auto); drawn=reserved=field. Legend/spec beside package (never centred over it), top-aligned with package, left/right at exact content edges. Right-margin field removed: one side-margin field mirrored in diagram (spacing[1] legacy slot ignored). Spacing fields = visual gaps: border->title cap, title baseline->chip top, band bottom->footer top, legend chip bottom->spec cap, footer/band bottom->border; side margin to pin band. Footprint box per-side reserves from drawn dimensions only + label widths + 8 pad; pitch/lead labels clamped inside box; extension lines to lead tips; arrows uniform 11x10. Package body aligns with band edges; badge-to-stub gap 14 like all gaps; integer contentX, exact symmetric crop; canvas widens for many columns / wide title/spec instead of clamping. Block height scales row height and badge size. Silkscreen blank=auto with computed placeholder. Layout diagram Package block width proportional to footW/contentW.
- Header Hide/Show Panel toggle (2026-12-22): hides right configuration panel + splitter, chart full width; state in localStorage `panelHidden`, shortcut Ctrl/⌘+\\; splitter width (--panelW) preserved.

- Legend/spec align buttons always work: left/right = edges of beside-package area, neither = centre; no same-side-as-package restriction (2026-12-22).
- Legend/spec vertically centred (2026-12-22): legend+spec block is vertically centred in the footer area beside the package (footer height still max(package, legend+spec)); supersedes the top-align rule from the alignment geometry pass above. Horizontal left/centre/right alignment within the beside-package area unchanged.
- Layout Package controls Option A (2026-12-22, prototype approved): Package block in Layout diagram is label-only and proportional (no controls inside, so no truncation); its move button shares the Legend/Spec ⇤ [25] ⇥ row, centred in the Package column and travelling with it, using the same ⇤/⇥ direction icons (arrow = side it moves to). Package Size slider + number + % of chart + Auto button on its own row under the Layout chart; Auto = chart content width/6, greyed number = auto, clearing the number restores Auto. Narrow panel (chart ≤350px) or Package column <58px: vertical "Pkg" label, 36px buttons, size row wraps — nothing hidden.
- Narrow Layout diagram (2026-12-22): Package column floored at 64px when chart ≤350px (full "Package" label, button comfortable; Legend/Spec keep the rest); normal view remains exactly proportional to footW/contentW.
- Font/block defaults (2026-12-22, user screenshot): Title Sans 100pt Bold, Block Mono 36pt Bold, Spec Sans 36pt Bold, Silkscreen Mono auto-size normal (not bold; changed 2026-12-22, explicit silk bold in existing links preserved via explicit mask), blocks 150x50, silkscreen rotation 90° CW by default. Bold is default for Title/Block/Spec only; explicit off = regular 400 (block text previously defaulted to weight 600, so Bold 700 looked almost identical in Mono — that was the bug). Codec style slot 16 = defaults version 1: slot 12 bold mask and silkRot are explicit effective values (all-regular and silk 0° survive links); links without slot 16 (and p1 objects) decode with old defaults pinned (132x54, 104/40/38, silk Sans 0°, no bold) so they render as before.

- Fonts header (2026-12-22): "System Fonts" (was "Local…", loads fonts installed on this computer via queryLocalFonts) and Reset buttons at the right of the Fonts header; Reset also forgets loaded system fonts (preset list and button label restored) as well as font/size/bold selections.
- Show/hide in Layout (2026-12-22, prototype v6 approved, no bands background on Pinout block): Display starts at Layout, Show section removed. A-switch toggles (38x26) on Package (bottom-centre), Legend/Spec (right-centre, labels centred), Pin Bands switch on Pinout block (label centred, plain block colour, never greys). Hidden Package/Legend/Spec blocks grey+dashed in place; dependents disable (Package off -> move+size, Legend or Spec off -> 25 gap, both off -> alignment). "No Remapping" badge and option removed (legend Remap chip only; codec flag bit 4 reserved, never reuse). Remapping Functions and GND Pad options live in Pins; GND Pad shown only if pin-0 data exists. GND pad name is Pin 0 / GND (never *), top row in Pins editor; chart QFN centre row, 2-sided top centre row above Pin 1 with stub into body top.
- Pins toggles (2026-12-22): label is "Show Remapping Functions". Global `[hidden]{display:none!important}` — label.check display:flex was overriding the hidden attribute, so GND Pad checkbox showed even without pin-0 data (e.g. CH32V003F4P6 TSSOP-20).
- Exposed pad EP (2026-12-22, prototype ep-bottom-v2 approved "Super! Ship it"): EP is a property of the existing package, never a duplicate variant (outline identical with/without EP; Amkor DS571, TI PWP/DDA/DTH/DWP/DGN/DGQ; sizes nominal, varies by device). Optional EP + checkbox in Package (default off): SOP-8/14/16/24W, TSSOP-8/14/16/20/24/28/38, MSOP-8/10, VSSOP-8/10 (custom SOIC too). DFN-6/8/10, WSON-8, QFN inherent (no checkbox; Pin 0 shown when data exists, GND Pad option checking creates it). SSOP-16/20/24/28 and SOP-20W/28W: no verified same-outline EP, no checkbox, but imported Pin 0 data still renders. EP on creates Pin 0 GND if missing + shows it; EP off hides Pin 0, data preserved; Pins GND Pad toggle controls visibility. Codec flags bit 32 = EP on (bit 4 remains reserved). EP is NOT drawn in the footprint dimension drawing. Chart: QFN keeps existing centre row; all other packages Pin 0 bottom centre below last pin pair, narrow band (chips + 14 each side, widens for multi-function), dashed connector body->chip (no lead), circled 0 on the line, derived gap 64+(LINE_H-CHIP_H)/2 below last band so r24 circle is 8 clear of band and >=15 clear of body/chip; bands off removes narrow band only. Supersedes 2-sided top centre row above.
- EP discoverability + footprint label (2026-12-22): user on CH552/4E (MSOP-10) could not see Show EP — checkbox was correct (MSOP-10 has optional ep) but inside the collapsed Package section while Pins was open. EP toggle moved to Pins, directly above GND Pad, labelled "Show Exposed Pad (EP)" (matching "Show Remapping Functions"); Package info line still shows EP size. Footprint package-name silkscreen scales with body: fs = min(84, (bw-48)/labelLen/.58, bh*.32) (was fixed cap 30, ~8px on screen for MSOP-10; now 84 units). Flat bodies shrink via bh term.
- Grey-outs (2026-12-22): "Show Remapping Functions" disabled + greyed when no kind-"r" block is defined anywhere (e.g. CH552/4E, 74HC00); re-enables live when one is added. Pin 0 row greys with same pinInactive style (opacity .38, grayscale) when EP/GND Pad disabled — like beyond-package-count pins: data kept, still editable, excluded from chart, revives on re-enable / package grows.
- Editor UI theme (2026-12-22, shipped at user request "Ship editor UI theme"): Light/Dark/Auto header button cycles Auto -> Light -> Dark, default Auto = prefers-color-scheme with live change listener; persisted localStorage `uiTheme` only (viewer preference, never in share link/JSON). Inline head script sets data-theme before first paint (no flash). CSS tokenized (--bg/--card/--ink/--muted/--line/--hover/--zebra/--btn/--onBg/--layoutBg etc., color-scheme set for native controls). Chart SVG itself stays light/white in both themes — chart theme is a separate, prototype-first decision.
- Tagline placement (2026-12-22): header/nav carries no tagline text (distraction-free). "Free for anyone to use — the link is the file, nothing is stored." is a small footer at the bottom of the editor panel (hidden with the panel). "Share link ready (N chars) — nothing is stored on a server." status lives inside the Share section only (not under the chart); copy feedback shares that status line, and an incomplete-link warning opens Share and is held against the next share-ready update.
