# Pinout Atlas Decisions

Recorded 2026-12-21, summary updated 2026-12-22. Check this file before changing UI behavior. The Chart/Editor summary is current; "More decisions" is full history, so later entries supersede earlier ones there.

## Chart
- Static vanilla-JS site, free for anybody. No author header, URL, or CC badge on charts. B2 "Pinout Atlas" chart brand in title row is the one exception (see below); still no URL.
- IC and title exactly centered, perfect mirror symmetry. Spacing defaults 50 pt (Legend to Spec 25 pt), side margins mirrored.
- Every function is an equal-size block (default 150x50 (2026-12-22), user-adjustable). Legend blocks are the same size.
- No pill/pad/annotation concepts. SWIO is an ordinary function block. Exposed pad is Pin 0 / GND (never `*`): when the chart's bottom band carries pins, Pin 0 is that band's first entry — left of the leftmost bottom pin, same band strip, block and number style as every bottom pin (bottom-band rule, 2026-12-24, see More decisions); when the bottom band is empty, the older styles stay — QFN centre row at diamond steps, other packages bottom centre narrow band, solid connector, circled 0 on the line. EP is a property of the existing package, never drawn in the footprint drawing.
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
- Unified section headers (2026-12-22, prototypes section-headers-exact + section-header-collapsed-expanded, user "ship it"): collapsed = summary chip (Part name, Package · pins, N sets, pins · EP on, theme name), expanded = controls only (Function Sets + Add Set, Pins Remapping + EP / Pin 0 + undo/redo real controls moved not copied) — never both, chips duplicate expanded content. Share Copy Editor Link always (primary). Info icon opens a floating help popup (never inline, content does not move; outside/Esc/scroll closes); inline help lines removed; chip tooltip removed. Header option/info clicks never toggle the section. Inner dashed "+ set" dropped. Opened section remembered in localStorage `openSection` (viewer preference, never link/JSON) so refresh keeps editing there.
- Unified controls: section padding 8px all sides expanded or collapsed; every labeled control is `.field` (label on top, control full width); `.check` is the only exception. Do not append override blocks; edit the unified block. Prototype first before restructuring controls/layout.
- Title Case labels, US English (Color, Center).
- Units inside textbox: mm in custom-package fields, pt in font size. Rotate icon borderless inside marking textarea, vertically centered right.
- Custom package fields order: Pin Count, Lead Width, Pitch / Body Length, Body Width, With Leads. Symmetric pin counts only.
- Function-set chips and pin blocks same size in editor (80x22). Set popup same placement as block popup.
- Popup editors, not browser-built-in controls. Block popup: set dropdown left, text field right, type samples badge/badge-spacer/function/spacer/comment. Anchor rect captured before build.
- Pins: rows of blocks like a text editor; badge leads row, comment ends row; spacers visible dashed; caret after last block when clicking whitespace; typing opens popup pre-filled; Space inserts spacer; Enter confirms.
- Unified block interaction (2026-12-22, prototypes block-interaction/badge-ears, user "ship it" — son likes Mickey Mouse): pin blocks and function-set blocks share one rule and size (80x22, badge 26x26). Press anywhere + move >=4px = drag/move (even starting on duplicate/remove; threshold wins, click cancelled). Release within 4px = click zone: left duplicate, center edit, right remove. 80x22 overlay = 18px strips inside each edge, instant on hover/focus, no animation, label frozen. Badge duplicate/remove = 16px Mickey ears straddling top corners (whole badge stays edit/drag target). Set duplicate = "<name> copy" inserted after; set remove (unused only, see lock/cleanup bundle below); set drag reorders sets = legend order (live dashed placeholder slot, chips shift, visible order written into visible slots, hidden sets keep slots; ghost single, drop outside/Esc/blur/capture-loss cancels and cleans ghost+placeholder; placeholder outline hides while the ghost covers its slot so no dashed edge peeks behind the chip). Keyboard Enter edit, Ctrl/Cmd+D duplicate, Delete remove. Pointer drag with ghost + one live dashed placeholder sortable everywhere (sets, pin blocks, badges: source hides so only the ghost shows, placeholder = exact landing slot, neighbours shift, insertion by visual row then chip centre, badge/comment zones constrained, drop index read from placeholder DOM position — never elementFromPoint at release) replaces native HTML5 drag and corner buttons; Esc/blur/capture-loss cancels and rebuilds; drop outside cancels. Tooltips (2026-12-22): native title killed everywhere; custom #tip only, 400ms delay, short labels only (nav icons, undo/redo, info icons, header checkboxes, colour/type identity, and actually-truncated labels showing full text). No instructional block/set/cursor tooltips (distracting, overlapping); that guidance lives only in the Function Sets / Pins info-icon help. Short aria-labels remain for screen readers.
- No Show section: Display starts at Layout, with A-switch toggles (38x26) on Package, Legend, Spec, and Pin Bands (Pinout block, plain colour, no bands background). Pins holds "Show Remapping Functions" (greyed when no remapping defined), "Show Exposed Pad (EP)" where EP is optional, and GND Pad where Pin 0 applies; Pin 0 row greys when disabled, data kept.
- Layout (pt): Package moves left/right with one button; Legend+Spec align Left/Center/Right beside it, vertically centred in the footer. Pinout label exactly centred.
- Nav bar A ghost icons (2026-12-22, prototype nav-order approved "ship it"): B2 brand | live part title / spec · package | Examples · Highlight (magnifier, expands to field) | Theme glyph | Read-Only pen-with-slash (no eye — scary). Same 34px ghost button, separators between groups. Read-Only = distraction-free but brand stays visible (our IP) + title/spec, plain pen Edit in same rightmost spot; Esc or Ctrl/⌘+\\ exits, Ctrl/⌘+\\ enters. Chart keeps its big centred title (exports stand alone).
- Brand B2 (2026-12-22, prototypes brand-v6/v7/v8): I = blue resistor, O = round blue QFN chip leads all 4 sides, N/U tight (side leads nearly touch), Atlas blue, normal A (op-amp A skipped). One geometry in js/brand.js for nav wordmark, chart title-row brand, favicon O chip alone on transparency (no square background; pins/hole flip via prefers-color-scheme in favicon.svg).
- Chart Brand B (2026-12-22, prototype brand-title-row-v2, "Ship it"; always-on 2026-12-22, user: "Remove Chart Brand option, it's our IP, always keep it"): no option, no URL, in title row at 0.42x title size, cap-top aligned with title, flexible side (centred title -> brand left at content edge; left title Datasheet/Swiss -> brand right), shrinks to available width, bounds inside crop/banner frame (Poster banner right-crop fix). Zero chart-size change. showBrand removed from state/JSON/codec (p3 bit 32 reserved, ignored on decode; legacy display.brand ignored) so old brand-off links/files now show it. Supersedes top-left-in-margin + Display switch.
- Unified controls v9 (2026-12-22, prototypes unified-controls-v1..v9, user "ship it"): one 32px height (text/dropdown/number/theme/B). Dropdown chevron and unit (mm/pt) share one style: 24px zone, 1px line divider, no background, narrower than square. Number = [value | stacked + top / - bottom | unit], stack 18px left of unit, hidden idle, instant on hover/focus (user: "Only show it when hover"), outer width fixed. Layout diagram numbers keep idle 42x22 (36x22 narrow) with the same stacked +/- as a floating overlay on hover/focus (no pt zone: heading says Layout (pt)). Package Size slider track inset by thumb radius and max derived from base (pinout/title/spec) width, never contentW (which grows with footW, so max receded and thumb never reached the right end); thumb reaches both ends. "Blocks" renamed "Block Size", Width/Height carry pt. Supersedes native spinner. Drag insertion follows the ghost centre, not the pointer (grab-edge drags landed back at origin), and drop confirms anywhere in the section (nearest slot); no selected border on set blocks (click edits, drag moves; focus ring only for keyboard).
- Examples in header dropdown, standalone JSON in `examples/` + sorted `index.json`, JSON only. Original PNG/SVG in `reference/`. Default start is generic EXAMPLE.
- Share link `#p3.` and JSON v1 both round-trip the whole pinout (Open JSON file picker + drag-drop; examples are canonical JSON v1). No embedded SVG metadata. Refresh restores draft in same tab. Old p0/p1/p2 links and unversioned JSON error explicitly (pre-publication cleanup, below).
- Hosted embed endpoint tabled over cost; do not build without reopening.
- GitHub access restricted to Pinout-Atlas repo only, fine-grained token in Secure Vault.

## More decisions (full history)
- Origin: automate hand-made WCH MCU pinout charts; read PNGs as reference, do not assimilate simplified SVG.
- Three-layer model discussed (silicon pads / package mapping / view); current site is package-pin based.
- Package library: type first, then variants incl. Custom last; natural numeric sort within type, types alphabetical; 51 packages (SSOP-36 added 2026-12-22); LQFP/TQFP/BGA held back until layouts exist.
- Custom package seeded from previous, auto body-size derivation, warning if body shorter than lead row, grayed extra pins kept when shrinking package and revived when growing.
- Asymmetric SOT: leads opposite pins 1 and 3, nothing opposite pin 2; pitch dimension is lead-centre to one pitch right (SOT-23-3 0.95 mm, SOT-89 1.5 mm, to the middle pin).
- DIP notch cut into body; DIP two-width leads in chosen lead color.
- Package name not drawn above IC in chart; still in footprint drawing and editor.
- Highlight search always in header, matches function name or set.
- Undo/redo buttons + Ctrl/⌘+Z, Ctrl/⌘+Shift+Z / Ctrl+Y.
- Compact only (Comfortable removed 2026-12-22, density button/CSS/localStorage cleaned). Pins ruled zebra table, mono pin-number gutter.
- Row cursor: typing opens popup pre-filled, nothing added until confirmed; Space inserts spacer directly; popup Enter confirms, Space confirms+next; Esc discards, outside click commits typed text (empty = cancel); caret after last block, whitespace click puts caret at end.
- Drag blocks within/between rows/pins, badge-first/comment-last enforced.
- Function sets: predefined library, part carries only sets it uses; popup edit with Background/Text color dropdowns separately; renaming a set renames blocks live; badge color defined by its function set.
- Legend order default GPIO Power XTAL ANT USB Timer Debug SPI I2C PWM USART ADC LCD, per-part override allowed.
- Share: Copy Editor Link, Copy Markdown, Download SVG/PNG/JSON, Open JSON. Codec p3 compact tuples + deflate + base64url (supersedes p2/p1/p0, see stage 2 below).
- Examples are user-submittable: one JSON + one index line per PR. Tests load example JSON, index must match files sorted.
- Terminology protocol + diagram in docs/terminology.md; retired terms pad/pill/chip/category/note/annotation.
- Audit whole class in one shot, do not fix only the pointed instance. Prototype (operable when behavior is complex) before restructuring controls or badge behavior.
- Editor block sizes: set chip = pin block = function spacer = comment, all 80x22. Badge/badge-spacer/newline 26x26. Fixed size, never scaled.
- Rotate icon vertically centered on textarea height, moves as textarea grows.
- Separate badge column in Pins editor; trailing spacers allowed in both badge and function columns.
- Edit caret takes no layout space: absolute overlay between blocks, anchored on the actual block chips (badges are inside the badge column, so row child indices are not row indices); height matches the block line it is on, including wrapped rows. Caret ArrowUp/Down walks display order via displayPins() (Pin 0 first, as rendered); state.pins keeps Pin 0 last and must never be walked visually (Down from Pin 0 clamped, Up jumped to last pin). With a caret active, ArrowUp/Down belong to the caret only — the pinBuilder focus-jump handler yields.
- Labels shown exactly as entered; never auto-convert to upper case.
- Function Sets section always shows all function sets (2026-12-22, supersedes used+selected).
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
- Nav theme icon size / Auto (2026-12-22): theme button is a fixed 19px SVG like every nav icon (text glyph ◐ changed size with font rules). Auto = prefers-color-scheme (OS/browser setting, not clock time); filled half shows effective scheme (right = system Dark, left = system Light), title/aria say "Auto (system: Light/Dark)".
- Tagline placement (2026-12-22): header/nav carries no tagline text (distraction-free). "Free for anyone to use — the link is the file, nothing is stored." is a small footer at the bottom of the editor panel (hidden with the panel). "Share link ready (N chars) — nothing is stored on a server." status lives inside the Share section only (not under the chart); copy feedback shares that status line, and an incomplete-link warning opens Share and is held against the next share-ready update.
- Nav/Read-Only + favicon + chart brand + SSOP-36/EP + native spinner (2026-12-22, stage 1): nav title/spec live from Part/Spec/Package; Read-Only supersedes Hide Panel (localStorage `readOnly`, old `panelHidden` migrates; splitter width preserved). Favicon A QFN pin-1 shipped (svg/32/180) and reused in nav. Chart brand bottom centre default On, no URL, Display switch, p2 flag bit 64 = off (old links On; p3 native in stage 2). SSOP-36 added (7.6x10.3, pitch 0.5, span 10.4, Amkor DS571 MO-271 / onsemi SSOP36 EP; EP optional "varies", nominal); SOP-20W/28W EP optional enabled ("varies"); catalogue now 51 packages. Native number spinner settled for all size inputs (see Editor summary).

- Format cleanup + MIT (2026-12-22, stage 2, user approved "latest format everywhere"): JSON v1 envelope {format, version, meta, part, pkg, pkgCustom, marking, logo, spec, view, ep, display, style{fonts, fontSizes, bold, spacing named, chartTheme}, sets, pins} with canonical writer (stable key order, colours #rrggbb, dead fields stripped), sparse import accepted, unknown fields rejected, meta preserved (JSON-only, not in links); Open JSON via file picker + drag-drop with human validation errors. Clean p3 codec only: p0/p1/p2 decode removed (explicit old-format error in UI, draft fallback), annotations/text-%/blockFont/showPkgName/defaults-version slots and spacing[1] dropped (spacing6 named in JSON), flags renumbered 1 hideFootprint/2 hideLegend/4 hideGndPad/8 hidePinBands/16 ep/32 hideBrand (brand default on), chartTheme slot reserved 0 (themes NOT implemented, no UI). Silent-loss fixes: unknown category auto-added as a set, duplicate set names prevented in editor + rejected on import/pack, pkgCustom type/auto validated, stale EP flag cleared (Pin 0 data kept) and stale pkgCustom dropped, strict decode validation, chunked base64url. Legacy normalize migrations + CH592F render-time hack + pad model removed (GENERIC/blankPart are clean rows; CH592F correction baked into its example; example renders verified unchanged except colour spelling). Examples migrated to canonical JSON v1. One-time draft rescue only: old localStorage "draft" migrates to "draftV3" via migrateLegacyState, old key removed, failure leaves old draft untouched — delete the shim next release. Frozen wire vocabulary: DEFAULT_SETS order/colours, package ids, colour names, custom type order (append only). MIT LICENSE added (© 2026 Mingjie Li) + README note; charts still carry no attribution/licence badge. Supersedes: p2-as-source-of-truth / no-reopening-JSON, p1/p0 decode, codec slot-16 defaults pinning, reserved flag bit 4, spacing[1] legacy slot.
- Chart themes (2026-12-22, prototypes themes2-7, user "List all styles and ship all of them"): 25 themes in js/themes.js registry, index = p3/JSON chartTheme (append only): 0 Signature (house default, Classic renamed), Datasheet, Blueprint, Poster, PCB, Terminal, Dark Studio, Schematic (not "KiCad"), Neon, Swiss, GitHub Light, GitHub Dark, Oscilloscope, Night Vision, Paper Notebook, High-Contrast, Retro, Brick, Round Brick, Print B/W, Post-it, Post-it Board, Bread, Breadboard, Redacted. Complete look/feel per theme (background decor, block form, badge form, title treatment), one geometry pass in render.js — geometry/spacing/symmetry unchanged, Datasheet/Swiss title left is theme-scoped. Palette remaps library sets only; user-edited set colours win, except High-Contrast (WCAG AAA >=7:1 every block, pattern strip, GND white-on-black), Print B/W (grayscale+hatch) and Redacted force their palette. All other themes: block text and title ink >=4.5:1 (tested). Brick studs merged silhouette one border, round toy tile badge, remap = dashed brick block. Redacted strips labels from exported SVG text/metadata (first function + GND readable, spec withheld, stamps) — never just covers them. Picker at top of Display is a dropdown (user 2026-12-22 "Select from a drop down", superseding the 25-button grid): button shows current swatch + name, custom popup menu grouped Professional/Screen/Accessibility/Print/Fun with swatch + checkmark per theme, keyboard arrows/Home/End/Enter/Esc/typeahead, flips up when space below is short. Editor UI Light/Dark/Auto stays a separate viewer preference; chart theme travels in share link + JSON.
- EP/GND Pad merged (2026-12-22, user: "do we need both options? merge them as one"): single Pins option "Show Exposed Pad (EP / Pin 0)" = state.ep, shown when package has EP (optional or inherent) or Pin 0 data exists, hidden otherwise (74HC00). On creates Pin 0 if missing + shows it; off hides Pin 0, row greyed, data preserved. JSON display.gndPad removed (legacy files merge on import); examples CH591F/CH592F ep:true. p3 flag bit16 = ep, bit4 = !ep (was hideGndPad) so merged-off with Pin 0 data stays off and earlier p3 links keep their appearance (shown Pin 0 -> on, hidden pad -> off). Supersedes the two-toggle EP/GND Pad split above.
- Default EXAMPLE (2026-12-22, user: "I like the default example you are showing, make it the default for the website"): the prototype EXAMPLE (SOP-8, PA0/ADC0/TX, PA1/OSCI, PA2/OSCO, VDD 3.3V, GND, PB0/SDA/PWM0, PB1/SCL/RX_ remap, PB2/SWIO) is the website default on fresh load (GENERIC_EXAMPLE; saved draft / shared link still win on return visits) and is pinned first in the Examples menu as examples/EXAMPLE.json, byte-identical to GENERIC_EXAMPLE so menu and first load cannot drift (regression-tested).
- Paper Notebook left side (2026-12-22, user screenshot: brand crossed by red margin lines): holes + double red margin live in a dedicated 190-wide left page margin — the page extends left by max(0, 190 - spacing.side), content/brand/bands start right of it, ruled lines start right of the red margin. Ruled lines sit exactly on pin-band row bottoms (header rule at first band top, Pin 0 bottom row included, then continue every 68 below the pinout), so every band is exactly one notebook row; a fixed 68 period drifted because pair pitch is LINE_H+16. Notebook is the one theme whose crop is not symmetric; all other themes unchanged.
- Invisible text fix (2026-12-22, user screenshots): transparent-background buttons must set color:var(--ink) — generic button color is --btnInk (white in Light, dark in Dark), so Examples menu items and Pins undo/redo were invisible on --card. Audit whole class when adding ghost buttons. Native title tooltips clip at right viewport edge, so all [title] use a custom fixed tooltip (#tip, clamped inside viewport, dark card both themes; title moves to data-tip on first hover/focus).
- EP Pin 0 row rule (2026-12-22, prototype ep-pin0-combos, user "Do it"): Pin 0 row visible only if EP is checked OR the row has a function/block. Empty + unchecked = row hidden and empty data pruned (canonicalizeState + editor buildPins, so unchecking EP and deleting the last Pin 0 block while unchecked both remove the row; no grey ghost). Function + unchecked = greyed row, data kept, chart hidden. Checked + empty stays editable (only after deleting GND; checking auto-creates GND). Supersedes "off hides Pin 0, row greyed" for the empty case above.
- EP solid line + squeeze (2026-12-22, prototype ep-pin0-solid B, user "Squeeze if the space allows without overlap"): connector is solid (dashed reserved for remapping), body bottom -> GND band top, never into the band. Connector row = LINE_H with circled 0 centred, GND band = next LINE_H row, so Notebook ruled lines bound exactly two rows. Footer-share squeeze: footprint starts at GND band top (either side), legend/spec centred beside it and pushed to GND bottom + 25 only if its actual extent would hit the band; footprint overlapping the band (wide multi-chip EP / huge footW) falls back to dedicated rows. Connector row doubles as footer gap; enlarging footerGap past LINE_H pushes the footer down 1:1 (gap from last pin band), so space is always adjustable. Supersedes dashed connector + derived 73 gap above.
- Ship bundle (2026-12-22): section-header collapsed-summary/expanded-controls + unified controls v9 + ghost-centre drag + no selected border + remembered section + slider ends + brand always + Block Size, all above. Playwright: headers summary/controls flip, reload keeps Pins, arrows 0->18px hover and step, Layout overlay steps, slider 80..915 both ends max stable, left-edge grab drag reorders set + legend.
- Ship bundle v11 + title circles + section 24 + read-only share (2026-12-22, prototypes controls-notebook-v11 / title-bar-circles / section-row-24, user "Ship this bundle"): slider borderless; number fields shorter (Fonts 96px, Package Size/Block Size/custom 104px, font select regains width, "Sans" reads in full); small Layout fields keep 42x22 with stacked +/- inside on hover (14px column, value shrinks, no floating overlay clipping); Layout Package column fixed 30% (never follows chart package size; mini "Pkg" label on narrow); mini switch 28x16 (option A) for Layout show/hide. Paper Notebook: exactly 3 holes (12/50/88% height), dedicated left margin 250 (hole centre 64, red lines 124/134, ruled from 142), selecting the theme defaults Pin Bands off (re-enable in Layout; saved links keep their setting). Title-bar buttons are 24x24 circles matching the info button: Add Set = plain +, undo/redo = curved-arrow SVG circles; section number circle, summary chip, buttons and info circle all 24px tall. Copy Editor Link moved inside Share (first grid button, Open JSON left of Download JSON, collapsed Share chip "Link · SVG · PNG · JSON"); read-only nav gains copy-link icon only (check feedback, editor link only) + download icon with SVG/PNG select, beside Edit. Redacted ~50%: alternate functions readable (GND + legend always), the rest stripped from exported SVG (never covered), badges/comments/pin numbers ~half, spec withheld, obvious red seals on top (TOP SECRET / EYES ONLY stamps + circular ★ seals).
- Ship bundle afternoon (2026-12-22, prototypes narrow-size-rows-a-renamed / chart-subtitle / subtitle-nav-layout / combined-dropdowns / bundle-review-label-row / pins-header-narrow B / custom-package-fields-aligned G2 / package-colors-g2-align / colors-three-zones / fonts-segmented-biu A / package-preview-order A, user "Do it"): Package Width (label above, slider + unified 96px input + Auto always one row, even narrow) and Block Dimension (label left, W x H one pt). Share grid rows Links (Copy Editor Link | Copy Read-Only Link) / Images (SVG | PNG) / JSON (Open | Download), Copy Markdown small text link under grid; read-only link = same p3 fragment + ?view=readonly, opens distraction-free, Edit strips the parameter; read-only nav copy icon copies the read-only link. Chart subtitle (Part field, e.g. CH552 / Advanced 8051 MCU): Sans 42 regular muted default, title->subtitle gap 12, subtitle->pinout = titleGap 50, empty = zero extra height and no Layout bar/gap row; nav 2 rows Title · Subtitle / spec · package; themes follow title alignment, Redacted withholds/strips it. Drag native math (root cause: live placeholder shifted targets, full 84px pitch to swap, no feedback): insertion against pre-drag slot grid captured per container, same-row midpoint thresholds = half pitch (42px blocks / 15px badges), cross-row item centres, ghost centre aim, panel edge auto-scroll, drop bounds widened to 96px; no HTML5 revert (click zones / ears / touch need pointer logic). Segmented controls, label left same row, one shared grid (label 60px): Package type 1/3 + package 2/3, Colors Lead | Package | Marking 1/3 each (Marking Auto default = historic white/black-on-White, explicit White/Grey/Black/Gold override, theme body colour still wins), custom G2 two segmented rows Pins COUNT/PITCH/LEAD and Body L/W/SPAN (mm zones, stacked +/- inside on hover, dividers on the same lines as Package/Colors). Package section order A: Package -> Preview -> Colors -> Custom (custom appends below, Colors never moves). Fonts A attached segmented table (family | size pt | B I U, rows share borders, dividers align): Subtitle row Sans 42, italic + underline per row at zero extra width, defaults Title/Block/Spec bold, Subtitle/Silkscreen normal, I/U off. Pins header B short labels Remap · EP (full names in tooltip), Add Set + is a centred SVG plus. Codec: subtitle tuple slot 12 + style extension slots 15-21, both omitted when default/empty so default-state links are unchanged; old links decode with new defaults. JSON v1 gains subtitle, markingColor, fonts/fontSizes/bold subtitle, italic, underline, spacing.subtitleGap (sparse old files still open).
- Ship bundle evening (2026-12-22, prototypes preview-sizes-colors-dots A / custom-fields-label-top A / fonts-size-shrink A / heading-hierarchy A / package-width-auto C / readonly-fill, user "ship the bundle"): focus subtle (mouse no ring, keyboard soft inset inside segmented/number zones); preview sizes A label/value list right of drawing (Body/Incl. leads/Pitch/Lead/EP/Also known, custom live); Colors Lead|Package|Marking custom popup zones with colour dot + name + chevron (Auto half dot, gradients for shiny; keyboard listbox), replacing native selects; custom fields A small label above each field (Count/Pitch/Lead, Length/Width/Span, no tag inside, value gets the zone); stacked +/- overlays the unit zone on hover/focus in every unit number field (value width never changes); Add Set + truly centred (.hdrOpts .hdrCircle padding:0 specificity fix, audited undo/redo/info); Package Width C label left 104 shared with Block Dimension, Auto attached segmented zone (on = generic black button, off = white muted); read-only contain fill (1180 cap removed, centred, aspect preserved) and panel hidden before first paint (inline head script sets html data-readOnly from ?view=readonly / stored preference, CSS hides panel/splitter/nav controls pre-paint); Fonts size zone 58px (3 digits, family wider), B/I only — underline removed everywhere (legacy JSON/codec underline accepted and stripped/ignored, examples regenerated); heading ladder A section 13.5/700 > subhead 12.5/700 > label 12 muted; Copy Markdown removed; nav row 2 spec only (no package), nav subtitle distinct 12px/500/letter-spacing .05em muted vs title 16/700. Subtitle Layout gaps verified: subtitleGap 12 = title baseline->subtitle cap, titleGap 50 = subtitle baseline->first chip top; changing either moves subtitle/pinout and chart height 1:1.
- Ship bundle late (2026-12-22, prototypes subtitle-gap-semantics / number-valign / readonly-flash-fix / header-style A / part-textarea-autogrow A / dropdown-handle-unified / shared-max-width A / layout-plusminus-size A / package-width-slider-space A, user "Yes"): subtitleGap default 20 (0 = subtitle cap touches title baseline; semantics unchanged), Layout step 5 like every gap; Package Width number vertical centre fixed by deleting legacy #footW 42x22 cap; read-only pre-paint selector corrected to html[data-read-only] (dataset.readOnly hyphenates — old data-readOnly rules were dead, that was the refresh flash); Package Width and Block Dimension both h3 header style, controls indented to the shared 68px control column, slider uses all remaining row space; Part marking+spec textareas share one auto-grow (input, load, section open, panel resize; no max, panel scrolls); one dropdown handle everywhere (.ddHandle 24px zone, 1px divider, no bg, 14px SVG chevron; native selects same via background, Colors/Theme/popup inline SVG, Examples/section chevron same glyph no divider, no text ▾ left); shared --ctlMax:400px caps every combined control (Package/Colors/custom/Fonts/Block/Package Width), full-width rows cap at ctlMax+68 so right edges align in a wide panel; Layout +/- are 8px SVG glyphs in a 16px stack (field stays 42x22, never clipped). Nav title row: subtitle ellipsizes first (flex-shrink 1000), title ellipsizes only when alone too long. Supersedes Package Width C label-left and subtitleGap 12/step 1 above.
- Ship bundle (2026-12-22, prototypes neon-pin-numbers A / datasheet-rules B midpoint / slider-fullwidth A, user "do it"): stub pin numbers always #111 (sit on the light lead, not page bg; Neon white-on-white 1.00:1, 9 themes failed; test asserts >=4.5 all 25); Datasheet top+bottom and Swiss top rules at the exact midpoint of their gap (header baseline->band top, content bottom->chart bottom), with theme-only reserve flooring effective titleGap (Datasheet+Swiss) and bottom (Datasheet) at 50 so a rule always has a gap — stored spacing untouched, other themes honour 0; Package Width slider row flush left (.ctlFlush drops the 68px indent, slider 252->320 default panel, right edge still capped on shared line), Block Dimension keeps indent.
 Colors row: Lead/Package/Marking labels on top of zones (like custom fields), dot 14->10px + tighter gap/padding for more name text; popup dots stay 14px.
- Ship bundle (2026-12-22, prototypes subtitle-descender-gap B / cleanup-titlebar-sequence, user "B", "A broom icon might be better than bin. Accept the format.", "Ship!"): subtitleGap semantics = title ink bottom -> subtitle cap (0 = touching lowest ink); descender titles add 0.22 x titleFs allowance before the gap (Georgia Datasheet/Retro + Serif preset old-style digits 3 4 5 7 9, serif Q/J, and g j p q y / ( ) [ ] { } in any font; mono theme font overrides user title font; no descender = pixel-unchanged, default stays 20, explicit gap 12 now correct). Function-set removal: a set in use by any block (functions + badges, greyed beyond-count pins, hidden Pin 0 data, synthesized EP GND counts as Ground) cannot be removed — right zone shows a plain white lock outline SVG (no emoji/colour) with usage tooltip, Delete key blocked, popup Delete disabled with function/badge usage breakdown; no silent reassignment to another set (supersedes "set remove moves its blocks to first remaining set" above). Cleanup = broom circle in the Function Sets title bar left of Add Set +, count badge when unused sets exist, greyed/disabled at 0; confirmation modal lists each unused set (colour dot + name), chart/legend unchanged, Cancel is default focus, Esc/backdrop cancels, whole cleanup is exactly one undo step (snapshot coalescing bypassed), at least one set always kept (selected kept if none is used), selection follows the kept set. JSON sequence format B accepted: array order is the sequence at every layer, no order/priority fields — sets first = legend first, pins n is identity, rows first = top row, blocks/badges first = nearest IC body; writer/canonicalizer never sort sets/pins/rows/blocks, shuffled round-trip byte-identical + legend-order regression test; called rows, not funcs. Docs: data-format.md sequence table.

- Ship bundle (2026-12-22, prototypes lqfp-tqfp / seo-library-perfield, user "all 3 sounds good. Do it."): LQFP/TQFP 19 curated entries (span = body + 2.0, EP varies, ambiguous bodies in id/alias), footprint stub = true lead length when span > body (QFN keeps 6 pad stub, span dimension ends at lead tips); custom QFP shape (append-only codec type, snap x4, span body+2). Per-field Auto custom only (predefined packages fixed; editing converts to Custom seeded): Pin Count always Manual, Pitch/Lead/Length/Width/Span Auto/Manual pills in label row, typing flips Manual, pill snaps back with "Auto would be X" tooltip, Reset All to Auto, one-direction derivation, SOIC margin calibrated 0.8 -> 0.3 (SOIC-16 auto length 9.9). SEO: curated library only, scripts/build-library.mjs generates dist part pages (canonical/meta/OG, inline SVG, real pin table, editor link), catalogue + catalogue.json + sitemap + robots; GitHub Actions build/deploy Pages artifact (Pages source must be GitHub Actions). Community multi-layer library: Examples/Verified/Community trust layers, library/<vendor>/<family>/<PART>--<PKG>.json organisation, one file per PR, CI validation, Share -> Prepare Library Submission (CC0 JSON download + GitHub new-file), data CC0 / code MIT; editor menu reads generated catalogue.json, falls back to examples/index.json locally. BGA not supported.

- Ship bundle (2026-12-22, user "Ship it!"): text vertical alignment one rule `baseline = cy + fs*0.36` everywhere (comment shrinks with BFS, badge, QFN circled pin, stub/Pin 0, Remap uses BFS); plain centred SVG rotate button (28x28, icon turns, keyboard focusable), silkscreen direction per family (DIP default 0 horizontal, others 90 CW; QFN diamond silkRot-45 = 45 NW-SE, sign bug fixed); QFP footprint side dimensions offset by lead stub (square box, equal reserves, QFN unchanged); asymmetric chart rows match lead grid with null padding (SOT-23-3 [1,null,2]/[null,3,null], SOT-89, SOT-223 tab middle; left nulls preserved); IC image Overlay (transparent artwork on body, marking over/under/hidden, fit/opacity/scale/offset/rotate/flip, clip to body) + Replace (photo replaces body+leads, per-pin anchors drag on chart, auto-space, QFN-style leaders, no stubs), upload downscale <=1000px WebP/PNG-alpha, SVG whitelist-sanitized (metadata stripped), bytes JSON/draft only, share link config+anchors+missing placeholder; pin header/socket HDR-1xN/2xN (odd/even IDC default or sequential, 1xN functions right, pitch presets 2.54/2.00/1.27 with editable head/slot/strip/post/socket dimensions, pitch-cell symmetric boundary, pin-1 marker, female = Pin Socket, slot = opening; 3+ rows skipped, Replace image is escape hatch); examples LM358 DIP-8 (uploaded sanitized SVG overlay, Stretch), Arduino Uno (CC BY-SA 4.0 Clic17 photo rotated 90 CW/cropped, Replace anchors, attribution in spec/meta; store photo not bundled), Raspberry Pi GPIO HDR-2x20 socket. Packages stay one JS file at 70 entries.

- Ship bundle (2026-12-22, user screenshots + "Always show all function sets", "Ship it"): Function Sets always shows every set (used, unused, copies; collapsed summary counts all; drag reorder writes state.sets order directly = legend order, hidden-slot write-back deleted; broom cleanup + in-use lock unchanged). Block popup set dropdown chips are exact 80x22 setChip blocks in a 4-column grid with "N sets" count + scroll (legacy variable-width .popSet removed). Add Set dialog multi-select: all 20 predefined shown, already-added dimmed with check + disabled (not filtered out), click toggles ink ring, footer Add N Sets in library order as one undo step, no single-set edit popup after; custom preview is one 80x22 block. Sticky last-used set: committing a function/badge remembers its set, next new block starts on it (editing starts on its own set, cancel/add/duplicate do not steal it); ArrowUp/ArrowDown in the label field switch set (wrap, sets order, text/caret untouched), Tab freed to normal focus (supersedes Tab cycling). Outside click commits typed block text (keep the text); Esc discards; empty outside click cancels.

- Ship bundle (2026-12-22, prototype color-sort-hex B + labels on top, user "ship it"): function-set palette sorted neutrals first (white -> grey -> black) then hue 0->360 by HSL at menu build (future colours sort themselves, DEFAULT_SETS wire order untouched; Default bg #78909c added to palette). Hex field in the row: Background/Text labels on top like custom fields, control = [swatch #00B79B | chevron]; accepts #00B79B / 00B79B / #0B7, live-applies when valid, invalid = red + not applied, blur/Enter normalizes uppercase, Esc reverts, stored lowercase; menu keeps sorted swatches + OS Custom picker; same control in set popup and Add-custom-set dialog. Block popup Enter commits and closes (no next popup); Space still confirms + opens next for a new function.
- Browse Library + external links (2026-12-22): Browse Library is an in-app searchable popup over the same entries as Examples (catalogue.json, fallback examples/index.json; click loads) — catalogue/ only exists in the Actions dist build and 404s on branch-served Pages. External URLs always open in a new tab (delegated click handler sets target=_blank rel=noopener noreferrer for cross-origin http(s) anchors, in the editor and generated catalogue/part pages; Prepare Submission already window.open _blank).
- Raspberry Pi example replaced (2026-12-22, user upload): examples/Raspberry_Pi_GPIO.json + library copy now use the user's exported "Raspberry Pi GPIO Pinout" (40-Pin Header (J8) · Pi 4 Model B): male pin header (kind header, lead 0.64, Gold), badges P/G/IO on every pin, zero-padded BCM labels (GPIO02…), 10 sets (GPIO, Power, Ground, I2C, UART, PWM, SPI0, SPI1, CLOCK, PCM), column-aligned alt functions with spacers (GPCLK, PCM, SPI1), 6-line spec (3.3 V logic / 50 mA total / 1.8 kΩ pull-ups on GPIO2+3 / PWM channel sharing), footprint off, footW 297, chipW 180. Audited against official Raspberry Pi documentation (40-pin GPIO header / Pin functions table): all 40 physical pins, BCM numbers, power (3V3 pins 1+17, 5V pins 2+4), grounds (6,9,14,20,25,30,34,39), I2C/SPI0/SPI1/UART/PWM/PCM/EEPROM ID (pins 27/28 GPIO00/GPIO01 ID_SD/ID_SC) all match; no corrections needed. The official doc states no priority/order among a pin's multiple functions (only that GPIO numbering "isn't in numerical order" vs physical pins), so alt-function order in a row is presentation, not spec.

- Ship bundle (2026-12-22, prototypes image-gap-align-share + image-shift-pinnumber, user "Let's try this"): (1) Pin gaps — pins carry `gap:{rows,pt}` (gap BEFORE the pin, whole rows + pt trim, cumulative down its side only, sides independent) in the standard two-sided arrangement; bands split at >= 1 row or >= 1/2 pitch pt; QFN/fixed-slot/header grids ignore gaps (data kept). Pins editor: ⇅ button adds a gap row (rows + pt fields, x removes, warn when |pt| > 1/2 pitch). (2) Custom pin numbers — pin `num` (free text <= 3 chars, "" = unnumbered, omitted = n) edited in the Pins number cell; rendered in stubs/QFN/header circles with font shrink by length; duplicates flagged orange in the editor, never blocked. (3) Precise image controls — Scale % (slider + field) and Offset X/Y in pt (fields + steppers, step 1, Shift+arrow 10) replace the coarse fraction offsets in the UI; stored as image.ptX/ptY chart units added to the fraction offsets; drag on the photo = coarse move, wheel = scale, both write back into the fields; Reset Position zeroes scale/offsets/pt; Align to Rows (Replace + Stretch, no rotate/flip) solves Scale + ptY from the first two anchors; live alignment readout (socket pitch vs row pitch, per-side max delta, worst pin named, aligned when <= 2 pt). (4) Share-link image rule — a downscaled copy (image.link, codec slot 15) rides in the link only while the total link stays <= 16,000 chars; copy-size selector Auto (largest of Original/480/320/240/160 that fits) / 160 / 240 / 320 / 480 / Original / None; meter + green "image included" box, or a prominent red warning when the link goes out without the image ("image missing" placeholder; JSON always keeps the full image). Codec append-only slots 14 (pin extras: gap/num) and 15 (image pt + link copy); a decoded link copy becomes the image data so the placeholder clears. (5) Set popup Delete simplified — verbose in-use sentence removed; Delete sits beside Done on the right, disabled (tooltip "In use") when the set is in use. (6) Block popup: set dropdown fixed 132px wide (function text takes the rest); type row is variant D segmented control — muted track, selected segment raised card-white with soft shadow, samples inside keep their true block styles as live previews; newline sample square 26x26 like badges. LM358/Arduino examples + library copies re-canonicalized for the new image fields (ptX/ptY/link).
- Palette grouping (2026-12-22, prototype set-popup-narrow-colors, added to the image-gap bundle): the set colour palette is ordered by a fixed algorithm — hue quantized into families by angle bin (Neutrals = saturation < 0.08 first; Reds <15/>=345, Oranges <45, Yellows <70, Yellow-Greens <100, Greens <150, Teals <175, Cyans <200, Blues <260, Purples <290, Pinks rest), within a family sorted by lightness light -> dark. Palette expanded 27 -> 55 colours (deep shade + pastel per family, fuller neutral ramp; all existing set colours kept). Set popup narrowed to 288px (own .setPopup class). The whole colour control opens the palette (swatch, hex field, chevron); typing a hex still applies live. Dropdown handle unified: popSetBtn divider rgba(0,0,0,.18) -> var(--line); dead 22px .colorCaret width rule deleted (24px zone via --ctlZone stands).
- Palette menu correction (2026-12-22, user: "just colors"): NO category label rows in the palette menu — one flat grid of swatches in the grouped order. Grid is 7 columns so the first row is exactly the 7 neutrals (white -> black); the remaining colours flow after in family order, light -> dark within a family.
- Arduino example aligned with gaps (2026-12-22, same bundle): the Uno example now carries the solved alignment — image scale 1.3814, ptY -378, gaps pin 1 {rows 3, pt 36.9} (left header starts lower), pin 9 {rows 1, pt 31} (Power -> Analog group gap), pin 25 {pt 26.1} (D8 -> D7 offset); worst socket-vs-lead residual 0.29 chart units over all 32 anchors (verified by rendering). Note the coupling found while solving: the Replace image box IS the pin band box, so gaps that extend the band also stretch the drawn image — the solve accounts for the final band height (in-group pitch fixes the drawn image height at 2625 units); Align to Rows in the editor solves against the current box, so after adding large gaps it may need a second run.
- Final func popup (2026-12-22, prototypes func-popup-plain-dropdown + func-popup-even-highlight, user "Not bad"): the block popup is rebuilt in a plain style language. Function-set selector = plain dropdown shell (white box, set name as plain text + chevron, fixed 118px wide, 30px high); its menu is a plain list whose items are the real 80x22 set blocks (centred, hover tint, selected = light-blue + inset ring). Text field = plain input (default font, standard border, never painted with set colours). Type row samples are a LIVE DEMO: function sample shows the typed text in the selected set's colours (remap = dashed outline in the set colour), badge shows the first 2 chars uppercased, comment shows the text; spacer sample 52x22 hatched, newline sample square 22x22 at the function block's height. Selection highlight is EVEN: the sample sits in a box with a uniform 4px pad on all sides; the selected box is card-white with a soft shadow (supersedes variant D's segment padding). No captions under types and no per-type note text. Keyboard is a hidden gem (no hint text): Tab / Shift+Tab cycles the block type, ArrowUp/Down switches the set. Remapping checkbox unchanged. The function-set popup shares the language: plain name input (same .plainInput shell), colour controls keep the same handle/radius (7px), Delete + Done on the right with Done as the primary dark button.
- HELD (2026-12-22, user screenshot of Arduino): a proposal to remove anchor dots + leader lines from image Replace rendering (pins as the normal chart; anchors internal only) is NOT shipped — Mingjie wants a prototype first (clean chart + how to add a gap in the Pins section) and will approve or reject it there. Current shipped behaviour stands: Replace draws QFN-style leaders + circled numbers, editor shows draggable anchor dots.
- Unified gap bundle (2026-12-22, user: ship together with the gap implementation; supersedes the HELD anchor entry and the null-slot asymmetric entries above): ONE side model for every 2-sided package — chartSides() in data.js resolves each side to pins in chart order (default split, header columns, or package sidePins). Asymmetric SOT packages no longer carry chartL/chartR null slots: SOT-23-3 sidePins [[1,2],[3]] + pkgGap {2:1, 3:1} (pin 3 middle row = a built-in 1-row gap), SOT-89 [[1,3],[2]] + pkgGap {3:1, 2:1}, SOT-223 [[1,2,3],[4]] + pkgGap {4:1}, SOT-23-5/SC-70-5 [[1,2,3],[5,4]] + pkgGap {4:1}; footprint lr/leadPos unchanged. Effective gap before a pin = pkgGap rows + user pin.gap {rows, pt}, cumulative per side — the same mechanism for built-in offsets and user gaps, all packages (QFN diamond and header grids keep their own geometry; user gaps stay in the data there). Custom board parts may carry pkgCustom.sidePins [[left...],[right...]] (JSON + codec pkgCustom tuple slot 9, append-only) — the Arduino Uno uses [[1..14],[15..32]]. Pins editor: pins grouped under quiet Left / Right headers in chart order (right side reverse number order for perimeter parts; SOT-23-3 Left 1,2 / Right 3; pins beyond the package count trail ungrouped), pin numbers travel with pins. A gap row is a NORMAL pin row (.pinCard shell, same height/zebra) holding settings (Gap label, Rows field, pt field, x) instead of functions/badges; insert via the hover-only "Gap" text action at a row's right edge — nothing is drawn between rows at rest (no seam + widget, no ⇅ button). Row drag: only from the ⠿ grip handle, only within the row's own side group, and only where pin order is user-owned (default split without sidePins/header); blocks/caret/keyboard behaviour inside rows unchanged; package-fixed orders show no grip. Image Replace: anchor dots and leader lines are REMOVED from chart and exports entirely (anchors no longer reorder pins; Align to Rows, the alignment readout, Auto-Space Anchors and the Pin Numbers/Leaders toggles are removed from the editor; image.anchors remains an accepted-but-unused JSON field for old files). Replace pins draw the normal stub + number, layered ON the photo so numbers stay readable. Arduino example: user-supplied photo (rotated 90 CW, transparent background, WebP q90) replaces the CC BY-SA Clic17 photo; alignment re-solved with gaps + precise controls only — scale 1.374, ptX 58, ptY -531, gaps pin 1 {rows 3, pt 21}, pin 9 {rows 1, pt 17}, pin 25 {rows 1, pt -16}; socket-vs-lead residuals <= ~1 chart unit at all four group corners (pin 1/9/14 left, pin 15/24/25/32 right, verified from rendered lead Ys + detected socket fractions); spec/meta now credit "Photo: user-supplied", library copy meta license CC0-1.0.
- Grip unification + drag duplication fix (2026-12-22, user screenshots + bug report): EVERY grouped pin row on EVERY package type carries the ⠿ grip and drags within its side group (default split, sidePins SOT, headers, pkgCustom sidePins) — no per-package behaviour. Package-defined sides store a user drag as state.sideOrder [[left chart order],[right chart order]] (JSON v1 `sideOrder`, codec slot 16, append-only); package defaults unchanged for new parts; default-split parts keep order in state.pins and ignore sideOrder. GAP rows are drag items too: same grip, settings travel with the card and land on the following pin (trailing gap lands on the group's last pin). Pin 0 row carries the same grip greyed out (.pinGripOff, opacity .35, inert) so its number/badges/blocks share the exact column geometry of every other row (Playwright: Pin 0 number x == Pin 1 number x, diff 0). ROOT CAUSE of the 74HC00 drag corruption: commitRowDrag built inDrag as a Set of pin NUMBERS but tested `!inDrag.has(p)` with the pin OBJECT — never a member — so `rest` kept all pins and next = dragged order + all pins duplicated the whole list into state.pins (28 cards, both groups full, duplicate-number warning; chart unaffected). Fix: has(p.n) + dedupe of the committed sequence; pinGroups/chartSides also place each pin at most once (first side wins) so corrupt side data renders once. Regression: node test (source guards + sideOrder round-trips) and Playwright drag 8->9 on 74HC00 (Left 1-7, Right 14,13,12,11,10,8,9, 14 cards, no warning), Arduino gap-card drag (gap before pin 9 -> before pin 11), SOT-23-3 drag (Left 2,1 via override). QFN/QFP editor has no side groups, so no grips there.
- Gap is a TYPE in the block popup (2026-12-22, user: merged into the Add (+) popup for consistency — one entry point, even though the type list grows): type order is Badge, Badge Spacer, Function, Spacer, Comment, Newline, GAP (Gap last, after Newline; also last in the hidden-gem Tab cycle). Selecting Gap swaps the Function Set / Text controls for the gap settings — the SAME controls as the Pins-list gap row (Gap label, Rows number field, pt number field, same clamps rows 0..99 / pt -400..400) — and Done inserts the gap immediately below the current pin row: the gap lands on the FOLLOWING pin in that row's side group (existing gap data model; the gap row renders directly above its owner pin). If the following pin already has a gap, the popup prefills its values and Done updates it (the popup is also the gap edit path). Converting an existing block to Gap removes the block (a gap is a row, not a block); zero rows + zero pt on Done deletes the gap, same rule as the gap row's fields. Outside click never commits a gap (Done only). No following pin (Pin 0, or the last pin of a group) -> the Gap type button is disabled, greyed (.popTypeOff), tooltip "Gap — no pin below in this side", and Tab cycling skips it. The Gap sample is a gap-row miniature (52x22, card surface + hairline border, "Gap" label + two tiny settings boxes), NOT a block; even highlight unchanged. The hover "Gap" text action on pin rows is REMOVED (app.js + CSS) — the popup is the only way in; gap rows keep their in-row Rows/pt/x editing and grip drag. Popup width 390 -> 438 = exact content fit for 7 types (Playwright: type row scrollW == clientW == 416, zero slack). Playwright-verified: insert from pin 1 -> gap card on pin 2 with 2 rows/15 pt directly above pin 2's card, reopen prefills 2/15, pin 4 (last of Left) has Gap disabled, no .gapHover in the list, no page errors. Tests 52/52.
- Image package type (2026-12-22, approved prototype package-modes-v3): the Package type list gains "Image" (pkgCustom.type "IMG", appended to the JSON type enum — codec/JSON stay append-only); its package dropdown holds ONLY "Custom…". An Image part keeps ALL normal Custom fields (Pin Count, Pitch, Lead, Length, Width, Span, Manual/Auto pills, footprint preview, Colors) and its pins render from those dimensions like any Custom package. Rendering: the photo uses the Replace band box, but the body width derives from the Length × Width aspect (like headers) instead of the fixed 0.72 factor, and the drawn body stays UNDER the photo. Image Overlay: uploading a photo while the type is Image starts it centred + auto-fit — mode Replace, fit Contain, Scale 100% (= the contain fit inside the current box), offsets 0; the reset button is renamed "Centre & Fit" and restores exactly that (fit contain + scale 1 + offsets 0, all image types). While scale/offsets are untouched, Length/Width edits re-fit the photo (the renderer fits the current box); once the user adjusts scale/offset, those values persist — no hidden touched flag, the fit rule is the render model itself. Arduino example migrated to Image/Custom with its existing numbers (32 pins, 2.54 pitch, 0.64 lead, 68.6 length, 53.4 width/span) and user photo; re-solved for uniform contain scale: scale 1.732, ptX 73, ptY −531 (socket Y residuals ≤ 0.4 chart units at all 8 measured pins; socket X span is wider than the stub span under uniform scale, so ptX centres it — symmetric ±127 units by design; gaps unchanged).
- Built-in gaps surface in the Pins editor (2026-12-22, user screenshot of a 74HC00 on SOT-23-3: "I don't see gap used for irregular packages. We discussed it should be used anywhere."): package built-in gaps (pkgGap) now render as gap rows in the Pins editor, in the correct side group and position (SOT-23-3: Left gap row before pin 2, Right gap row before pin 3), visually identical to user gap rows. ONE total per pin: a gap row shows the EFFECTIVE total (effGap) and editing/deleting writes that total back as a per-pin override — pin.gapSet {rows, pt} replaces built-in + user gap for that pin only (JSON v1 pin field; codec slot 17, append-only; kept even at 0/0, which is how a built-in gap is suppressed per pin). Without gapSet the addition model (pkgGap rows + pin.gap) is unchanged internally, but the editor never exposes the addition: gap rows, row drag (commitRowDrag) and the block popup's Gap type all read/write totals via gapTotalOf/setGapTotal in app.js. What the editor shows is always exactly what the chart draws.
- Greyed beyond-count rows carry the inert grip (2026-12-22, user screenshot: greyed rows under a SOT-23-3 shift left): ungrouped rows in a grouped Pins list (pins beyond the package count) now render the same ⠿ grip as Pin 0 — present, greyed (.pinGripOff), inert — on pin rows and gap rows alike, so every row in the list shares identical column geometry. Verified in Playwright: Pin 0, active pin 1 and greyed pins all measure number-cell x = 1158 (identical).
- Image Overlay is its own section (2026-12-22, user clarification on the Image-type bundle): the IC Image controls move OUT of the Package section into a new numbered accordion section "3 · Image Overlay" (Package keeps only package fields; the IC Image mode choice leaves Package too). Sections renumber: 1 Part, 2 Package, 3 Image Overlay, 4 Function Sets, 5 Pins, 6 Display, 7 Share. The section summary chip (hdrImgChip) shows No Image / Overlay / Replace; the section has its own help text (the IC Image sentences left the Package help). All control ids unchanged — only the container moved.

## 2026-12-22 — Header fields show ONLY for Header packages (bug fix)
- Repro (Mingjie): Custom Header -> DIP left the Pin Header/Socket options (Positions/Pitch/Numbering/Head/Slot/Strip) on screen for DIP, and the standard fields never came back. Root cause, two parts: (1) the pkg change handler only called syncHeaderCfg() on its header branch, so headerCfg's hidden state went stale after leaving a header; (2) syncCustomPkg() computed isHdr from the stale pkgCustom.type ("HDR") and returned early, so the shape conversion to the newly picked type never ran and customPkg stayed hidden.
- Fix: pkg handler calls syncHeaderCfg() on every branch; syncCustomPkg() converts a stale pkgCustom shape (from pkgType) BEFORE the isHdr decision. Header config shows only for Custom + type HDR; Image custom uses the standard grouped fields (Count/Pitch/Lead, Length/Width/Span) like IC packages.
- Regression: source test "header fields show ONLY for Header packages" + Playwright repro Custom Header -> DIP / Header -> SOIC / DIP -> Header / Image / SOT-23-3, all pass.

## 2026-12-22 — Chart height phantom row (bug fix)
- Repro (Mingjie screenshot): CH32V003F4P6 No Remapping on SC-70-5 — Pins editor Right group = pin 5, Gap 1 row, pin 4 (3 rows), but the chart band rendered 4 rows, a spurious empty row under both sides. Root cause: render.js `hLast(side)` computed a side's bottom as `sideTop[side][rows - 1] + height` — the last GRID row plus the side's TOTAL cumulative gap offset. On any side whose last pin is not on the last grid row, the gaps are counted twice (once in the pin's own sideTop, once via the grid index): SC-70-5 right (pin 4's gap), SOT-223 right (tab gap), and user-gapped Arduino (14-pin left side in an 18-row grid overshot by 4 rows) all over-extended; SOT-23-3/SOT-89 were coincidentally correct.
- Fix: a side's bottom is the max over its OWN pins of (pin top + pin height), floored at the natural last-row height. Chart height = max over sides of (pins + gap rows + pt) exactly.
- Coupling found: the Arduino example's image solve was fitted against the phantom band height (the Replace image box IS the pin band box) — re-solved after the fix: scale 1.732 unchanged, ptX 73 unchanged, ptY -531 -> -378; socket residuals <= 0.4 units at all 8 measured pins. Library mirror updated to match.
- Regression: per-package band-row checks in tests/run.mjs (body-rect height = rows*84 - 16): all five built-in-gap SOTs base = exactly 3 rows, +1 genuine gap row = 4, suppressing the right built-in gap = still 3; verified the test FAILS on the old hLast (SOT-223 base rendered 4). Playwright on the real page: SC-70-5 chart measures exactly 3 rows, pin 4 aligned with pin 3.

## 2026-12-22 — Gap row UI, trailing gaps, Shift+Enter, cross-side drag
- Gap row semantics display: the gap is rows PLUS pt — a visible "+" sits between the Rows field and the pt field, in the Pins-list gap row and in the block popup's Gap settings row alike.
- Gap row actions moved to the row's RIGHT edge in the pin rows' action language (.rowTools, 28px borderless): [duplicate ⧉] [x]. Duplicate copies the gap below itself in the side's item sequence: it lands on the pin that follows the owner (added to that pin's existing total); past the side's last pin it becomes/extends the trailing gap. A trailing gap card's duplicate adds its values to itself.
- Trailing gap (new model): a gap BELOW a side's last pin, stored as state.gapEnd [Left, Right] of {rows, pt} | null (JSON v1 `gapEnd`; codec slot 18, append-only). The renderer extends ONLY that side's bottom by rows x pitch + pt. In the editor it is a normal gap card after the group's last pin (grip, same controls); dragging a gap card to the end of its group now makes it the trailing gap (supersedes the grip-bundle behaviour "trailing gap lands on the group's last pin", which moved the pin instead of extending the side); dragging the trailing card up turns it into a normal gap on the pin it lands before.
- Shift+Enter on a pin row creates a gap below that row (default 1 row + 0 pt when none exists; the new card's Rows field is focused): on the following pin normally, as a trailing gap on the side's last row — the case the + popup's Gap type cannot reach. Works in both keyboard contexts (caret active, and focus on a row's tools). Documented in the Pins section info popup. (Shift+Enter chosen over Ctrl+Enter: fewer browser/OS collisions, matches the editor's Enter family.)
- Cross-side drag: a PIN row can be dragged into the other side group — the card adopts the drop group and commitRowDrag rewrites both sides from the DOM (sideOrder for package-defined sides, the state.pins split for default parts), chart follows; the existing dedupe guards keep exactly one card per pin. Gap cards still drag only within their own side. Pin grip tooltip now reads "Drag to reorder, or move to the other side".
- Playwright-verified on the real page (SC-70-5): drag pin 2 Left -> Right (group flips, chart pushes pin 4 from Y 365 to 449, one pin-2 card, no duplicate hint); Shift+Enter on pin 1 creates the gap before pin 2, on pin 3 (last of Left) creates trailing Left (rows 1); duplicate on pin 4's gap creates trailing Right (rows 1); gap card text shows "rows + pt" with [⧉][x] at the right edge. Tests 56/56.

## 2026-12-22 — Unified popups (Set / Block / Add Set)
- One shell for all three popups, from the approved popups-unified-style prototype: the base .blockPopup rule is the ONLY shell rule (width 438px for the block popup, padding 12, radius 12, gap 10); the 320/430 width overrides are deleted. Set popup keeps its own 288px class rule; the library popup gets a content-fitted 408px class rule (.libPopup: 4 highlight boxes of 88 + gaps + track padding + shell padding).
- A label on EVERY field: Set popup gains Preview / Set Name fields (colour row keeps its top labels), the block popup's Type row becomes a labelled field, the library popup's groups are labelled "Predefined Sets" and "Define a Custom Set" (the "Add predefined sets, or create a custom one:" title and the "…or define a custom set:" line are gone).
- ONE selection everywhere — the even highlight (sample/chip in a .popHl box, uniform 4px pad; selected = box raised card-white with the soft shadow): type samples (already shipped), the set dropdown's selected item (grey track behind + white box; the blue fill + inset ring are gone, items left-aligned), and the library grid (chips now sit in .libCell buttons with .popHl boxes on the same grey track as the type row; chosen = white box, NO ink ring; already-added = chip at 45% + corner check, the only check in the system, meaning "already yours").
- Custom set name is a PLAIN input (never painted) with the live preview chip beside it (.popCustomRow); the painted .customSetInput is gone.
- Diagnosed fixes folded in: (1) .popSetWrap dead height — the wrap is a child of the COLUMN flex .popField, so flex:0 0 118px set its HEIGHT basis (118px wrap around a 30px button = the dead white space in Mingjie's screenshot); now flex:none + width:118px, and the older flex:0 0 132px rule is deleted (Playwright: wrap 118x30, field 48 = label + 30px control). (2) Newline sample: the duplicate 26x26 .popSample.tNewline rule is deleted — exactly one rule, 22x22 (Playwright: newline 22x22 == function sample height). (3) Palette swatches tighten to 24px in a 7-col grid (padding 8, gap 4).
- Reconciled onto remote e262ce8: the local WIP tree was based on an older main (and its css/style.css was corrupt at the .blockPopup base rule), so only the popup changes were ported; header-leak fix (5fc8d85), phantom-row fix and the gapEnd bundle are untouched. Playwright on the real page: highlight padding L/R/T/B = 4/4/4/4 in all three popups (type sample, dropdown item, library chip); widths Block 438 / Set 288 / Library 408. Tests 57/57.

## 2026-12-22 — "+ New" button (fresh blank design)
- The nav gains a "+ New" button immediately BEFORE Examples (Mingjie: top priority so he can build an image pinout from the beginning; placement agreed in chat: top nav, a document-level action like Download/Open JSON). It loads `blankExample()` (js/data.js): the generic example's own defaults — SOP-8, the same 9 function sets — with all sample content removed (part name cleared with a "Part name" placeholder, marking [], spec "", all 8 pin rows empty).
- Confirmation: if the current canonical state differs from both the blank state and the untouched generic example, a site-modal (same .modalBack/.modalCard pattern as the set-cleanup confirm, Cancel as safe default) asks "Start a new pinout?" and states plainly that the replaced draft can't be brought back with Undo — load() resets the Undo history, so Undo does not survive a load; the modal advises copying the share link or downloading JSON first. On the blank state itself or the untouched generic example, New applies immediately with no modal.
- After New: load() saves the fresh draft and the share-link update rewrites the URL hash to the fresh state's link; the Part section opens and the Part Name field takes focus.
- Dropdown handle audit (2026-12-22, user screenshot of the block popup's Function Set dropdown: "Fix the dropdown handle"): every dropdown in the three unified popups now follows the single handle spec exactly — 24px zone (--ctlZone), full control height (align-self:stretch), 1px divider var(--line), ONE 14x14 chevron (path M5 9l7 7 7-7, stroke-width 2.6, round caps), whole control clickable, chevron rotates 180 when open. Two gaps closed: (1) DD_SVG's stroke was hard-coded #7a8a99 — now stroke="currentColor" and .ddHandle paints color:var(--muted), so the chevron follows the theme token everywhere DD_SVG is used; (2) no handle rotated on open — the set dropdown's wrap and every colour control's wrap now carry .menuOpen while their menu is open (synced in the toggle paths, incl. swatch-pick close and outside-pointerdown close), and .menuOpen rotates the chevron. Playwright-measured on the real page: block popup handle 24 wide x full height, divider 1px var(--line), chevron colour = var(--muted); open state transform = rotate(180).

## 2026-12-22 — Dropdown handle: a zone of the control, never a chip (correction)
- Mingjie's screenshots of all three unified popups: the chevron still read as a small separate rounded mini-button floating at the right of the control, not the approved prototype's handle zone. Two root causes, both in css/style.css: (1) the colour controls' handle is a <button class="caret ddHandle">, and the global compact rule `button{border-radius:5px}` was never reset for it — the 5px radius rounded the ends of its left border (the divider), detaching the line from the control's top/bottom edges so the zone read as a floating pill; (2) the Block popup's set dropdown (.popSetBtn) never pushed its handle to the right edge — .ddLabel did not flex, so the handle sat right after the label text with ~46px of dead control behind it (Playwright: handle right edge 46.11px short of the control's right edge).
- Fix (CSS only): .ddHandle gains `border-radius:0;background:transparent` — a handle can never carry its own radius/background chip, whatever element renders it; .popSetBtn .ddLabel gains `flex:1;min-width:0` (the prototype's .ddName{flex:1}), so the handle zone is flush at the control's right edge. The handle spec itself is unchanged: 24px zone (--ctlZone), height = control inner height (align-self:stretch), divider = the handle's own 1px left border in var(--line), 14px chevron, rotates 180 on open.
- Playwright on the real page, all three popups, closed state: Block popSetBtn handle 24 x 28 in the 30px control, right/top/bottom offsets all 1px (the control's border); Set popup Background/Text and Add Set Background/Text colour handles identical (24 x 28, offsets 1/1/1, computed border-radius 0px, background transparent — the caret buttons previously computed border-radius 5px). Close-ups match the approved prototype (popups-unified-style.html) handle-for-handle. Regression asserts added to the "unified dropdown handle" test in tests/run.mjs; check.sh 59/59.

## 2026-12-23 — Image type pt area + no leads; "Auto" in the Package title bar (user, top priority, piece 1 of 2)
- Image package type: Lead and Span are GREYED OUT (disabled inputs + steppers + labels dimmed; values ignored). Leads are HIDDEN everywhere for the type: the footprint preview and the footer package-dimension drawing draw the body rectangle + Length/Width dimensions only (pkgOf flags `img:true`; footprintBox stub = 0), and the pinout chart draws no lead stubs — pin numbers are plain theme-ink text centred in the stub slot, layered over the photo (no lead numbering: numbers never sit on a lead).
- Length/Width are PT for the Image type (unit zones switch mm -> pt in the editor): the pinout chart's body area is EXACTLY Width pt wide (pkgW = pkgCustom.bodyW, no ratio derivation, no even-rounding) x Length pt tall (bodyL), top at the first band top. New Image parts default to Width 300 pt x Length 450 pt (a mid-size IC body in chart units); pitch stays mm. The drawn area rect is the body for this type (shown with or without a photo).
- "Reset All to Auto" moved out of the Custom fields into the Package section TITLE BAR as a small button labelled "Auto" (user asked Reset-or-Auto; "Auto" chosen: it matches the per-field Auto pills and reads as state, not destruction). Shown exactly when the grouped Custom fields are (Custom, non-header); implemented as #pkgAutoWrap in the summary, visibility via inline display from syncCustomPkg. For the Image type, Reset restores the pt defaults (only Pitch derives; typing removes a field's Auto key as everywhere).
- Body aspect for overlay packages (user confirmation, measured 2026-12-23): the chart body height is the pin-band height and its width derives from the Length x Width ratio (pkgW = band height x bodyW/bodyL, rounded to even) — a Custom SOIC 3.9 x 4.9 mm renders 254 x 320 (ratio 1.2598 vs true 1.2564, 0.3% — the even rounding), LM358's DIP-8 body 1.5385 vs 1.5433 (0.3%). The overlay is clipped inside that body. Pre-existing clamp: pkgW is held to [150, 300], so extreme ratios (e.g. 4 x 10 mm) render at the clamp instead of the true ratio — recorded, not changed in this piece.
- Arduino Uno pkgCustom migrated to the pt area in THIS piece (900 pt wide x 1564 pt tall = the old band height its photo solve was fitted to); its image fit/offsets are re-solved in piece 2 (the overlay rework) — until then the photo is contain-fitted into the correct area but the sockets are not yet aligned.

## 2026-12-23 — Image Overlay rework (user, top priority, piece 2 of 2)
- The "Image missing — open the JSON" placeholder is REMOVED entirely: render imageEl returns "" when there are no bytes; the canonical `missing` flag is gone (accepted on input, never emitted); the editor note and the Share warnings no longer mention a placeholder — a link without an image copy renders the chart with no image, stated plainly.
- Image field row: read-only FILENAME field (image.name, stored in JSON/draft, not in share links) + Browse button (creates the image object if none) + x remove button. The Mode segmented control (None/Overlay/Replace) is REMOVED — mode is IMPLICIT and derived in canonicalizeState: pkgCustom.type IMG -> "replace" (area), anything else -> "overlay" (clipped inside the IC body). A stored mode in old files is accepted but ignored.
- Fit control: Fit / Stretch / Custom. Fit (default) = contain into the area, ratio kept, scale/offsets ignored. Stretch = fill both axes. Custom = scale/offsets apply (contain inside the scaled box). Legacy migration in canonicalizeState: contain -> fit (identity transform) or custom (real transform stored); cover -> custom; transformed legacy stretch -> custom (its offsets now meet-fit — the one accepted legacy rendering change). Codec fit indices remapped append-only in meaning: 0 stretch (unchanged), 1 fit (was contain), 2 custom (was cover).
- Move X/Y use MATH coordinates: +X right, +Y UP. The renderer converts (cy terms subtract offsetY/ptY); the chart drag converts too (dragging up increases Y) and drag/wheel switch Fit to Custom (the transform is ignored in Fit/Stretch). Stored ptY/offsetY are math values from this change on: the Arduino example was migrated ptY -378 -> +378 (old y-down), LM358 unaffected (identity transform). Pre-change external files/links keep their numbers and flip vertically — accepted, pre-publication.
- Opacity is its own row (was mixed into the Offset row). Flip X and Flip Y are separate toggles (canonical flipX/flipY; legacy `flip` accepted as flipX; flipY rides share links in imageExt's optional 4th element, omitted when false; the image name is not carried in links).
- Arduino Uno re-solved for the exact area: pkgCustom 900 pt wide x 1564 pt tall (1564 = the old band height its solve was fitted to), image fit Custom, scale 2.0246, ptX 73, ptY +378 — drawn photo rect matches the previous solve to 0.1 units; worst socket-vs-lead residual 0.42 chart units (was 0.40). LM358 renders byte-identical geometry (Stretch inside the DIP-8 body). Library mirrors updated to match.

## 2026-12-23 — Image type: ONE mm scale (pt area replaced same-day), transparent body, QFP-style numbers (user, top priority)
- The Piece-1 pt stopgap is REPLACED: for the Image type, Pitch / Length / Width are all mm again — the board's real dimensions. Geometry (renderSVG `imgK`): the pitch defines the pin row height; the scale k (pt per mm) = the chart's pair pitch (LINE_H + 16 — 84 pt at the default block height 50, the reference used) / pitchMm. The image area is Width × k pt wide by Length × k pt tall — the SAME k as the rows, so a photo whose sockets sit at the real pitch lands on the rows by construction. Pins anchor at the TOP of the area (area top = first band top, as before); pin span (rows incl. gaps, each = one pitch) shorter than Length leaves empty board below; Fit/Stretch/Custom transforms from Piece 2 unchanged. Defaults for a new Image part: Pitch 2.54 mm, Width 50 mm, Length 70 mm. Editor: Length/Width units stay mm for IMG (the mm→pt unit switch is gone); Lead/Span stay greyed out; only Pitch derives via Auto.
- Package body TRANSPARENT by default for the Image type (user addition): the photo IS the body. `PKG_COLORS` gains "Transparent": "none" (pickable for any package; editor swatch = checkerboard). Canonical default: an IMG part whose input never picked a package colour canonicalizes `pkgColor` to "Transparent" instead of "Black" (format.js); an explicit colour — incl. "Black" — is respected and fills the area. Renderer: the area rect and the footprint/preview body use `imgFill` (explicit colour or "none"); switching to Image in the editor sets Transparent when the colour is unset or the default Black. Themes with a forced body colour still win, as for any colour.
- Pin numbers for the Image type use the QFP fanout style (user clarification, replacing Piece 1's plain text in the stub slot): number in a CIRCLE (r 24, band-edge, centre in the stub slot) with a leader line to the pin's row position on the area edge — same geometry as the QFN/QFP branch (the 45° bend degenerates to a straight horizontal line, the area-edge point being (pkgX, ly) / (pkgX + pkgW, ly)); drawn over the photo via leaderOut. The old "no leader lines" test expectation is inverted for IMG.
- Arduino Uno migrated: pkgCustom Pitch 2.54 / Width 53.4 / Length 68.6 mm (its real dims), span 53.4, pkgColor "Transparent"; photo re-solved under the new scale — fit Custom, scale 1.1323, ptX 73, ptY +730.3 (math coords). The drawn photo rect is IDENTICAL to the previous verified solve (x 561.9, y −667.1, 1822.2 × 2568.8, scale 3.1635), so socket-vs-lead residuals are preserved: worst 0.44 chart units over the 8 measured pins (was 0.42). Library mirror updated identically. Note: a Piece-1-era pt draft (one-day experiment, only the shipped Arduino existed) opens with its pt numbers read as mm — re-enter Length/Width in mm.

## 2026-12-23 — Block popup: two-row Type layout (prototype block-popup-2row v3, approved)
- The block popup's Type area is TWO rows on one shared column grid (`.popTypeRow`, grid columns 34 / 88 / 88 / 30 = sample + the uniform 4px highlight each side; each row carries its own grey track). Row 1: Badge (26×26), Function (80×22), Comment (80×22), Newline (22×22). Row 2: Badge Spacer (26×26 dashed), Function Spacer (80×22 dashed, hatched — was 52 wide), Gap (80×22 dashed with ↕ — same size as Function/Comment, supersedes the 52×22 gap-row miniature). Comment sample returns to 80 wide (was 68). No row captions, no Quick Add row. Columns align: Badge over Badge Spacer, Function over Function Spacer, Comment over Gap.
- Mouse: row 1 click SELECTS (edit below, then Done — unchanged). Row 2 click INSERTS at once and closes — those types have no content to edit. A Gap click commits the prefilled values (the following pin's current effective total, or 1 row + 0 pt when none) and the gap is then edited in the Pins-list gap row, like a Shift+Enter gap; this supersedes the "select Gap, set Rows/pt, Done" mouse flow of the gap-type entry above (the popup's gap settings row still exists for the keyboard path and for editing via Tab + fields + Enter).
- Keyboard (hidden gem, unchanged in spirit): Tab / Shift+Tab cycles the selection through ALL 7 types in row order (Badge → Function → Comment → Newline → Badge Spacer → Function Spacer → Gap, skipping a disabled Gap) and only ever SELECTS — Tab never inserts, and Tab now also cycles out of the gap Rows/pt fields instead of leaving the popup. Enter confirms: row 1 = select + focus the fields; row 2 = insert (the focused button's native click, or Enter in the gap fields committing their values).
- Everything else in the popup is the shipped unified design (plain set dropdown with unified handle, live-demo samples, even 4px highlight, Remapping in the footer, Delete/Done; popup width stays 438).
- Playwright on the real page (28 checks, all pass): sample sizes exact (26×26 / 80×22 / 80×22 / 22×22 / 26×26 / 80×22 / 80×22), column centres aligned (badge=function-spacer pairs within 0.6px), highlight pad 4/4/4/4, Tab cycle visits all 7 and wraps with no insert, Enter on Gap inserts {1 row, 0 pt} on the following pin, click Gap / Function Spacer / Badge Spacer each insert + close, Gap disabled on a side's last pin, no page errors. Tests 60/60.

## 2026-12-23 — Image scale fix: height-driven Fit, photo cropped to the board outline (user, highest priority)
- Symptom (user report): rebuilding the Arduino pinout by hand, the scale "is not correct, although it works in this size" — the user had to enter Length 77.5 x Width 55.2 mm for a board whose real size is 68.6 x 53.4 (drawing: 68 x 53), i.e. fake dimensions, plus leading gaps, to make the photo's sockets land on the rows. His guess: "the pin row is not responsible to the pitch, that's why I had to scale the body shorter."
- Root cause, three layers (code evidence in render.js): (1) The ROW grid never reads the mm pitch — pair pitch is the fixed LINE_H + 16 (84 pt at the default block height); pitch enters only through imgK = pair pitch / pitch, which sizes the AREA. Rows and area agree only if the image maps board-mm to chart units at exactly k. (2) Fit was SVG contain (preserveAspectRatio "xMidYMid meet") into the area box, so the displayed vertical scale = min(areaW/iw, areaH/ih) in px terms — it equals k only when the image aspect equals the area aspect AND the image frame is exactly the board outline. The shipped photo fails the second: its 576x812 frame includes the USB/power-jack overhang above the PCB; the board outline inside it measures 555x717 px (alpha midpoint), so the frame spans ~77.7 mm of board space at the sockets' measured 10.67 px/mm (socket pitch 27.10 px per 2.54 mm, template correlation over all 32 sockets). Contain with true dims maps that frame onto 68.6 mm -> displayed pitch 75.7 pt instead of 84 (cumulative drift). The user's 77.5 mm is precisely the photo's implied length (68.6 x 812/716 = 77.8, refined by his aspect fit) — the fake dimension was compensating for the photo frame, and every previous "verified" solve (uniform scale 3.1635) had quietly done the same. (3) Anchoring: area top = first band top, first pin centre 34 pt below it (pair top + 8 + LINE_H/2 - 8 rel. band); a leading gap must encode (first socket depth - 34) in displayed-scale units, which is only knowable when the displayed scale is k — hence gaps alone could not fix it either.
- Fix (render.js imageEl): for the Image package area ONLY, Fit is now HEIGHT-DRIVEN — displayed image height = area height (Length x k) exactly, width = height x image aspect, centred horizontally; the element box ratio equals the image ratio so nothing is stretched. IC overlay rendering is byte-for-byte the old paths (contain/stretch/custom). The invariant displayed pitch == row pitch now holds by construction whenever the image frame is the board outline and Length/Width/Pitch are the board's true values. Natural size: image.iw/ih (new canonical fields, set at upload in app.js — canvas size, or viewBox for SVG — and backfilled on load for older files; SVG bytes can also supply the aspect from viewBox at render time). Without known dims the area Fit falls back to contain (documented). iw/ih ride share links as imageExt's optional 5th/6th elements (append-only; lengths 3/4 still decode).
- Arduino example rebuilt on the fixed model: photo cropped to the measured board outline (555x717, WebP q90, 110 KB), dims from the user's dimension drawing 68 x 53 mm (outline 68/65.5/65/62.5 x 53/50.5, holes 3.2, pitch 2.54), span 53, fit "fit", transform identity (scale 1, ptX/ptY 0). Gaps from least-squares group fits over the 32 measured socket centres: pin 1 {11 rows, -40 pt}, pin 9 {1, 8}, pin 15 {7, -10}, pin 25 {1, -24} (pin 15 gains the right side's own leading gap; the old file had none — the Custom transform used to absorb it). Residuals (socket vs lead Y, all 32 pins, rendered): 68 x 53 -> max 5.11, RMS 2.60 units; 68.6 x 53.4 -> max 7.78, RMS 4.34 (same fit procedure) — the drawing dims fit the photo better, so 68 x 53 is used; the residual floor is the photo's own ~1% scale non-uniformity (pitch-derived 10.67 px/mm vs outline-derived 10.54 px/mm), inside the ~15-unit socket radius. Library mirror updated identically. The user's own 77.5 x 55.2 variant still renders sensibly under the new Fit (displayed pitch 85.5 vs 84, +1.8%; group-end residuals up to ~16 units with his gaps) — it remains the workaround, now unnecessary.
- Verification: check.sh 60/60 (the Arduino test now asserts all 32 socket residuals <= 6.5, image height = Length x k, iw/ih JSON + codec round-trips, synthetic height-driven geometry; three lead-Y gap assertions updated to the new gaps 306/176/144). Playwright on the real page: Arduino example loads with no page errors; the DOM image element measures 1740.7 x 2248.8 (height = 68 x 84/2.54 exactly) and the same 32 residuals (max 5.11, RMS 2.60) reproduce in the browser; zoomed screenshots show every leader line landing on its socket row.

## 2026-12-23 — Simplified pin header/socket config (prototype header-simplified v3 / layout D, approved)
- Top row squeezed (layout D): while the Header family is active, the Package row becomes Type / Kind / Package in ONE row with labels on top and the side label dropped; Kind (Header/Socket) is a select in that row (was segmented buttons inside the config). Columns 88 / 92 / rest: the mock's 84px Type column ellipsized "Header" in the real browser's native select (verified on the page at 84/88/92 — 88 is the smallest that fits), so Type ships at 88; Kind stays 92; Package takes the rest because its values are the long ones. Nothing truncates.
- The config is ONE Pins group. Fixed (a named HDR variant is chosen): only Pitch + Lead Size + Numbering (under Pins). Custom (Package = Custom…): the count is [1 | 2] rows × [N] per row inside the Pins group — the [1|2] selector replaces the old Rows row/control — plus Pitch, Lead Size, Numbering. Numbering is a segmented Odd / Even | Sequential control under Pins in BOTH states and stays visible/enabled at 1 row (previously a select, disabled for 1×N). Fixed vs Custom is editor-only state (`hdrCustomMode`): set by the dropdown choice, derived on load from whether rows × positions matches a named variant; a non-variant size now also displays as "Custom…" in the dropdown (previously it fell back to the first variant).
- Removed fields: Positions, the pitch preset dropdown (Pitch is one plain mm field; editing it re-derives every preset dimension, as the old dropdown did), Head □ / Slot □ (replaced by the single Lead Size field = head for Header, slot for Socket), Width/Row, Height, Post/Sock. Those sizes are DERIVED from the pitch presets and shown as one read-only line under Pins ("Derived from pitch — Strip 2.54 × 2.5 mm · Post 6 mm" / "· Socket height 8.5 mm"). The preview dimension list (Body/Pitch/Head □/Strip/Post) is unchanged.
- Pin 1 marker: ALWAYS shown — the checkbox is gone and canonicalize forces `pin1: true`; a stored `pin1: false` in an old file/link is accepted and upgraded (codec tuple unchanged, still 13 slots; JSON keys unchanged — head/slot/stripW/stripH/post/socketH/rowSpacing all still canonicalize from the presets, so old files and links load identically apart from the forced marker).
- Colors always present for headers: Lead + Package editable, Marking GREYED OUT (disabled, hatched) and the Part section's silkscreen field + rotate button DISABLED — a header has no body to print on. Both restore when leaving the Header family.
- Pre-existing crash fixed in passing (found by this bundle's Playwright run, reproduced on pristine 17bc75e): switching a 2-row header to 1 row killed buildPins — `pinGroups()` passed headerColumns' null left-column slots (1×N) through as pins and the card builder read `pin.n`. The `once` guard now filters nulls, same as chartSides' guard. Regression asserted in tests.
- Verification: check.sh 61/61 (new test "simplified header config" + the header-leak test still passes verbatim). Playwright on the real page, 31/31: fixed HDR-2x8/HDR-2x20 show only Pitch/Lead Size/Numbering with the count cell hidden, Type/Kind widths measure 88/92, derived lines for Header (Post 6 mm) and Socket (Socket height 8.5 mm, Lead = slot 0.7), Custom shows [1|2] × [20] carried over, rows 2→1 gives 20 pins with Numbering still visible, Marking/silkscreen disabled in-family and re-enabled after, and the leak regression (Header → DIP hides headerCfg, DIP Custom restores the standard grouped fields, back to Header restores header fields) — no page errors.

## 2026-12-23 — Gap duplicate simplification: independent entries, no accumulation (user)
- User report on the shipped (e262ce8) behaviour: "the duplicate gap accumulating to the last. Let's simplify the duplicate behavior, it only add duplicate itself and place the new one below itself, do [not] accumulate." The old duplicate added the copied value into the FOLLOWING pin's total, and past the side's last pin it became/extended the trailing gap; the trailing card's own duplicate added its values into itself.
- New model: a pin's gap is a SEQUENCE. Entry 0 is the main gap (stored as today in pin.gap / pin.gapSet; for a pin without extras it is the effective total, built-in inclusive). Entries 1.. are independent extra rows in the new pin.gapList [{rows, pt}, ...], created ONLY by duplicating a gap card. Duplicate inserts an identical entry directly below the original in the same pin's sequence — it never merges into the following pin's total and never creates/extends the trailing gap. Each entry is its own editable card (Rows/pt fields, x removes that entry only); the editor renders one card per entry (gapSeqOf/setGapSeq in app.js), and a 0/0 entry never shows. The chart sums the whole sequence in effGap (data.js), so rendering is byte-identical for the same total.
- The trailing gap card loses its duplicate button (only x remains): it is the last item of its side, so there is no row below it for an independent copy to land on. Dragging keeps the old transport shape, generalised to sequences: cards travel in DOM order, the first landed part combines with the target pin's built-in as its main entry and the rest become its extras; a sequence dragged past the last pin still sums into the single gapEnd value (drag-only merge — gapEnd holds one value). The block popup's Gap commit now writes the pin's whole gap as the single main entry via setGapSeq (extras fold in — the popup edits the total at once, as documented there).
- Data: JSON v1 pin key `gapList` (zero entries dropped in canonicalization); share links carry it in codec slot 19 (append-only; older links decode unchanged). Undo/redo are state snapshots, so a duplicate is exactly one undo step (Playwright-verified).
- Verification: check.sh 62/62 (new test "gap duplicate simplification": effGap sums, canonical/JSON/codec slot-19 round-trips, render equivalence, source guards against the old accumulation paths; the two older source-guard tests updated to the new write paths). Playwright on the real page (DIP-8, gap {1 row, +10 pt} before pin 2, {1, 0} before pin 4, trailing Left {2, 0}): duplicate pin 2's gap -> two separate cards both {1, 10} stacked before pin 2, pin 3 still gapless, chart pins 2-4 shift by exactly 94 (= 84 + 10) with pin 1 and the right side unmoved; duplicate pin 4's (last of Left) gap -> second card before pin 4, trailing gap unchanged at 2 rows; the saved draft decodes to pin2.gapList [{1, 10}], pin4.gapList [{1, 0}], gapEnd untouched; one Ctrl+Z undoes exactly the last duplicate, redo restores it; no page errors.

## 2026-12-23 — Add Set popup: custom set live preview chip restored (user: "preview for custom set lost, fix it later")
- Symptom (user screenshot): the Add Set popup's "Define a Custom Set" area showed the name field and the Background/Text colour controls but NO preview — the custom set's colours could not be seen before adding.
- Root cause: the preview chip existed in the DOM (chipPrev, an 80x22 .setChip beside the name input in .popCustomRow) but was rendered OUTSIDE the popup. `.blockPopup .plainInput{flex:none;width:100%}` (later in style.css, equal-or-winning specificity) defeated `.popCustomRow .plainInput{flex:1;width:auto}`, so the input took the full row width and pushed the chip past the popup's right edge (Playwright on pristine 3486f60: popup 408 wide, chip at x-offset 403, i.e. starting at the edge and extending 80px beyond it).
- Fix: one CSS rule raised to `.blockPopup .popCustomRow .plainInput{flex:1 1 auto;width:auto;min-width:0}` so the input flexes and the 80x22 chip sits beside it inside the popup. The chip's paint() now writes the typed name into its .chipLabel child (same ellipsis styling as every other chip) instead of replacing the chip's textContent. Placeholder text is "CUSTOM" when the name is empty; Background/Text dropdown changes repaint it live, as typing already did.
- Verification: check.sh (new source assert for the winning rule + chipLabel paint). Playwright on the real page: chip fully inside the popup bounds at 80x22, typing a name updates the chip text, changing Background and Text colours repaints the chip's background and text colour live; screenshot bundle24-addset-preview.png.

## 2026-12-23 — QFN/LQFP/TQFP fanout: horizontal straights minimized, derived fanout zone (user)
- User (screenshot of a 64-pin QFP diamond): "Minimize the fanout where have parallel horizontal lines for QFN, LQFP, and TQFP packages. Do not change the line angle, no line go back, just minimize the straight part."
- Geometry: with the pad point on the diamond edge and the pin's row both fixed, the 45° diagonal fixes the bend, so a line's horizontal straight is exactly (bend − circle). The only freedom is the circle column, i.e. the fanout zone width (stubW, the stub slot the circles sit in). It was max(180, sd × 22) — sized by pin count, leaving straights of avg 402 / max 485 units on a 64-pin part.
- Now stubW is DERIVED per part in renderSVG (never more than the old formula): the smallest width for which every fanout line keeps (a) a horizontal straight of at least the circle radius (24) — the bend never hides under its own disc, the line always leaves the disc horizontally before bending; (b) its disc clear of the diamond edges (centre-to-edge ≥ 28); (c) its disc clear of every other line's segments (≥ 27). Clearances grow monotonically with stubW, so a binary search finds the minimum. Angles, pad-centre landings and bend order are untouched — no line crosses or goes back (shrinking a horizontal can only remove crossings, never add one).
- Measured before → after (min/avg/max straight): LQFP-64 and QFN-64: 319/402/485 → 24/107/190. QFN-48/LQFP-48: 231/292/353 → 24/85/146. Real examples CH592F/CH591F (QFN-28): 106/139/172 → 25/58/91. Diagonals verified exactly 45° and segment-pair crossings = 0 across QFN-16…TQFP-144 in the new regression test ("bundle: QFN/LQFP/TQFP fanout").
- Scope: only the 4-sided (isQFN) fanout. The Image-type leaders reuse the circle style but are degenerate horizontals (endpoint at the row's own height, no diagonal, straight already = 38) — nothing to minimize. Header leaders keep their own geometry. When a part's rows outgrow the diamond (many multi-line pins), the derivation reaches the old width and returns it unchanged — the pre-existing bend-behind-circle geometry of such parts is untouched by this bundle.
- Verification: check.sh 63/63 (62 before + the new fanout test). Playwright on the real page (local server, served modules imported in Chromium): LQFP-64 min/avg/max 24/107/190, QFN-48 24/85/146, CH592F 25/58/91, no page errors. Screenshots bundle25-fanout-{qfp64-before,qfp64-after,ch592f-after}.png.

## Overlay Rotate in 45° steps (2026-12-23, queue item)
- The Image Overlay Rotate dropdown now offers 0/45/90/135/180/225/270/315 (was 0/90/180/270). Same native select, unified control style unchanged.
- Storage stays a plain number of degrees: the codec already carried `rotate` raw (imageExt), and render.js already applied it generically (`rotate(angle cx cy)` about the image centre in imageEl), so no format or render change was needed. The one real change beside the option list: canonicalizeState in format.js clamped rotate to the old 4-value set (anything else became 0) — it now keeps any normalized multiple of 45 and still falls back to 0 for non-multiples, so old files/links with 0/90/180/270 are untouched and a stored 45 survives a round-trip instead of being silently reset.
- Verification: check.sh 64/64 (63 before + new test "bundle: overlay Rotate in 45-degree steps": all 8 options present, canonical keeps all 8, -90 → 270, 405 → 45, 30 → 0, SVG carries rotate(45), share link keeps 315). Playwright on the real page with the LM358 example: options exactly the 8 values; setting 45 gives the chart image transform `rotate(45 1400.0 373.2)`, 315 likewise; the downloaded SVG carries the same rotate(45 transform; no page errors. Screenshot bundle26-rotate45.png (overlay artwork visibly diagonal inside the DIP-8 body).

## Pins LEFT/RIGHT group headers: one fixed height (2026-12-23, queue item)
- User (screenshots of the Arduino part's Pins list): "Left and right should have the same height." The two `.pinSideHdr` rows rendered at different heights in his browser.
- Root cause: both headers are the same element with the same class, but the class set no height and no line-height — the row's height was derived from the platform font's line box (`line-height: normal` on an 11px label, `padding:6px 8px 2px`), so the rendered height depended on the OS/browser font metrics instead of a defined box.
- Fix (shared class only, no per-side or per-package rules): `.pinSideHdr` is now a fixed box — `height:24px; line-height:1; padding:0 8px; display:flex; align-items:center` — same font, weight, letter-spacing, colour and background as before. Every group header on every package type (2-sided, header, image) uses this one class, so Left and Right are pixel-identical by construction.
- Verification: check.sh (new source assert for the fixed box). Playwright on the real page: 74HC00 (DIP-14) and Arduino Uno (image part) both measure Left = Right = 24.0px bounding height, gaps to neighbouring rows 0; no page errors. Screenshot bundle27-side-headers-equal.png.

## Gaps on headers: one row/gap path for every package (2026-12-23, queue item)
- User: "Gap should work on every package, including headers" (his test: Arduino pins on a 2×N header with gaps 3 rows + 21 pt and 1 row + 17 pt in the editor, but the header chart rendered evenly spaced) and the standing rule: "The render to the pin row and gap should be always consistent for any type of package."
- Root cause: renderSVG's gap machinery was gated `gapMode = !isQFN && !hdr` — header parts never computed sideTop/sideLead, so bands, leaders and body cells all fell back to the uniform pair grid (leadY) and pin gaps stayed in the data only. The side MODEL was already unified (chartSides/headerColumns in data.js, shared with the editor, which is why gaps appeared to work there); only the renderer's geometry consumption excluded headers.
- Fix (unification, not a header patch — two edits in js/render.js): (1) `gapMode = !isQFN` — header columns now flow through the same per-side cumulative gap offsets (effGap: pkgGap + pin.gap + gapList), side tops, hLast body-bottom and gapEnd trailing-gap extension as every other 2-sided package; only the QFN diamond keeps its own geometry. (2) The header body cells (posts/slots) are drawn per pin at that pin's own sideLead Y — the same Y its leader line lands on — instead of the rigid leadY(r) grid; loop order unchanged, so with no gaps the output is byte-identical (verified: all 13 examples × both views + the generic example render byte-identical before/after). A column slot with no pin draws no post. The footprint top view is untouched (physical part drawing; gaps are a chart-row concept). Numbering modes (odd-even/sequential) and 1×N flow through headerColumns as before.
- Verification: check.sh 65/65 (64 before + new test "bundle: gaps on headers"). Measured on the real renderer: Pi HDR-2×20 gap {1 row, +17 pt} before pin 9 shifts left-column pins 9…39 by exactly 101 and nothing else; same on the right column (pin 20); {3 rows, +21 pt} shifts by exactly 273; the DIP-14 (74HC00) control with the same gap shifts identically (101); gapList extra entry adds exactly 84 more; gapEnd {2 rows} on the left column grows the chart height by exactly 168; HDR-1×8 and sequential numbering verified through the same expectation. Playwright on the real page: Pi example + gap, break visible at the right pin; screenshot bundle28-header-gap.png.

## Image Overlay: Scale/Move only in Custom fit; section text cut (2026-12-23, queue item)
- User: "I found the scale and offset are not used when fit can stretch, so only show them for custom." and "Too many text in the image overlay section, simplify them."
- (A) The renderer (imageEl in render.js) applies im.scale / ptX / ptY / offsets only in the "custom" branch — Fit and Stretch ignore them. syncImageCfg now toggles the `hidden` property of the Scale row, the Move row and the move hint (`#imgScaleRow` / `#imgMoveRow` / `#imgMoveHint`, ids added in index.html) on `im.fit === "custom"`. Only the rows hide — the values stay in state untouched (verified: Scale 150% and Move X 40 survive a Custom → Fit → Custom round-trip), and dragging/wheeling the chart image still switches Fit to Custom, which brings the rows back.
- (B) Text cut, before → after: the closing paragraph ("No mode to pick: on an IC package the image is an overlay clipped inside the body … without one the chart simply shows no image.", ~135 words) is REMOVED from the section — the full explanation already lives in the section's info-popup help text, unchanged. The move hint "Math coordinates: +X moves right, +Y moves up. Scale and Move apply in Custom fit (drag the image to move it, wheel over it to scale)." becomes "+X right, +Y up — or drag / wheel on the chart." The one-line status "Image loaded (N KB in JSON)." stays (dynamic status, not explanation). Field labels unchanged.
- Verification: check.sh 66/66 (65 before + new test "bundle: overlay Scale/Move rows only in Custom fit; section text simplified"). Playwright on the real page (LM358 example): Fit and Stretch hide all three elements, Custom shows all three, values preserved across the round-trip, no page errors. Screenshots bundle29-overlay-{custom,fit}.png.

## Arduino example: user's own latest photo adopted (2026-12-23, queue item)
- User uploaded his own Arduino_Uno_Rev3.pinout.json (latest: Arduino_Uno_Rev3.pinout__1.json) and said "This is probably the right example to put into examples." Audits had already shown his 32 pins are 100% correct and identical in content to the shipped example; his file's geometry was the photo FRAME (53 x 75.7 mm, span 900, PNG photo misnamed .webp), not the board.
- Rebuilt the shipped example on HIS new photo, the same way as the current example: cropped to the measured board outline (alpha-silhouette edges: top 75.9, bottom ~757.7 clipped by the frame, left ~-0.7 clipped, right 528.3 -> crop box (0, 76, 530, 757) = 530 x 681), true dims 68 x 53 mm, pitch 2.54, Fit with identity transform, span stays 53 (the honest value), photo re-encoded WebP q90 (65.6 KB; image.name now "Arduino Uno Rev3.webp", matching the actual format), iw/ih = 530/681.
- Gaps least-squares fitted over all 32 sockets measured on the new photo (dark-valley centroids; per-segment means): pin 1 {10 rows, +39 pt}, pin 9 {1, +12}, pin 15 {7, -11}, pin 25 {1, -20}. Cross-check: the same pipeline refit on the OLD photo gives segment totals within 1-5 pt of the new photo's (L1 877.6 vs 878.6, R1 577.2 vs 577.4) — same board photo, resampled.
- Residual comparison (same measurement pipeline both sides, fitted gaps): new photo max 6.44 / RMS 3.32 units; old photo max 8.27 / RMS 3.11. Comparable (RMS +0.2, max better) -> ADOPTED, per the rule set for this task. The residuals are the photo's own ~1% scale non-uniformity (within-group drift), not fit error; every leader still lands on its socket (hole ~26 units tall). In the rendered test (integer lead-Y readout) the worst pin measures 6.6, so that assertion's tolerance went 6.5 -> 7.
- Library mirror (library/arduino/uno/Arduino-Uno--Custom.json) updated identically (it differs from the example only in meta family/layer/vendor/license). Tests updated: lead-Y gap deltas 306/176/144 -> 302/180/148, iw/ih 555x717 -> 530x681, socket-fraction table re-measured on the new crop.

## Float number inputs: tolerant parse, no mid-type rewrite (2026-12-23, queue item)
- User (screenshot of the Image/Custom fields): "the fields with floating point number input is very very buggy, fix it." Reproduced on the real page before fixing: typing 2.54 into Pitch landed as **542**, 75.7 into Body Length as **775**, 0.64 into Lead as **640**, 5.5 as **55**. Clearing a field forced **0** into the model and the field; the last digit could not be backspaced away; a stepper click then stepped from the mangled value (542 -> 542.05).
- Root cause (custom-package fields): the `input` handler wrote `+value || 0` to the model on EVERY keystroke and `syncCustomPkg()` unconditionally rewrote every field from the model — at the keystroke that produced "2." the field was rewritten to "2" (dot eaten, caret jumped), so the following digits appended to the wrong text. Same write-on-input pattern, lesser symptoms: imgOpacity (clearing silently set opacity 0 — invisible image — while the field stayed blank), imgPtX/imgPtY (a lone "-" wrote 0, image jumped), spacing fields (clearing zeroed the spacing mid-type). Header floats and imgScalePct survived typing only because their sync functions already skipped the focused field; they had no commit/revert path (a cleared field stayed stale-blank).
- Fix, at the shared level (js/format.js + js/app.js): (1) `parseNumText` — one tolerant parser for every decimal field: returns the value only for a COMPLETE number ("2.54", "-40", ".5"); intermediate text ("", "-", "2.", ".") returns null and callers HOLD the model, never writing 0. (2) `syncCustomPkg` writes fields through a focus guard (never rewrite the field being typed in; values formatted with `fmtNum`, which rounds FP tails like 0.30000000000000004 away). (3) Every converted field gained a commit path: on `change` (blur / Enter / stepper) the field resyncs from the model, so cleared or invalid text reverts cleanly. (4) Steppers (makeNumCtl and the layout wrapLayoutNums stacks) no longer use native stepUp/stepDown: `stepFieldBy` rewrites the text with `stepNumText` — decimal-exact stepping (2.54 -> 2.59 -> 2.64) that starts from the model fallback when the text is intermediate. The img Shift+Arrow stepper uses it too. Complete numbers still apply LIVE while typing (the chart follows, as everywhere else in this editor); only incomplete text holds. Integer fields keep their behaviour (cpPins, hdrPerRow, chipW/chipH, font sizes untouched); gap-card rows/pt already committed on change and were verified working (pt 17 lands on the following pin).
- Verification: check.sh 67/67 (66 before + new test "bundle: float number inputs" covering the parser keystroke trails 2.54/75.7/0.64/-40, fmtNum, stepNumText, and source asserts for the wiring). Playwright on the real page, 30 checks, no page errors: Pitch trail 2 -> 2. -> 2.5 -> 2.54 with model 2.54; Body Length 75.7, Lead 0.64; clear keeps the field empty while focused and holds the model, blur reverts the field; backspace can empty the field (model holds at the last complete value, never 0); steppers 2.54 -> 2.59 -> 2.64 in field and model; hdrPitchMm 2.54 lands, hdrLead clear+blur reverts; imgOpacity clear holds the model and blur refills, 0.5 types cleanly; imgPtX lone "-" holds (no 0 jump), -40 lands; imgScalePct clear+blur refills; spacing clear holds, 35 applies; layout stepper steps Top margin 50 -> 55 in field and model. Screenshot bundle31-float-inputs.png.

## Header top row: one focus style for the three segmented selects (2026-12-23, queue item)
- User (screenshot of the simplified header row): "Different style, I don't mind add labels on top, but it's not consistent." In his browser the Type select showed the global :focus-visible accent OUTLINE (a native-looking blue ring around the whole control) while Kind and Package showed the segmented inset accent shadow — three controls, two focus looks. (Zooming his screenshot: Kind's chevron was in fact present, just faint at that scale.)
- Measured first (pristine f0f0c93, Playwright/Chromium, Raspberry Pi example): idle, the three selects are already identical — 30.0px high, same padding (4px 32px 4px 8px), same chevron + divider background, same 13px font; the only difference is the segmented border-left divider on Kind/Package, by design. Focused, Chromium gives all three outline:none + the inset accent shadow via the descendant rule `.segCtl :focus-visible`. The deviation is focus-state only, and only in the engine that fell back to the global outline rule for the native select.
- Fix (one shared rule, no per-control overrides, css/style.css only): the segmented focus treatment is now ALSO declared on the element itself — `.segCtl>select:focus-visible,.segCtl>button:focus-visible,.segCtl>input:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}` — the highest specificity of the focus rules, so a segmented child cannot fall back to the standalone outline in any engine. The existing descendant rule stays (it covers deeper descendants such as the row-pick buttons). Audit of the Package section: the three selects are its only dropdowns and all live in .pkgSeg; every other segmented control panel-wide (custom rows, image rows, font rows, numbering/fit button segs) shares the same .segCtl rules, so the one rule unifies them all — no other instance of the class was found.
- Verification: check.sh 67/67 (the focus assert extended to require the new rule's exact string). Playwright on the real page: idle heights all 30.0px with identical computed background/padding/font; focused one at a time, all three compute outline "0px none" + box-shadow "rgb(30, 155, 240) 0px 0px 0px 2px inset" — a single treatment set; mouse click on Type also leaves outline none; no page errors. Screenshots bundle32-header-row.png (idle) and bundle32-header-row-focus.png (Type focused: the accent sits INSET inside the Type cell, like every other segmented control).

## Gap fine offset: pt -> mm (2026-12-23, queue item)
- User: "Maybe we need a mm unit here too, to be consistent with mm body and pitch" (of the gap row's pt field), then, after considering mm for page things too: "Ok, just convert gap to mm." ONLY the gap fine offset changed units — page/layout values stay pt, font sizes stay pt.
- Model: the gap fine offset is stored in mm in all four carriers — pin.gap / pin.gapSet / pin.gapList entries {rows, mm} and state.gapEnd {rows, mm}. The renderer converts with ONE scale per part, gapK = pair pitch (LINE_H + 16 pt) / pitch (mm) — the same k as the Image area (imgK) — computed from the effective package's pitch for every package type: catalogue pitch, custom pkgCustom.pitch, and the header pitch for HDR parts (pkgOf exposes all three as the pitch string; pitchMmOf in data.js parses it). data.js: gapMM(pkg, pin) is the stored-unit total {rows, mm} the editor shows; effGap(pkg, pin, k) converts to chart pt for the renderer. So a mm offset is a physical distance: it holds its meaning when the pitch or the block height changes.
- Migration: canonicalizeState converts a legacy {rows, pt} value on load with mm = pt / gapK at the FILE's own scale (its pitch, its style.chipH) — JSON files and old share links alike (codec unpack passes pt payloads through to canonicalize). mm keeps FULL precision (no rounding; editor fields display 2 decimals), so the round trip pt -> mm -> pt at the same scale is exact: verified byte-identical renders for the Arduino example (default height AND chipH 64), a SOT-23-3 exercising gap/gapSet/gapList/gapEnd, a DIP-14 with gaps on both sides, and an old-codec p3 link decoded by the new codec. Regression test "bundle: gap offset pt -> mm — migration renders byte-identical" covers SOT/DIP/custom-IMG/custom-HDR (header pitch) through files, JSON round-trips, codec round-trips, and a hand-built legacy pt-slot link. The offset bound is unchanged in effect: |mm x gapK| <= 400 pt at the file's scale.
- Codec: NEW slot 20 (append-only) carries all four gap carriers in mm — [gapExtras, gapSetExtras, gapEndPair, gapListExtras], a sub-list 0 when empty. pack writes gaps ONLY there (slot 14 now carries just the custom pin num); unpack applies slot 20 after the legacy pt slots 14/17/18/19, which remain decode-only for old links. Tuple max length 20 -> 21.
- Editor: gap cards (Pins list + trailing) and the block popup's Gap row show "rows + mm" with an mm field (step 0.01, displayed rounded to 2 decimals, stored value untouched until edited); entry clamp = the canonical ±400 pt bound at the current scale; the "convert to rows" warning threshold is now |mm| > pitch/2 ("mm beyond ±½ pitch"). Pins info text updated (Rows + mm settings). The shipped Arduino example + library mirror were re-canonicalized in the same change: their four gap values are now mm (39 pt -> 1.1792857142857143 mm etc.), rendering unchanged (verified byte-identical).
- Verification: check.sh 68/68 (67 before + the new migration test; the six gap tests updated to the mm model). Render-compare harness (pristine tree vs patched tree): arduino.svg, sot.svg, dip.svg, arduino-tall.svg, arduino-link.svg all byte-identical.

## Arduino example: UNCROPPED photo, USB kept (2026-12-23, Mingjie's instruction)
- Mingjie: "You should not crop the Arduino image, keep the USB port, use the right height." The cropped board-outline rebuild above is superseded: the shipped example now uses his UNCROPPED frame photo from Arduino_Uno_Rev3.pinout__1.json (530 x 757 PNG, USB + power-jack overhang at the top included), re-encoded WebP q90 (69.5 KB; image.name "Arduino Uno Rev3.webp" matches the actual format), iw/ih = 530/757.
- Package dims = the FRAME at socket scale, from the accuracy audit's measurement: bodyW 52.2 x bodyL 74.6 mm, span 52.2 — NOT the board's 68 x 53 (that was for the cropped photo) and NOT his hand-entered 53 x 75.7 (~1.5% oversize; at 75.7 the displayed pitch was 85.24 vs the 84 pt row pitch). Pitch 2.54, Fit (height-driven), identity transform.
- Gaps refit fresh by least squares over all 32 socket centres measured in the uncropped photo (dark-core centroids, threshold <=15, x-filtered): pin 1 {13 rows, +0.7215 mm}, pin 9 {1, +0.0554}, pin 15 {10, -0.8339}, pin 25 {1, -0.9526}. Residuals: RMS 1.79 pt, max 3.81 pt, no systematic drift (the fitted scale's implied photo pitch is 25.775 px vs the grid's 25.77).
- Library mirror updated identically. Tests updated: dims [53, 68] -> [52.2, 74.6], iw/ih [530, 681] -> [530, 757], socket-fraction table re-measured on the uncropped frame (tolerance 7 -> 5), lead-Y gap deltas 302/180/148 -> 303.4/169.8/136.5 (tolerance-based; lead Ys are rounded integers and the offsets are mm now). check.sh 68/68.

## Unified pin number option for all packages (2026-12-23, Mingjie's decision)
- Mingjie first asked for a no-pin-number option for Image parts only, then widened it: "We need a unified PIN number option that works for all package." One Display setting, segmented control "Pin Numbers" (Display section, under Chart Theme): Circled / None / Dots / Plain — one renderer switch in renderSVG (state.pinNums), no per-package special cases.
- Where numbers sit TODAY (Circled, unchanged and byte-identical): on the LEAD wherever a lead exists — normal 2-sided packages print the number on the 76-wide stub, which is the lead itself, so the number takes NO extra space. Circle + leader is used only where there is NO lead: QFN/QFP perimeter fanout (number column in the derived fanout zone), header/socket parts (circle in the 76 slot between band and strip, leader to the cell), and Image parts (circle at the band edge, leader to the pin's row position on the area edge). Pin 0 (EP) is a circle + number on its connector line.
- Styles: None = no numbers, no leaders. Dots = a small dot (r 7) at each pin's contact point — on the stub for 2-sided, on the pad point for QFN/QFP, on the cell for headers, on the area-edge row position for Image parts, on the connector line for Pin 0. Plain = the bare number where the Circled number stood (on the stub for 2-sided — identical rendering to Circled there — and in the number column for the off-lead families, no circle, no leader). Unnumbered pins (num "") stay unnumbered in every style; Pin 0 follows the same style as all other pins.
- Space RECLAIMED, not just hidden: layout is recomputed from the style. The number slot (stubW) collapses 76 (or the derived QFN fanout width) -> 14 in None/Dots for the off-lead families (QFN/QFP, headers, Image), and the QFN fanout zone shrinks to the standard 76 in Plain. Measured content (crop) widths, Circled -> None/Dots: QFN-28 (CH592F) 3530 -> 3360 (fanout zone ~99/side derived -> 14), Raspberry Pi header 2112 -> 1988 (62/side), Arduino Image 2320 -> 2196 (62/side). QFN Plain: 3530 -> 3484. On-lead 2-sided layouts (DIP-14) do not change width in any style — the number never took extra space there.
- Storage: state.pinNums ("circled" default), JSON v1 display.pinNums (writer always emits it; all examples + library files re-canonicalized — the only diff is the added field), share codec slot 21 (append-only, omitted when "circled" so default links stay byte-identical; tuple max length 21 -> 22). Schema + docs/data-format.md updated.
- Verification: render-compare pristine vs patched — all 13 examples x full/no-remap views byte-identical at the Circled default. check.sh 69/69 (new test "bundle: unified pin number styles for all packages": JSON/link round-trips for all styles, DIP plain == circled byte-for-byte, width reclaim per family, Pin 0 style following, unnumbered pin dot count). Playwright on the real page: DIP / QFP / Pi header / Arduino switched through all four styles with screenshots.

## One number-field helper for every numeric input (2026-12-23, morning suggestion 1)
- Morning-suggestions item 1, shipped as a behaviour-preserving refactor: `bindNumField(input, {get, set, step, unit, tag, events, commit})` in js/app.js is now the ONLY way a numeric input is wired. It replaces the per-field `input`/`change` listener pairs (26 input + 22 change listeners in app.js before; the numeric ones are gone — the remaining pairs are text/select/checkbox/file/range controls). Fields bound: cpPins + the five custom-package floats (cpBodyW/cpBodyL/cpSpan/cpPitch/cpLead), hdrPerRow/hdrPitchMm/hdrLead, imgOpacity/imgScalePct/imgPtX/imgPtY, footW, chipW/chipH, every spacing `.sp` field, the font size fields in buildFontRows, and all three gap-field builders (Pins-list gap card, trailing-gap card, block-popup Gap row — suggestion 2's three builders now at least share the parse; their DOM builders stay separate).
- Semantics (one place, js/app.js): live `input` applies only a COMPLETE number (`parseNumText` in format.js) via `set(v)`; intermediate text ("", "-", "2.", ".") holds the model and never writes 0 — so the "typing 2.54 lands as 542" class is impossible by construction, since no handler anywhere parses field text with `+value`/`parseFloat` on keystrokes (the only `parseNumText(input.value)` sites are the helper and its commit-parse companion `readNumField`). `commit()` on `change` keeps each field's established commit behaviour: sync-resync for cp/hdr/img fields, footW's cleared = Auto (a trailing-dot text that held live lands its float at commit via `readNumField`), chip/font cleared = undefined (default / silk auto), spacing's focused-guard refill. Gap fields keep their commit-only nature via `events: "change"` (set receives the commit parse: strict, else trailing-dot float, else 0 — the old `+v || 0`/`parseFloat` change semantics) and the block popup via `events: "none"` + `read()` at its own commit.
- Steppers: `stepFieldBy` now passes the bound field's `get()` as `stepNumText`'s fallback, so stepping from intermediate text starts from the model value instead of 0. `unit`/`tag` wrap through the existing `wrapNum`/`makeNumCtl` (which now returns the wrap element), so the bottom-of-file wrap block is gone; the wrapped DOM, classes and visuals are unchanged. hdrPerRow gained the same commit resync (syncHeaderCfg) its sibling header fields already had. No visual or rendering change: all examples render byte-identical (tests cover the render paths) and no state/codec/JSON code was touched.
- Verification: check.sh 70/70 (69 before + new test "bundle: one number-field helper for every numeric input": helper defined once, no per-field parse handlers remain, every numeric family bound, stepper fallback wiring, gap commit-parse wiring; the float-bundle test's wiring asserts updated to the helper). Playwright on the real page: typing 2.54 into cpPitch, hdrPitchMm, cpBodyW trail and img fields lands exactly (see bundle report).

## Overlay 45° Fit fix + Custom entry/Stretch Y + title-bar image buttons (2026-12-23, priority insert)
- Part A root cause (render.js imageEl, code evidence): every fit mode sized the image box from the UNROTATED target box and the SVG transform then rotated that box about its centre. For Stretch/Custom that is correct (scale in the local frame, then rotate — the box IS the filled area). For Fit it was wrong: the fitted content's ROTATED bounding box (cw·|cosθ| + ch·|sinθ| × cw·|sinθ| + ch·|cosθ|) overflowed the body/area on both axes at diagonal angles, so the photo spilled past the board area and its edges no longer corresponded to the area the leader lines land on (user screenshot: Arduino Uno at Rotate 45°).
- Part A fix (Fit only, diagonal angles only): shrink the fitted content about the box centre by the exact factor k = min(1, w/bw, h/bh) so its rotated bounding box fits the target box and touches the limiting dimension — no overflow, no unexplained shrink. Content size is the contain result (IC body) or the height-driven box (Image area; without known dims the element box is the safe bound). Stretch keeps its local-frame geometry at every angle (box = area box, par "none", rotate about the area centre); Custom likewise (user scale is local-frame). Angles 0/90/180/270 are byte-identical: no factor is applied at cardinal angles.
- Part B1, Custom entry: switching Fit or Stretch → Custom (segmented control, chart drag, or wheel) initialises Custom from the CURRENT mode's effective geometry via customEntryPatch (app.js) — Move defaults 0 (offsetX/offsetY/ptX/ptY all 0), no jump and no re-fit. From Stretch: scale = scaleY = 1. From Fit: the contain fractions (IC: fx = min(1, a/b), fy = min(1, b/a) for image aspect a, box aspect b; Image area: fx = a/b, fy = 1) become scale/scaleY, multiplied at diagonal angles by the same rotated-bbox factor k the renderer applies, so entering Custom at 45° also keeps the exact displayed size. Without known image dims the entry falls back to scale = scaleY = 1.
- Part B2, Stretch Y: Custom gains an independent Y scale. State: `image.scaleY` (JSON, absolute factor like scale; canonical emits it ONLY when it differs from scale, so unstretched files stay byte-identical; absent = scale). Share links: the image tuple gains an optional 13th element, written only when scaleY ≠ scale; 12-element links decode with scaleY = scale (append-only, backward compatible). Renderer: Custom now fills its scaled box exactly (par "none", ew = w·scale, eh = h·scaleY) — this is what makes the two scales truly independent and lets a Custom entry reproduce a Stretch or a Fit geometry exactly. Accepted legacy change: a pre-existing Custom file whose image aspect differed from its box now renders filled instead of letterboxed (no shipped example uses Custom). Editor: a "Stretch Y" slider + % row beside Scale, shown only in Custom like Scale/Move; the wheel zoom scales scaleY by the same ratio as scale so a deliberate stretch survives zooming. The number-field helper test's field list gains imgScaleYPct.
- Part B3, title bar: Flip X, Flip Y and Centre moved out of the Image Overlay section body into its title bar as hdrCircle icon buttons (imgFlipXBtn / imgFlipYBtn / imgCentreBtn, the established expanded-only hdrOpts pattern, tooltips via data-tip, disabled with no image). Flip X/Y are stateful toggles (.hdrCircle.on accent fill + aria-pressed, synced in syncImageCfg). Centre resets Move to 0 (offsets + pt) and centres the image, keeping the current scale/stretch ratio and fit mode — it is NOT the old Centre & Fit reset. The body's "Centre & Fit" button and the Flip X/Y checkboxes are removed; three older test assertions (upload-default wording, section contents, Scale/Move rows) were updated to the new controls.
- Verification: check.sh 71/71 (70 before + new test "bundle: overlay 45-degree Fit bbox + Custom stretch ratio + title-bar image buttons": generic non-square Image part 53×68 mm / 530×680 px — Fit 45° rotated bbox inside the area and touching the limiting dimension exactly, Fit 90/180/270 geometry unchanged, Stretch 45° box = area box, IC Fit 45° content inside the body, Custom scale/scaleY box + rotate/flip composition, scaleY JSON + codec round-trips and byte-stability when equal). Playwright on the real page (Arduino Uno example, 19/19, no page errors): Fit 0 height = area height (2467.1); Fit 45° rotated bbox 1726.3×1726.3 inside the 1726.3×2467.1 area, touching the width exactly, centre = area centre; Stretch 45° box = area box; Stretch→Custom scale = scaleY = 1, Move 0, no jump; Stretch Y 150% → height 1.5× area, width unchanged, at 45° with Flip X applied from the title bar (.on + aria-pressed); Centre after Move X 40 → Move 0 with scale/stretch kept; Fit→Custom no jump at 0° (1727.3×2467.1 → identical) and at 45° (1005.4×1436.0 → identical); Fit 90° box = Fit 0° box. Screenshots bundle35-arduino-fit45.png / bundle35-overlay-titlebar.png (verification scratch, not shipped).

## Gap fields built once: one shared builder for all three sites (2026-12-23, morning suggestion 2)
- Morning-suggestions item 2, shipped as a behaviour-preserving refactor: `buildGapFields({rows, mm, rowsLabel, mmLabel, labelTip, events, onRows, onMm, onKeydown})` in js/app.js is now the ONLY place the Rows + mm gap editor is constructed. It replaces the three hand-built copies: the block popup's `mkGapNum`, the Pins-list gap card's `mkNum` in buildPins, and the trailing-gap card's second `mkNum`. All three sites append the builder's ordered parts [Gap label, rows input, "rows", "+", mm input, "mm"] and its warning the same way (`gapF.warn`).
- It builds on bundle 1's `bindNumField`, it does not undo it: the builder wires both inputs through the helper — change-mode for the two Pins-list cards (callbacks receive the helper's commit parse), `events: "none"` for the popup, whose own commit reads back through the builder's `readRows()`/`readMm()` (the same commit parse, clamped). The popup's Enter/Tab/Escape keydown handling is passed in as `onKeydown`, unchanged.
- Everything that must stay identical now lives in exactly one place: rows display the raw count and commit clamped to an integer 0..99 (`clampGapRows`, new, beside `clampGapMM`); mm displays `fmtGapMM` (2 decimals) with step 0.01 and commits through `clampGapMM` (the ±400 pt bound at the current scale); the `.gapWarn` warning ("mm beyond ±½ pitch — convert to rows") is computed once from the same half-pitch threshold (`pitchMmOf(pkgOf(state)) / 2` — buildPins' local `halfPitchMm` is gone). One deliberate unification: the popup's Gap row now also shows that warning when the following pin's total mm is beyond ±½ pitch (previously only the two Pins-list cards could show it; the popup row simply gains the same span in that case, nothing else about the popup changes).
- DOM/behaviour preserved at the cards: same element order, classes, aria-labels, step values and rebuild-on-commit flow; the trailing card's label tooltip moves through the builder's `labelTip`. No state/codec/JSON/render code was touched.
- Verification: check.sh 72/72 (71 before + new test "bundle: gap fields built once — one shared builder for all three sites": builder defined once, mkGapNum/mkNum gone, three call sites, warning and rows clamp constructed in exactly one place, popup read-back wiring; two older source asserts — the gap-row "+" assert and bundle 1's gap fragment list — updated to the builder). Render-compare pristine vs patched: all 13 examples × full/no-remap views byte-identical, and a whole-tree diff shows only js/app.js, tests/run.mjs and this file changed. Playwright on the real page (74HC00 example, no page errors): popup Gap type click commits the prefilled 1 row + 0 mm onto pin 2's gap card; the card's field order/labels/step match the popup's exactly; card rows 250 → 99 (clamp), mm 5 → .gapWarn appears, mm 999 → 12.1 (clampGapMM bound); popup reopened via Tab cycling shows the same fields prefilled with the pin's total (99 rows, 12.1 mm), the same warning, and Enter commits rows 4 back to the card; trailing gap created by Shift+Enter on pin 7 shows the identical field structure (with its label tooltip), mm 5 → warning, rows 250 → 99. Screenshot bundle-gap-fields.png (verification scratch, not shipped).
## One confirm-dialog builder: showConfirm for both modals (2026-12-23, morning suggestion 3)
- Morning-suggestions item 3, shipped as a behaviour-preserving refactor: `showConfirm({title, body, confirmLabel, onConfirm, returnFocus})` in js/app.js is now the ONLY place a confirm modal is constructed. It replaces the two hand-built copies in `openCleanupConfirm` and `openNewConfirm`, which are now thin callers that pass their title, body, confirm label, return-focus element and action. `body` is a string (rendered as one `.modalNote` paragraph), a DOM node, or an array mixing both, appended in order between the title and the buttons — the cleanup dialog passes its `.modalList` node plus its note text, the New dialog passes its note text alone.
- Everything that must stay identical now lives in exactly one place: the `.modalBack` / `.modalCard` / `.modalNote` / `.modalBtns` DOM, `role="dialog"` + `aria-modal`, the button order (Cancel, then the primary confirm button), backdrop-pointerdown close, capture-phase Esc close, and Cancel receiving focus on open (the safe default). `onConfirm` receives `close()` so each caller keeps its exact close/action ordering: cleanup mutates the sets, marks exactly one undo step, then closes and rebuilds/renders; New closes, then `startNew()`. Close refocuses the caller's button (`cleanupSetsBtn` / `newBtn`), as before.
- No visual, state, codec, JSON or render change: the modal DOM for both dialogs is byte-identical to the hand-built versions (Playwright outerHTML compare, pristine vs patched).
- Verification: check.sh 73/73 (72 before + new test "bundle: one confirm-dialog builder for both modals": builder defined once, every modal class/attribute and the Esc/backdrop handlers constructed in exactly one place, button order built once, both callers wired through showConfirm with their labels/actions, exactly two call sites). Render-compare pristine vs patched: all 13 examples × full/no-remap views byte-identical, and a whole-tree diff shows only js/app.js, tests/run.mjs and this file changed. Playwright on the real page (both dialogs: open, confirm, Cancel, backdrop click, Esc — see bundle report).

## Menus on the shared popup shell: colour, Download and theme (2026-12-23, morning suggestion 4 + duplication audit finding 5)
- Morning-suggestions item 4, completed with the audit's correction: the theme menu was a THIRD hand-rolled popup (`positionThemeMenu` / `openThemeMenu` / `closeThemeMenu`, its own positioning, open state and scroll/resize listeners), despite the morning list assuming it already used `showPopup`. All three menus — the package colour menu (`openColorMenu`), the nav Download menu (`#downloadMenu`) and the theme menu — now open through `showPopup`; no hand-rolled menu implementation remains for them. (The function-set swatch palette `.colorMenu` inside `makeColorDropdown` and the Examples menu were not in this item's scope and are unchanged.)
- The shell gained menu support once, as `showPopup(anchor, build, opts)`: `menuKey` (toggle identity), `align: "left"|"right"` (edge alignment instead of centred), `liveAnchor` (the real element stays the anchor so menus track it), `prep(pop)` (runs at every `positionPopup`: colour width = max(anchor width, 168px), theme width = button width and max-height from the same flip-up rule as before), `focus(pop)` (menus focus their current option instead of a first input), `onClose()` (aria-expanded reset on the anchor), `globalEsc` (Download keeps its close-on-any-Esc), `scroll: "move"|"close"` (theme/Download reposition on scroll, colour closes on scroll — each menu's previous scroll behaviour), and `isAnchorTarget` (the pointerdown outside-close handler leaves a menu's own anchor to its click handler, so anchor clicks toggle). `closePopup` now runs per-popup cleanups (the Esc/scroll listeners) and `onClose`. Existing popups pass no opts and behave as before.
- Each menu keeps its DOM language and geometry inside the shell: colour options (`.colorPopup` / `.colorOption`, dot + name + check, arrows/Home/End/Enter/Space/Esc, focus returns to the zone button), theme options (`.themePopup`, grouped options with swatches, full keyboard set incl. PageUp/PageDown and letter typeahead, menu width = button width, max-height 160–440 by available space, flips up when short), Download items (`.downloadPopup`, right-aligned, buttons keep the `dlSvgNav` / `dlPngNav` ids, labels and actions). The static `#themeMenu` and `#downloadMenu` elements and their CSS are gone; menu styling hangs off `.blockPopup.themePopup` / `.downloadPopup` / `.colorPopup`. One shell difference: menus now sit 8px below the anchor (the shell's gap) instead of their old 4–6px.
- No state, codec, JSON or render change: all 13 examples × full/no-remap views render byte-identical, and a whole-tree diff shows only js/app.js, css/style.css, index.html, tests/run.mjs and this file changed.
- Verification: check.sh 74/74 (73 before + new test "bundle: menus on the shared popup shell (colour, Download, theme)": all three menus built via showPopup with a menuKey, hand-rolled implementations and static menu elements/CSS gone, shell options implemented once, Download ids/labels/actions kept; two older asserts updated — the theme-dropdown assert and the read-only download assert now point at the shell-built menus). Playwright on the real page, 31/31, no page errors: for each of the three menus — open, selection by mouse and by keyboard (colour Silver -> Warm silver via ArrowDown+Enter, Charcoal by click; theme Signature -> Datasheet by keyboard, back by click; Download SVG and PNG items produce real downloads `EXAMPLE_pinout.svg` / `.png`), toggle-close on anchor click, outside-click close, Esc close (theme Esc also returns focus to its button), aria-expanded true while open and reset on close; theme menu width equals its button's width and focus lands on the current option; the block popup still opens through the same shell afterwards. Screenshots bundle-menus-theme.png / bundle-menus-download.png (verification scratch, not shipped).

## One dropdown species: native <select> for plain-text choices (2026-12-23, morning suggestion 5)
- THE RULE: every dropdown whose options are plain text is a native `<select>`. That is the Package row (`pkgType`, `hdrKindSel`, `pkg`), the Image row (`imgMarking`, `imgRotate`), the Share field (`imgLinkSize`) and the Fonts table (`fontSel`, built in buildFontRows) — six selects in index.html plus the one built select in app.js, and no others. A new plain-text choice is added as a native select, never as a hand-built button + menu.
- WHY NATIVE (the lower-risk direction, chosen deliberately over converting the panel to custom button + `showPopup` menus): native selects give keyboard operation, typeahead and screen-reader behaviour for free on lists that are long or user-extended — the Package list (~70 variants), and the font list, which grows to hundreds of entries with System Fonts and whose options are styled per-option in their own font family (a native option renders in its font; a custom menu would have to reimplement that plus list navigation, wrapping and focus return for every control). The custom direction was disproportionate: seven controls reimplemented for no behaviour the user asked for. The seam Mingjie reported was never native-vs-custom itself — it was two FOCUS treatments.
- ONE FOCUS TREATMENT for every dropdown control, on the element itself: `select:focus-visible, #themeSelectBtn:focus-visible, .popSetBtn:focus-visible { outline:none; box-shadow: inset 0 0 0 2px var(--accent) }` in css/style.css, alongside the existing `.segCtl>` child rule (same treatment). Because the rule sits on the element rather than depending on its container, a standalone select (the Share `.field` select) and the rich exceptions take exactly the segmented inset ring — the header-row seam (one control falling back to the global outline while its neighbours inset) cannot recur in any engine. Mouse focus still shows no ring (`:focus-visible` only), as settled.
- EXCEPTIONS (button + menu stays, each because its button/menu content is richer than text, not by accident): the Chart Theme picker (swatch + name on the button, grouped swatch menu), the Package colour zones and the popup colour controls (colour dot + name; palette swatch grid — their caret drops its outline and the control paints the accent border on `:focus-within`, the same accent at control level), and the block popup's function-set picker `.popSetBtn` (its menu items are the real 80x22 set blocks). Command menus are not dropdowns and are out of this rule: Examples and nav Download open menus of actions (bundle 4 put them on the shared popup shell).
- No visual change when unfocused, no state/codec/JSON/render change: all 13 examples × full/no-remap views render byte-identical (render paths untouched; the only code change is the CSS focus block, the new test and this entry).
- Verification: check.sh 75/75 (74 before + new test "bundle: one dropdown species — native selects, one focus treatment": all seven plain-text dropdowns are native selects and no others exist, the rich exceptions keep their buttons, the unified focus rules are present verbatim). Playwright on the real page (26/26, no page errors): keyboard (Tab) focus on pkgType, pkg, hdrKindSel, leadColor, imgMarking, imgRotate, themeSelectBtn, fontSel, imgLinkSize and the popup popSetBtn ALL compute the identical treatment — outline none + box-shadow inset 0 0 0 2px accent (before this bundle the standalone Share select and the theme button fell back to the global outline; that was the remaining seam). Every dropdown still works: pkgType rebuilds the pkg list, pkg / hdrKindSel / imgRotate / imgMarking / fontSel / imgLinkSize changes apply, and the colour, theme and popup set menus open, pick and close as before. Screenshot bundle-dropdowns.png (verification scratch, not shipped).

## One on/off control: the .tog switch everywhere (2026-12-23, morning suggestion 6)
- THE RULE: every on/off control in the editor is ONE pattern — a `button.tog` with `role="switch"`, state carried ONLY in `aria-checked`, presentation from the single `.tog .sw` track + knob rule (green track, knob right = on; grey track, knob left = off). No other on/off presentation exists: the native-checkbox pattern (`.check`) and the Auto-button patterns (`.autoPill`, `#footAuto`'s `.on` fill) are gone — there is no `type="checkbox"` left in index.html or js/app.js.
- Converted: the Pins header Remap + EP controls (now `.togWrap` label span + switch; sync writes `aria-checked`, never `.checked`; Remap's greyed "no remapping functions" state is the switch's `disabled` + the wrap's `.checkDisabled` opacity, EP's show/hide stays on the wrap's `hidden`), the block popup's "Remapping (dashed)" (a switch built beside its label in `.popStyle`), the five custom-package Auto controls (`.tog.autoSw`: switch + `.swTxt` state word Auto/Manual, tooltip and click behaviour unchanged — on = the field derives, off = the current value frozen as Manual), and Package Width's `#footAuto` (switch + "Auto" caption inside the widened 88px footSeg zone).
- `#footAuto` is now a TRUE switch, the one deliberate behaviour completion in this bundle: it was already presented as state (`.on` + `aria-pressed`) but its click only ever set Auto. Off now does what the presentation always promised — it freezes the current effective width (the chart SVG's `data-footW`) as the Manual value; on deletes `style.footW` (Auto), exactly as before. Typing in the field or dragging the slider still switches to Manual, and render() syncs the switch from `!state.style?.footW`.
- EXCEPTIONS (recorded, not accidental): `#cpResetAuto`, the Package title-bar "Auto", is a one-shot ACTION (reset every custom field to Auto) with no on/off state of its own, so it stays a plain text button. Glyph toggles whose glyph IS the state label stay toggle buttons with `.on` + `aria-pressed`: the Fonts B/I buttons, the Image Overlay Flip X / Flip Y header circles, and the nav theme / read-only buttons. Multi-choice segmented controls (Fit, Pin Numbers, header numbering, row pick, legend position) are not on/off controls and are out of this rule.
- No state, codec, JSON or render change: all 13 examples × full/no-remap views render byte-identical, and a whole-tree diff shows only index.html, css/style.css, js/app.js, tests/run.mjs and this file changed.
- Verification: check.sh 76/76 (75 before + new test "bundle: one on/off control — the .tog switch everywhere": no checkbox inputs anywhere, `.check`/`.autoPill` gone, one switch base + off-state rule, header/Auto/foot/popup switches wired via aria-checked, footAuto freeze wiring, four layout switches kept, cpResetAuto exception kept). Playwright on the real page (no page errors): 12 switches in the DOM and zero checkboxes; every switch's computed track/knob presentation matches its aria-checked in both states (Bands, Remap — chart changes in no-remap view, EP, all five Auto switches, footAuto — off freezes 255pt as Manual, back on restores Auto, the popup dashed switch); Reset All restores all five Auto switches; custom label spans measure unclipped in both Auto and Manual states. Screenshots bundle-onoff-layout.png / bundle-onoff-custom.png / bundle-onoff-popup.png (verification scratch, not shipped).

## One button base: the .btn base + two size variants (2026-12-23, morning suggestion 7)
- THE RULE: every small editor button carries `.btn` plus one size variant — `.btn--sm` (padding 2px 8px, font-size 12px) or `.btn--md` (height 32px, padding 0 10px, font-size 12.5px). The shared chrome lives ONLY in the one base rule in css/style.css: pointer cursor, 1px solid var(--line) border, 5px radius, card surface, ink text, centred content (align/justify apply when a button's own rule makes it a flex/grid box). A new button added anywhere starts from `.btn` + a variant and matches automatically, instead of being tuned by eye.
- APPLIED TO: the eight nav buttons (.navBtn, btn--md), the seven section info buttons (.infoBtn, btn--sm), the two Fonts buttons (.miniBtn, btn--sm), the header rowPick buttons (btn--sm), the Legend/Spec arrow buttons inside .lsBtns (btn--sm), the Image file-row Browse/Remove buttons (btn--md, their 32px height + 0 10px padding now come from the variant), and the block popup's set picker (.popSetBtn, built in js/app.js with btn--md). Each class rule keeps ONLY what is unique to its button: geometry (nav 34px, rowPick 20px, popup set 30px, info 24px circle), shape, and state fills. .miniBtn is a PRIMARY button, so its dark fill (var(--btn) / var(--btnInk) / border-color var(--btn)) is now stated in its own rule instead of being inherited from the global button rule.
- CSS-ONLY STYLES SHARE THE BASE BY SELECTOR: `.fileBtn` (a file-picker label styled as a button, no <button> element exists) is part of the base selector itself (`.btn,.fileBtn{...}`), and `.boldBtn` (no element uses it today; the font-row B/I buttons are .fmtBtns buttons) had its restated surface removed so it falls back to the base the day it is used.
- HOVER SHIELDS (the one behaviour the refactor could have changed): removing a class-level surface lets the global `button:hover` (dark var(--btnHover), specificity 0,1,1) outrank the base (0,1,0). Two card buttons that previously kept their card hover only because their class rule outranked that global rule gained explicit shields: `.blockPopup .popSetBtn:hover{background:var(--card)}` and `.rowPick>button:not(.on):hover{background:var(--card)}`. Every other converted button's hover is unchanged by construction (its own hover rule, or the same global hover it had before).
- EXCEPTION (recorded, not accidental): the `.tog` switch is NOT a `.btn` — it is the one on/off control (bundle 6) with its own transparent base, so the switches (including `.tog.autoSw`, which replaced the old `.autoPill` in bundle 6) keep their own rule and were not converted. Segmented/grouped buttons (.seg, .segCtl, .fmtBtns, gap tools) keep their group rules, which already share one rule per group.
- SCOPE NOTE: the duplication audit also noted repeated border/radius values beyond buttons. Only the sharing the .btn base naturally needed was folded in (the base's own 1px line border + 5px radius); no global CSS token refactor was done.
- No state, codec, JSON or render change: all 13 examples × full/no-remap views render byte-identical (the test suite's render tests pass unchanged), and a whole-tree diff shows only index.html, css/style.css, js/app.js, tests/run.mjs and this file changed.
- Verification: check.sh 77/77 (76 before + new test "bundle: one button base — the .btn base + two size variants": base + variants defined once, all converted buttons carry them, restated chrome gone from the class rules, hover shields present, .tog exception kept; two pre-existing assertions updated to the new canonical class strings — the section-header statics' infoBtn class and the dropdown bundle's popSetBtn className). Playwright on the real page (no page errors): computed styles (rect, height, padding, font, colours, border, radius, display, cursor) for 17 representative buttons measured before and after — zero differences; full-page and block-popup screenshots pixel-identical before/after (empty diff); hovers measured directly for nav (var(--hover)), info (card) and the popup set button (card, via its new shield); interactions re-checked — Examples menu, theme cycle, info popup, rowPick, legend/spec arrows, popup set menu and the Fonts Reset button all still work.

## Mobile header overflow fix (2026-12-23, priority insert)
- BUG (Mingjie screenshot, iPhone portrait): the edit view rendered wider than the phone viewport — a dead strip down the right side, the top nav clipped on the right (rightmost icon half-cut), editor sections running off the edge.
- ROOT CAUSE (Playwright, 390x844 and 360x740, element-by-element scan with all sections expanded at every scroll position): exactly ONE overflowing element chain — the header. The compact header is `flex-wrap:nowrap` and its fixed parts cannot shrink: `.brand` is `flex:none` with a nowrap logo, `.navRight` is `flex:none` and 283px wide (+ New / Examples / Highlight / Theme / Read-Only buttons), plus divider, gaps and 12px side padding. Minimum header row = 491px, so `document.scrollWidth` was 491 at both phone widths and the page scrolled sideways with the nav's right end off-screen. Everything else was already phone-correct: the <=1020px single-column `main` scales the chart and stacks the panel full-width below it, and read-only view measured clean (390/390) even before the fix.
- FIX (structural, no `overflow-x:hidden` clip anywhere — a clip would have hidden the nav buttons off-screen instead of making them reachable): `@media(max-width:600px)` the header wraps (`flex-wrap:wrap; row-gap:2px`) and `.navRight` becomes `flex:1 1 100%` with wrapping, so the nav takes its own full-width row under brand + title/spec and every control is on-screen and tappable. The basis-100% matters: validation caught a second-order overflow where merely letting the nav wrap left it sized to its widest row, and opening the Highlight input (34px button + 130px field) pushed it 1px past a 390px viewport (docScrollW 391); with the full-width basis the nav wraps internally against the real header width and stays at 390/360 exactly, Highlight input open included. The breakpoint sits above the 491px minimum and far below laptop widths, so desktop/laptop rendering is untouched (the compact header stays nowrap there).
- SECOND FIX (same scan class, fixed-position so it never showed in document scrollWidth): `.blockPopup` was a fixed `width:438px` while `positionPopup` clamps its left edge to 8px, so on a 390px phone the popup's right 56px ran off-screen. It now also carries `max-width:calc(100vw - 16px)` — 438px on desktop, viewport-capped on phones.
- Verification: check.sh 78/78 (77 before + new test "bundle: mobile header wrap + popup viewport cap": the media query verbatim, no overflow-x clip on html/body, the popup cap, the desktop nowrap header intact). Playwright on the real page after the fix (all checks passed, no page errors): 390x844 and 360x740 — document scrollWidth equals the viewport width in edit view (all sections expanded, every scroll position), after tapping Highlight/Theme (Highlight input open), read-only view and with the block popup open; every nav button's rect inside the viewport on its own row; block popup right edge inside the viewport (382/390 and 352/360); laptop 1440x900 header still one centred row and its top + full-page screenshots pixel-identical to before, and a whole-tree diff shows only css/style.css, tests/run.mjs and this file changed (render code untouched, examples byte-identical).

## Overlay Stretch overflow on 4-sided packages (2026-12-23, priority follow-up)
- BUG (Mingjie 2026-12-23 12:15, screenshot): LM358 artwork with the package switched to LQFP-32, Image Overlay Stretch at Rotate 45° — the image rendered as a huge diamond overflowing the package body in every direction, covering the pin bands. Fit at the same settings was correct.
- ROOT CAUSE (render.js imageEl + its IC-overlay call site): the fill modes (Stretch/Custom) filled the box they were handed, which was the pin-BAND box (pkgX, pkgTop, pkgW, pkgBot − pkgTop). On a 2-sided package that box IS the body rectangle, so Stretch was right there. On a 4-sided (QFN/QFP) package the body is the diamond whose bounding square is pkgW × pkgW centred on the body centre — a different box: for LQFP-32 with 32 pins the band box is 760 × 1328 while the body square is 760 × 760, both centred at (2320, 877.2). Stretch therefore filled a 760 × 1328 rectangle and rotated it about the centre: at 45° its corners landed at (2520.8, 139.0), (3058.2, 676.4), (2119.2, 1615.4), (1581.8, 1078.0) — a 1476.4 × 1476.4 rotated bbox against the body's 760 × 760, up to ~738 units past the body corners. The bd1ef02 Fit fix never touched this: Fit references the band box and its rotated-bbox shrink already lands the fitted content's bbox exactly on the body square at 45°, which is why Fit looked right.
- FIX (shared cause, no angle special case): imageEl gains an optional `fill` argument — the BODY box the fill modes fill. The IC-overlay call site passes the diamond's bounding square [pkgX, midY − pkgW/2, pkgW, pkgW] for 4-sided packages and the band box (identical to the body rectangle) otherwise; the header and Image-area call sites keep the default (their passed box already is the body/area box). Stretch sets its element box to the fill box (par "none"); Custom computes its centre and scaled size from the fill box, so entering Custom from Stretch (scale = scaleY = 1, Move 0) is still an exact no-jump — the two boxes share the body centre. Scaling stays in the image's local frame, rotation second, at every angle. Fit is untouched: it still references the band box with the bd1ef02 factor. Accepted consequence: a pre-existing Custom/Stretch overlay on a 4-sided package now fills the body instead of the band box (no shipped example or library part uses an image on a 4-sided package).
- Verification: check.sh 79/79 (78 before + new test "bundle: overlay Stretch/Custom fill the BODY box on 4-sided packages": LQFP-32 Stretch box = body box at 0/30/45/90 with rotated corners on the rotated body corners, Custom(1,1) at 45 = Stretch at 45, Fit 45 geometry unchanged, DIP Stretch box = body box). Byte-identity (old vs new render.js, node): all 13 examples × fit × {0,30,45,90} + as-is = 129 renders, 0 diffs; the LM358 user file on DIP-8/SOIC-8 is identical in every mode/angle and Fit is identical on LQFP-32/QFN-28 too — only Stretch/Custom on 4-sided packages change. Playwright on the real page (LM358 file opened, package switched to LQFP-32 through the real controls, no page errors): Stretch element box (1940, 497.2, 760 × 760) = body bbox at every angle; rotated image corners vs rotated body corners — 0° (1940,497.2)/(2700,497.2)/(2700,1257.2)/(1940,1257.2) exact, 30° (2180.9,358.1)/(2839.1,738.1)/(2459.1,1396.3)/(1800.9,1016.3) within 0.1, 45° (2320,339.8)/(2857.4,877.2)/(2320,1414.6)/(1782.6,877.2) exact, 90° exact; Fit 45 box unchanged (2023.4, 359, 593.1 × 1036.4); Stretch→Custom at 45° keeps the identical box with Scale/Stretch Y fields at 100/100. Arduino Uno (Image area, non-square 1726.3 × 2467.1 at (536.9, 213.2)): Stretch 45 corners match the rotated area corners within 0.1 and all 33 leader polylines + data-lead-y are identical between Rotate 0° and 45°, so the header sockets still land on the same rows. Screenshot validate-lqfp-stretch45.png (verification scratch, not shipped): the op-amp artwork now sits exactly inside the body diamond, fanout lines landing on its edges.

## Package preview 50/50 + raised height cap + photo in Image preview (2026-12-23, bundle 8)
- Request (Mingjie 2026-12-23 09:59 + amendment 12:20, prototype pkg-preview-5050 approved "Approve 50/50, but raise the height cap so QFN isn't capped"): the Package-section preview row (restored earlier, `.pkgPreviewRow` with the `#pkgSizes` list) goes 50/50, and an Image-type part's preview shows its photo, not just the area outline.
- CSS (css/style.css only): `.pkgPreviewRow` columns `minmax(0,150px) minmax(0,1fr)` -> `minmax(0,1fr) minmax(0,1fr)`, and the same 50/50 in the <=520px media query (was 120px first column); the row rule's `#pkgPreview` cap `max-width:150px` -> `max-width:none` (explicit none, not deletion, so no weaker rule can re-cap it).
- HEIGHT CAP 190px -> 260px (`.pkgPreviewRow #pkgPreview svg`): the widest possible half column is 194px (row max-width = --ctlMax 400px + 68px indent, minus the 68px padding and 12px gap). The tallest square-package case, QFN-28 (footprintBox 629.4 x 722.8, ratio 1.148), needs 222.8px there, and QFN-16 (ratio 1.148) the same, so 260px leaves them uncapped with headroom for a somewhat wider panel, while still bounding tall narrow packages (TSSOP-8, ratio 1.83, would otherwise reach ~355px) so the Package section cannot balloon. DIP-40 / DIP-8 / SOT-23-3 sit far below either cap (natural heights at 194px column: 116.6 / 162.4 / 164.6), so the raise does not change them.
- Legacy cleanup: the two bare `#pkgPreview` rules carrying `max-width:170px` (the early standalone-preview rules) lose only that declaration; their margin / centring / width declarations are untouched. `#pkgPreview` exists only inside `.pkgPreviewRow` in index.html, and the row rule out-specifies the bare rules, so no other view changes. The bare `#pkgPreview svg{max-height:220px}` rule is left alone: the row rule (higher specificity) already governs the in-row preview.
- Photo in preview (js/render.js `renderPackagePreview` only): for an Image-type package (`pkg.img`) with image data, the preview appends the chart's own `imageEl(..., area=true)` result clipped to the body rectangle (`#pkgPrevClip`), so the photo fills the area exactly as in the chart and the dimension lines outside the body stay visible. No photo = no `<image>` (unchanged outline). The chart's footer footprint does NOT gain the photo: `renderSVG` output is byte-identical for all 13 examples (old vs new render.js, node), and preview output differs only for Arduino_Uno (the one Image-type example with a photo).
- Verification: check.sh 80/80 (79 before + new test "bundle: package preview 50/50, raised height cap, photo in Image preview"). Playwright on the real page (local server, no page errors): CH32V003F4P6 (normal) defaults Right 11-20 ascending, toggle to Reverse gives 20-11 with the chart innerHTML byte-identical (sha256 f83c61c230d3…), draft pins/sideOrder unchanged and rightOrder="reverse" persisted, toggle back restores; Arduino Uno (Image) defaults Right 32-15 descending with its gap cards after their pins in the flipped sequence (GAP>25 after pin 25, GAP>15 after pin 15) and before them in Natural (15-32), chart byte-identical; Raspberry Pi GPIO (odd/even header) defaults Right 40,38,…,2, Natural gives 2,4,…,40, chart byte-identical. Drag (synthetic HTML5 drag events on the real handlers): in Natural, dragging pin 11 after pin 13 in displayed order lands it exactly there ([12,13,11,14,…]) with 20 unique pins; in Reverse, dragging pin 20 after pin 18 lands [19,18,20,…]; on Arduino in Reverse, dragging pin 25's gap card after pin 24 moves the exact gap value {1 row, -0.9526 mm} to pin 24 (pin 25 gapless, card after pin 24 in the display). Both group headers measure 24px high and the order control (123 x 22) sits fully inside the Right header.
- Block popup width 438 -> 330 (2026-12-23, Mingjie: "Shrink the width of the dialog" — queue item 9): the base `.blockPopup` width is the block popup's own width (the one shell rule, decisions above). Minimum determined by measuring every row's intrinsic content width in Playwright on the real page at 438px: the widest row is the function-edit footer — Remapping (dashed) 168.2 + Delete 60 + Done 54.2 + 2x8 gaps = 298.4px content; + shell padding 24 + border 2 = 324.4, rounded up to 330 for a few px of font-rendering slack. The other rows fit inside the resulting 304px content box: type rows need 254 (the shared 34/88/88/30 grid + gaps + track padding, samples keep real block sizes and the 2-row aligned layout), the Function Set + Text row needs 118 dropdown + 8 gap + a 178px text field, the gap-settings row needs 197.6. The phone cap `max-width:calc(100vw - 16px)` is unchanged. Sibling popups are NOT shrunk: widths in this shell are per-popup — Set keeps its own 288px (`.setPopup`), Library/Add-Set its own 408px (`.libPopup`), Download/colour menus are auto/prep-sized. The one other base-width user, the Browse Library popup, has only fluid content (wrapping title, full-width search and list rows) and inherits 330 with no clipping (Playwright-verified). Tests 81/81 (80 before + new test "item 9: block popup shrunk to its content minimum (330px)"; two older asserts updated from 438 to 330).

## Right-side order control (2026-12-23, queue Item A)
- Request (Mingjie 2026-12-23 11:20): "Right side should have a order control. By default, use natural order for normal packages, use reverse order for image or header+odd/even." This un-parks and supersedes the parked Reverse-button idea.
- Control: Natural / Reverse segmented buttons (the existing .rowPick species) on the RIGHT group header in the Pins editor only. Natural = right pins ascending top-to-bottom (same reading direction as LEFT); Reverse = descending. The header box stays the shared fixed 24px; the control sits at its right edge.
- Defaults (defaultRightOrder in js/data.js, resolved from the effective package): Natural for normal packages; Reverse for Image packages (pkg.img) and for Header packages whose numbering is odd/even (sequential headers are Natural). effectiveRightOrder = the user's pick when present, else that default.
- Persistence is NEW state, deliberately NOT codec slot 16: slot 16 sideOrder is the CHART side order written by row drags and read by chartSides/the renderer, so reusing it for a display preference would have moved pins on the chart. The preference is state.rightOrder ("natural" | "reverse", canonical only when the user picked one — absent keeps default files/links byte-identical), JSON v1 top-level `rightOrder`, codec slot 22 (append-only, 1 = natural, 2 = reverse, omitted when absent). Drafts carry it with the state as usual, and Undo snapshots include it.
- Display only: pinGroups() stays in chart order as the internal model; displayGroups()/rightDisplayFlipped() in app.js are the single flip point (the chart right list is flipped whole exactly when its numeric trend disagrees with the desired direction, so monotonic sides read strictly ascending/descending and a user-dragged non-monotonic chart order shows as-is or flipped whole). buildPins builds each group's items in chart order (gap cards before their pin, trailing gap last) and flips the RIGHT group's item sequence whole when flipped — gap cards travel with their pins and the trailing gap lands at the displayed start of a flipped right group (its chart end). commitRowDrag reads the DOM in displayed order and flips the right item sequence back to chart order at its boundary, so drop positions are measured in displayed order and the existing unified gap/sideOrder/state.pins commit runs unchanged. addGapBelow and the gap model keep chart semantics (the gap still lands between the same two pins). renderSVG never reads rightOrder: charts are byte-identical in both orders (node-tested for CH32 / Arduino / Pi).
- Verification: check.sh 82/82 (81 before + new test "item A: right-side order control" covering defaults per package type, JSON + slot-22 round-trips, bogus-value rejection, no-slot-22-when-absent, and byte-identical charts / untouched sideOrder for the three example types). Playwright on the real page (local server, no page errors): CH32V003F4P6 (normal) defaults Right 11-20 ascending, toggle to Reverse gives 20-11 with the chart innerHTML byte-identical (sha256 f83c61c230d3…), draft pins/sideOrder unchanged and rightOrder="reverse" persisted, toggle back restores; Arduino Uno (Image) defaults Right 32-15 descending with its gap cards after their pins in the flipped sequence (GAP>25 after pin 25, GAP>15 after pin 15) and before them in Natural (15-32), chart byte-identical; Raspberry Pi GPIO (odd/even header) defaults Right 40,38,…,2, Natural gives 2,4,…,40, chart byte-identical. Drag (synthetic HTML5 drag events on the real handlers): in Natural, dragging pin 11 after pin 13 in displayed order lands it exactly there ([12,13,11,14,…]) with 20 unique pins; in Reverse, dragging pin 20 after pin 18 lands [19,18,20,…]; on Arduino in Reverse, dragging pin 25's gap card after pin 24 moves the exact gap value {1 row, -0.9526 mm} to pin 24 (pin 25 gapless, card after pin 24 in the display). Both group headers measure 24px high and the order control (123 x 22) sits fully inside the Right header.

## Examples menu on the shared popup shell: phone overflow fix (2026-12-23, priority insert)
- BUG (Mingjie 2026-12-23 12:54, iPhone): the Examples dropdown rendered wider than the phone viewport and anchored off the LEFT edge — entries cut off mid-word, extending past the bottom area of the screen.
- ROOT CAUSE: Examples was the last hand-rolled menu, NOT on the shared popup shell (bundle 4 moved colour/Download/theme and explicitly left it out). It was a static `#examplesMenu` element, `position:absolute;right:0` inside the `#examples` span, with no viewport cap, no max-height and no internal scroll. Its width is content-driven (270px, longest entry "CH32V003F4P6 No Remapping · TSSOP-20"). On desktop the span sits at the right of the nav (right edge 1294px at 1440 wide) so right:0 worked; on a phone the wrapped nav puts the Examples button early in its row (span right edge ~161px), so the menu landed at left:-109px at both 390x844 and 360x740 (Playwright, real page) with every entry starting off-screen.
- FIX (once, in the shell — no per-popup patch): the Examples menu is now built on open through `showPopup`, like Download/theme/colour: `menuKey:"examples"`, `align:"right"`, `liveAnchor` on the `#examples` span (the old menu's own anchor — anchoring to the button would shift it 0.2px), `scroll:"move"`, `globalEsc`, anchor-toggle via `isAnchorTarget`, `aria-expanded` on the button, and a new shell opt `gap` (Examples keeps its old 6px anchor gap; every other popup keeps the shell's 8px). Entries are built fresh from `libraryEntries` on each open with the same labels (`part · pkg · layer`), and picking one closes the popup then loads the entry, as before. The static `#examplesMenu` element, its CSS and the document-click close handler are gone.
- SHELL CLAMP (the positioning rule, changed once for every menu): `positionPopup` now caps any popup with a `menuKey` to the viewport minus the shell's 8px margins (`max-width: innerWidth-16`, `max-height` = the smaller of any prep-set value and `innerHeight-16`) and sets `overflow-y:auto`, so a capped menu scrolls internally instead of spilling; and its final top is clamped into `[8, innerHeight-h-8]` whenever the popup fits the viewport height at all (identical to the old below/above results in that case; a taller popup pins to top 8). Non-menu popups are untouched. `.blockPopup.examplesPopup` carries the same caps in CSS (auto width, min 210px, 12px font — the size its entries inherited inside the 12px nav — 6px padding, 10px radius, old shadow), so its desktop geometry is the old menu's exactly: 270x441 at left 1024 / top 44 at 1440x900, entries at the same boxes; the desktop screenshot is visually identical (chart region pixel-identical; menu text differs only by subpixel re-rasterisation from the shell's integer offsetWidth rounding).
- OTHER POPUPS CHECKED on the real page at 390x844 and 360x740 (all inside the viewport, no page errors): Download (read-only nav) 170x80 at left 8; Browse Library 330 wide, bottom exactly at viewport-8, its list scrolls internally; theme menu bottom at viewport-8 with internal scroll (scrollHeight 1041 vs clientHeight 438); colour menu 168 wide, bottom at viewport-8; set popup 288 wide inside; block popup 330 wide, bottom at viewport-8 when its anchor is scrolled into view. At a forced 360x420 the Examples menu caps to height 404 (scrollHeight 439) and its last entry is reachable by its own scroll.
- Verification: check.sh 83/83 (82 before + new test "bundle: Examples menu on the shared popup shell, viewport-clamped (phone fix)"; two older asserts updated — the invisible-text assert now points at `.examplesPopup button`, and the menus-on-shell test now counts `popupEl._menuKey` as assigned in showPopup + read in positionPopup). Playwright on the real page: before — Examples at left -109 on both phone sizes; after — left 8, right 278, top 74, bottom 515, all 13 entries fully inside at both sizes; toggle-close on the anchor, Esc close, and picking CH32V003J4M6 loads it (nav title updates, popup closed). Whole-tree diff: only js/app.js, css/style.css, index.html, tests/run.mjs and this file changed — no state, codec, JSON or render change, so all example charts are byte-identical.

## Phone header layout: brand + all controls on row 1, title/spec on row 2 (2026-12-23, approved prototype)
- Request (Mingjie 2026-12-23, prototype in mockups/phone-header approved 13:05 WITH the spec line shown on phone — the 79px variant over the 65px spec-hidden one): on phone widths the header's first row carries the smaller brand plus ALL controls, and the title/spec block gets its own full-width row below, with the spec line (hidden on phone until now) visible again.
- CSS-ONLY, one new block in css/style.css appended immediately after the existing `@media(max-width:600px)` header block (the block the mobile-overflow fix put there). Flex `order` rearranges the existing DOM (brand 1 → .navRight 2 → .titleSpec 3) with no HTML or JS change. Brand wordmark scales 165x22 -> 92x12 via `#brandMark svg{width:92px}` (same vector, no brand.js change). Control trims: icon buttons 34 -> 30px wide (min-width 30, padding 0 5px), label buttons padding 0 9px -> 0 7px, the two .navSep dividers and the .navDiv divider hidden, header side padding 12 -> 8px, header gap 10 -> 6px, row-gap 4px. No control is removed; button height stays 34px and icons stay 19px.
- Title/spec behaviour: .titleSpec takes flex:1 1 100% (its own full-width row) and .navSpec{display:block} in the <=600px query overrides the <=820px hide, so the spec line is back on phone. Title + subtitle + spec stay one line each (nowrap + ellipsis as on desktop): Arduino Uno's title and subtitle fit fully at 390 and 360; only its long spec still ellipsizes at the tail, exactly as on desktop. Header height 73px -> 79px (measured 78.6).
- Search opened: #query becomes a full-width overlay below the header (position:absolute, top calc(100% + 6px), left/right 8px, height 36px) instead of stretching row 1; the header does not move.
- Verification: check.sh 84/84 (83 before + new test "bundle: phone header — brand + all controls on row 1, title/spec full-width row 2 (spec visible)": the new block verbatim after the earlier wrap block, navSpec restore ordering, desktop base rules unchanged). Playwright on the real page (local server, no page errors): 390x844 and 360x740 — all five edit controls (+ New 53, Examples 86, search/theme/Read-Only 30 each) share row 1 with the 92x12 brand (390: controls x=145->382; 360: x=115->352, flush right), no header element crosses the viewport and document scrollWidth == innerWidth at both widths; Arduino title/subtitle fully visible (subtitle text range fits the titleSpec row), spec visible and ellipsizing only at the tail; LM358 title/subtitle/spec all fully visible; search-open overlay at x=8, width viewport-16, height 36, 6px below the header with the header height unchanged; Read-Only at 390/360 keeps brand + copy-link/download/edit icons on row 1 with no overflow. Desktop 1280px: header geometry identical to the pristine tree and the header screenshot byte-identical (all changes are inside the <=600px query). Whole-tree diff: only css/style.css, tests/run.mjs and this file changed.

## Cross-side pin drag made correct (2026-12-23, queue Item B)
- Report (Mingjie 2026-12-23): "dragging from left to right seems buggy." Reproduced in Playwright on the real page (synthetic HTML5 drag events on the real handlers, CH32V003F4P6 / 74HC00 / Arduino Uno): the LIVE drag was correct — the dragged card landed exactly at the drop position in the DOM mid-drag — and the COMMIT then corrupted it, in two independent ways.
- DEFECT 1 (default-split packages — DIP/TSSOP/SOP, the screenshot's CH32 included): commitRowDrag rewrote the flat state.pins order as [Left..., Right reversed...], and chartSides re-split that list at ceil(N/2). A cross-side move makes the split UNEQUAL (e.g. 9 Left / 11 Right), which the flat order cannot represent, so the re-split silently moved the boundary pin of the fuller side to the other side: dragging pin 1 Left->Right after pin 15 landed pin 1 correctly but ALSO moved pin 11 (never touched) into the Left group; dragging pin 20 Right->Left pushed pin 10 into the Right group; 74HC00 pin 14 Right->Left pushed pin 7 Right. The editor and chart both followed the corrupted split.
- DEFECT 2 (every package type, Arduino verified): the dragged pin's GAP stayed behind. Only the pin card moved in dragover; its gap card remained in the origin side's sequence, and commitRowDrag's per-side gap walk landed that gap on the next pin of the side the pin had left — Arduino pin 1's gap {13 rows, +0.7215 mm} ended up on pin 2.
- FIX 1 (model, js/data.js + js/app.js): chartSides now honours a COMPLETE state.sideOrder override (every numbered pin listed exactly once) on every 2-sided package, not only sidePins/header packages; an incomplete override still falls through to the package default (the DIP-14 [[2,1],[3]] case the older test pins), and 4-sided packages never take one. commitRowDrag's flat-model branch writes state.sideOrder = [leftNs, rightNs] exactly when the committed split is unequal (|Left| != ceil(N/2)) and deletes it when a drag rebalances the split, so a part that returns to the balanced split is byte-identical to the pure flat model (pins order, JSON, codec slot 16 all canonical; format/codec already carried sideOrder generically). Package-defined sides (Arduino, headers, SOT) already wrote sideOrder and are unchanged.
- FIX 2 (drag, js/app.js armCardDrag): a pin card drags as a BUNDLE with its gap cards (the adjacent gapCards with gapFor = the pin's number, collected on both sides and sorted by gapIdx). The bundle adopts the drop group together (dataset.group on every bundle element) and is inserted in the DESTINATION display's order convention — gaps before the pin normally, after it in reverse entry order in a flipped right display — because commitRowDrag's flip-back reverses the right sequence whole: inserting in source order into a flipped destination landed the gap on the pin after the dragged one (caught in validation on Arduino, fixed before shipping). Gap cards themselves still drag alone and stay within their side, exactly as before — pin cross-side drag is now consistent with that rule: the pin moves sides, its gap sequence moves with it.
- Behaviour recorded: cross-side pin drag lands at the intended drop position in both right-order modes (the Item A flip translation at the commit boundary applies to the dragged pin and its gaps unchanged); the pin keeps its number, blocks and full gap sequence; side assignment and the chart follow state.sideOrder; Undo restores the original state (snapshot includes sideOrder). Within-side drags are unchanged, including a pin's gap now travelling with it within its side too (the gap is stored on the pin — positional gap ownership was the defect, not a feature).
- Verification: check.sh 85/85 (84 before + new test "item B: cross-side pin drag (unequal split via sideOrder, gaps travel with the pin)": complete override honoured on DIP-14 incl. JSON/codec round-trips and chart following it, incomplete override ignored, QFN ignores sideOrder, commit + bundle source guards; one older assert updated to the bundle group-adoption line). Playwright on the real page (local server, no page errors, 29/29 + 2 edge cases): CH32 Natural L1->R after 15 (L 9 pins, R display [11..15,1,16..20], sideOrder [[2..10],[20..16,1,15..11]], chart changed), R20->L after 3; CH32 Reverse L1->R after 15 (display [20..15,1,14..11]) with Undo restoring the original groups/pins, no sideOrder and rightOrder still Reverse; Arduino Reverse L1->R after 20 with its {13, +0.7215} gap adjacent in the flipped display and still on pin 1 (pin 2 gapless), Arduino Natural R15->L after 14 with its {10, -0.8339} gap before it in L; 74HC00 R14->L after 2 then back after 13 rebalances (sideOrder cleared, pins canonical 1..14); Arduino pin 25's gap travels within flipped R and flipped-R->L; within-side Item A case unchanged ([12,13,11,14..]) and gap-card cross-side drag still blocked. Whole-tree diff: only js/app.js, js/data.js, tests/run.mjs and this file changed — all shipped examples render byte-identical (no example carries an unequal sideOrder).

## Gap unification: one per-side stack for every package (2026-12-23, queue Item C)
- Report (Mingjie 2026-12-23 11:27 + amendment 11:29, two screenshots): Case 1 — CH32V003F4P6 No Remapping on TQFP-32-5x5 (diamond), Pins editor gap after pin 3 ("Gap 1 rows + 0 mm"), chart's pins 1-8 side evenly spaced, gap ignored. Case 2 (inverse) — CH32V003F4P6 with Remapping, TSSOP-20, editor LEFT pins 1-10 with NO gap rows, yet the chart showed empty phantom bands between pins 7/8 and 9/10 on the left side.
- ROOT CAUSE, Case 1: the renderer computed ONE shared pair grid and applied gaps only under `gapMode = !isQFN`, so every 4-sided package (QFN/DFN, QFP/LQFP/TQFP, at any silk rotation — the diamond is the quad rendering at every angle) dropped user gaps AND any built-in gaps entirely; quad lead Ys came from the gap-free grid. The header gap bug fixed earlier (a483234) had unified only the 2-sided path.
- ROOT CAUSE, Case 2: the same pair grid sized each row by the MAX line count of the two pins sharing the row index (pairH = max over both sides). A 1-line pin therefore inherited the opposite pin's wrapped second line as an empty band below it. On the TSSOP-20 left side the phantoms sat exactly under pin 7 (opposite pin 14, 2 lines) and pin 9 (opposite pin 12, 2 lines) — and also under pin 3 (opposite pin 18, 2 lines), masked in the screenshot by pin 1's own second line above it. This is a different mechanism from the e262ce8 phantom-row fix (that one was total height from a side's last pin; this one is mid-side spacing).
- FIX (js/render.js only, one mechanism, no per-package cases): the pair grid is deleted. Each side is an independent stack — sideTop/sideLead are built per side from that side's own pins only: a pin's top = stack start + heights of the pins above it on THAT side (height = its own line count) + its cumulative effective gap (built-in pkgGap + user pin.gap/gapSet/gapList through effGap, mm via the one gapK). The quad left/right sequences, header columns, SOT sidePins and default-split sides all feed the same builder; drawPin, the quad fanout stubW search, header body cells and the Notebook ruled lines (now the union of both sides' line bottoms) all read sideTop/sideLead. A null slot (quad EP placeholder, 1-row header's empty column) advances its side by one plain pitch and takes no gap. bodyBottom = max over sides of (that side's own last pin bottom + its trailing gapEnd) — the e262ce8 no-phantom-row rule kept. Editor needed no change: gap cards are stored on pins (pin.gap) and the quad editor's flat list carries them; the chart now honours what the editor already showed.
- FAMILY AUDIT (node matrix over the whole PACKAGES catalogue, 5,262 assertions, 0 failures — a 1-row gap mid-side shifts exactly that pin and the pins below it on its chart side by exactly one pair pitch (84) and nothing on the other side): BROKEN before, fixed now — QFN/DFN and QFP/LQFP/TQFP (gaps dropped, Case 1 direction) and EVERY 2-sided family in the Case 2 direction wherever opposite pins' line counts differ (pair-max row heights). ALREADY CORRECT and unchanged in behaviour — 2-sided gaps themselves (DIP/SOP/MSOP/TSSOP), SOT-23/SOT-89/SOT-223/SC-70/SOT-23-5 built-in pkgGap offsets, Headers (single, dual sequential, dual odd/even), Image (Arduino lead offsets byte-identical: 303.4 / 136.5 assertions unchanged). Quad silkRot 0/90/180/270 all shift by exactly 84; quad gapEnd now applies per side like any other side (a trailing gap on the shorter side grows the chart only once it passes the taller side, same rule as 2-sided).
- RENDER CHANGES (old vs new render.js, all 13 examples x full/no-remap = 26 renders): exactly 2 examples change, both Case 2 bug fixes, no others — CH32V003F4P6 (TSSOP-20: left pitch is now each pin's own line count [152,84,84,84,84,152,84,84,84]; phantom bands under pins 3, 7 and 9 removed, right side byte-identical geometry) and CH32V003J4M6 (SOP-8: left pins 2 and 4 each lose the phantom second line inherited from opposite pins 7 and 5; right side unchanged). Every other example, including QFN-28 CH591F/CH592F, Arduino Uno (Image) and Raspberry Pi GPIO (header), renders byte-identical.
- Verification: check.sh 86/86 (85 before + new test "item C: gap unification — quad gaps work, per-side heights kill phantom bands": DIP/SOP/QFN/TQFP/LQFP gap shifts per side sequence, SOT built-in gaps, SC-70-5/SOT-23-5 asymmetric + user gaps, Case 2 exact left pitch sequence, Arduino Image offsets; the header-gap test's source guard updated from the deleted gapMode flag to the unified-model assertion). Playwright on the real page (local server, fresh context per state, no page errors): TQFP-32-5x5 share link base vs +gap-after-pin-3 — pin 4 lead 449 -> 533 (+84 exactly), pin 8 +84, pin 3 and the whole right side unmoved; the Pins editor shows exactly one gap card ("Gap 1 rows + 0 mm") after pin 3 and the chart screenshot shows the matching empty band between pins 3 and 4 on the diamond's left side. TSSOP-20 CH32V003F4P6 as shipped: left lead Ys 197,349,433,517,601,685,837,921,1005,1089 — pitch follows each pin's own lines, no phantom bands. Whole-tree diff: only js/render.js, tests/run.mjs and this file changed.

## LM358 example: Mingjie's Custom / Stretch-Y tuning adopted (2026-12-23, queue Item D)
- Source: Mingjie's tuned file `LM358.pinout.json` — the shipped LM358 example (DIP-8, Dual Op-Amp, op-amps-only SVG overlay viewBox 202 192 149 121, marking hidden) with the overlay switched from Stretch to Custom: scale 1, scaleY 0.84, ptX 0, ptY -7. Pins already verified against the datasheet (1 OUT A, 2 IN A-, 3 IN A+, 4 V-, 5 IN B+, 6 IN B-, 7 OUT B, 8 V+); part/subtitle/spec/sets identical to the shipped example, so the only state change is the image tuning.
- GEOMETRY AUDIT (the Arduino method: SVG wire endpoints vs the chart's data-lead-y rows 247/331/415/499, pitch 84): the SVG's six wire endpoints — left x=205 at y 194/231.5/269 -> pins 1/2/3, right x=348 at y 232.5/269.5/307.5 -> pins 7/6/5 — at his values (image box 1296, 245.8, 208 x 268.8) landed at residuals +3.24/+2.55/+1.85/+4.77/+2.97/+3.38 chart units: ALL six below their row centres, a systematic offset, not scatter. Least squares over the six endpoints at scaleY 0.84 gives ptY -3.9 (optimal scaleY 0.8418, indistinguishable from his 0.84). ONE NUDGE applied: ptY -7 -> -4; scale, scaleY and ptX are his values untouched. Residuals after: +0.24/-0.45/-1.15/+1.77/-0.03/+0.38 (max 1.77 on an 84-unit pitch).
- FILE HYGIENE: his file's `image.link` carried a 3,758-char base64 PNG — the share-link raster copy (codec slot 15), an artifact of saving from a share link. Shipped examples carry `link: null` and the SVG in `image.data` is the artwork, so the copy was stripped to null. His iw/ih (149/121, from the viewBox) are kept, as the Arduino example keeps its dims.
- RENDER IDENTITY: node render of his original file vs the shipped example differs in exactly ONE SVG line — the overlay <image> element: x/width/height identical (1296 / 208 x 268.8), y 245.8 -> 242.8 (the 3-unit nudge, up). Everything else in the chart is byte-identical.
- Scope: examples/ only, per the queue brief — the library/ copy is NOT touched here; the later library-conversion bundle will re-derive it. Index entry for LM358 already existed and is unchanged.
- Verification: check.sh 87/87 (86 before + new test "item D: LM358 example adopts Mingjie's Custom/Stretch-Y tuning, wires land on rows": fit/scale/scaleY/ptX/ptY/link/marking asserts + all six endpoint residuals <= 2 chart units). Playwright on the real page (local server, no page errors): Examples menu -> LM358 loads, chart image box (1296.0, 242.8, 208 x 268.8) and lead rows match the node audit exactly, residuals +0.24/-0.45/-1.15/+1.77/-0.03/+0.38. Whole-tree diff: only examples/LM358.json, tests/run.mjs and this file changed.

## Image Overlay control refinements: shared row spacing, Centre in the Move row, slider steppers (2026-12-23, queue Item E)
- Report (Mingjie 2026-12-23 11:36, screenshot of the Custom overlay controls — Scale 100%, Stretch Y 84%, Move X 0 / Y -7 pt): the overlay control rows are too tight; the Centre button should be part of the Move control; the Scale and Stretch Y sliders need left/right fine-adjust buttons.
- SPACING (one shared rule, no overlay special case): the panel's control-row spacing is now a single CSS variable, `--rowGap: 10px` (was an 8px bottom margin on section direct children only, while rows nested inside a container — the whole Image Overlay stack, the header config, the custom-package fields — had NO gap at all and stacked flush, which is why the overlay looked tight). Section direct children space by `margin-bottom: var(--rowGap)`; the nested stacks (`#imageCfg`, `#imgControls`, `#headerCfg`, `#customPkg`) are flex columns with `gap: var(--rowGap)` and their children carry no vertical margins of their own (the Move hint and the derived line keep only their 68px left indent). Measured on the real page, the gap between consecutive control rows is exactly 10px in the overlay, Part, Package and Display sections alike.
- CENTRE IN THE MOVE ROW (supersedes the bd1ef02 title-bar placement for Centre only): the Centre button left the Image Overlay section title bar and is now a labelled `Centre` button (`.btn btn--md`) inside the Move row, bottom-aligned beside the X/Y pt fields in the new `.imgMoveWrap` flex row, so it reads as part of the Move control. Its behaviour is unchanged: it resets Move to 0 (offsetX/offsetY/ptX/ptY), keeping Scale/Stretch and the fit mode, and it is disabled when there is no image. Flip X / Flip Y STAY in the title bar as the icon toggles.
- FINE STEPPERS (one reusable pattern): `.sliderStep` buttons — a 26px `−` at the left end and a 26px `+` at the right end of the range input — now flank both percent sliders, Scale (the X scale) and Stretch Y (the Y control; there is no separate Stretch X control). One JS helper, `bindPctSteppers`, wires both pairs: each click steps the value by exactly 1 percentage point, clamped to the canonical 10..400% range; the slider and the number field stay in sync through the existing `updateImage -> syncImageCfg` path, and the sliders themselves are untouched.
- Scope: editor only (index.html, css/style.css, js/app.js) — render.js/data/codec untouched, so every chart renders byte-identical.
- Verification: check.sh 88/88 (87 before + new test "item E: overlay control refinements — shared row spacing, Centre in Move row, slider steppers"; two stale assertions from the title-bar bundle updated to the superseded placement). Playwright on the real page (local server, no page errors, 12/12 + placement/spacing probes): LM358 example loads Custom at Scale 100 / Stretch Y 84 / Move 0,-4 — every consecutive gap between the Image Overlay controls (rows and the Move hint alike) measures exactly 10px, as do the Part field gaps and every Display section child gap; Centre present in the Move row and absent from the title bar (Flip X/Y remain) — after setting Move to 25,-7, clicking Centre resets it to 0/0 keeping Scale 100 and Stretch Y 84; Scale + stepper 100 -> 101 and − back to 100, Stretch Y + 84 -> 85 and − back, number fields and sliders in sync each time; the Scale slider itself still works (set 120 -> field 120). Desktop 1280px and phone 390x844: no page overflow, phone gaps also exactly 10px and the phone stepper works. Whole-tree diff vs d241182: only index.html, css/style.css, js/app.js, tests/run.mjs and this file changed — render.js/data/codec and all examples untouched, so charts render byte-identical.

## Library conversion: one source under library/, organised by purpose (2026-12-23, approved bundle)

- The double maintenance is over: `examples/` is deleted and `library/` is the only source for the 13 curated parts. Before deleting, every examples file was diffed against its library counterpart: all differences were meta-only except LM358, whose examples copy carried the newer Item D overlay tuning. With Mingjie's explicit approval ("Merge and publish", 2026-12-23) the five fields (image.fit "custom", ptY −4, scaleY 0.84, iw 149, ih 121) were merged into the library LM358, keeping its richer meta; the merged file is non-meta-identical to the examples copy and all 13 parts render byte-identical to before the conversion (both views, hash-compared).
- Organisation is by purpose (Claude's plan, Mingjie's amendments): `library/<category>/<family>/<PART>--<PKG>.json` with category first — mcu/{ch32v003,ch55x,ch59x}, logic/74xx (74HC00; meta.family set to "74xx"), analog/opamp (LM358), board/{arduino,raspberry-pi}, examples (EXAMPLE). Vendor is demoted from folder to `meta.vendor` + a UI filter: multi-sourced parts (74HC00, LM358) have no true vendor, and boards are not chips.
- FROZEN CATEGORY RULE: the category list is exactly mcu / logic / analog / board / examples. A new category requires a decisions.md entry (this rule is also recorded in library/README.md and enforced by a test that every indexed part's category is on the list).
- A committed `library/index.json` replaces the deleted `examples/index.json` as the editor's local fallback (catalogue.json from the dist build still wins when present). It is generated by `scripts/gen-library-index.mjs` from the part files via the shared `scripts/library-index.mjs` shaping module, which `scripts/build-library.mjs` also uses — so the committed index and dist catalogue.json can never diverge; a test regenerates the entries and fails while the committed index is stale. Local development works without dist/.
- build-library.mjs: `examples` removed from the dist copy list; catalogue.json entries gain `category`; part page URLs are unchanged (part/<slug of part name>/), and the slug gains the package only when two files share a part name, so no page overwrites another.
- Browse Library is now a collapsible tree with a By category / By vendor toggle (segmented control, mode kept across opens; groups collapse via a shared collapsed-set). EXAMPLE stays pinned first in both modes and in the Examples menu; search flattens across all parts and also matches category/vendor/family text. Family subheads come from meta.family (board/ folders are named for the vendor — arduino, raspberry-pi — while their families are uno / gpio).
- Phase 0 tidy folded in (same bundle, Mingjie approved combining): `prototype/` → `archive/prototype/`; README now states `reference/` is design source material, not site code. CONTRIBUTING.md, the PR template, library/README.md, the Prepare Library Submission status text and docs/data-format.md updated to the category paths.
- Verification: check.sh 88/88 (index/canonical/EXAMPLE tests repointed at the library; the link round-trip test now strips meta, since share links never carried it; new assertions cover index freshness, the frozen category list and the build's category field). Library build produces 13 part pages with unchanged slugs and category in catalogue.json, and no dist/examples.

## Pins editor: one row-move model for every package (2026-12-23, unify-move bundle)

- Report (Mingjie 2026-12-23): "The moving handle are not always there, I cannot see it for LQFP — unify the logic for moving row, gaps, and left/right. Every package should use the same operation." Plus: the pin number's vertical alignment in the Pins editor is off, and there is no space on the left side of the pin rows. Correction from Mingjie the same day: "We don't put anything top or bottom, even for quad parts — all pinouts are left and right" — the editor has exactly two display groups, LEFT and RIGHT, for every package; no TOP/BOTTOM sections exist or were created.
- ROOT CAUSE: `editorSides` returned null for 4-sided packages, so quad parts fell back to one ungrouped, headerless list with no grips at all (and the number pill 1px from the builder edge). The chart, meanwhile, derived its quad left/right bands inline in render.js — a second, private copy of the side model the editor could not see.
- ONE SIDE MODEL: the perimeter derivation now lives in data.js as `quadSides` (left = pins 3s+1..N then 1..s; right = 3s..2s+1 then 2s..s+1, s = N/4), and `chartSides` routes quad packages to it. `chartSides` also honours a COMPLETE `state.sideOrder` on quad packages — the `pkg.sides !== 4` carve-out is gone, so the Item B rule (complete override wins, incomplete falls through) is now literally one rule for every package. renderSVG's quad branch consumes chartSides' sequences and only inserts the Pin 0 centre row after the first quarter; `editorSides` never returns null, so pinGroups yields Left/Right groups for quad parts exactly like every other family (pins the sides do not claim — beyond the package count — still land in the trailing ungrouped group with inert grips, as before).
- ONE COMMIT PATH: quad rows drag through the existing armCardDrag/commitRowDrag machinery (grip-armed, gap cards bundled with their pin, right-display flip translated back at the one boundary). Because the flat state.pins order does not drive a quad chart, commitRowDrag gained a quad branch beside the pkgDefinedSides one: a drag that departs from the perimeter derivation writes `state.sideOrder = [[left], [right]]`; a drag back to the derived order deletes it (the Item B rebalance rule, one level up), so a no-op drag on a pristine quad part changes nothing. Undo is the same whole-state snapshot mechanism for every family. The Natural/Reverse control (state.rightOrder) applies to quad right groups unchanged. Side-section header heights and the control's form were deliberately NOT touched (a segmented-vs-arrow prototype is pending Mingjie's pick).
- PIN ROW GEOMETRY (one construction, every family): pin rows had `padding: 3px 8px 3px 0` — no left inset. Rows now get the panel's standard 8px left padding (`.pinCard{padding-left:8px}`), so the pill sits 27px from the builder edge on every part (was 19px grouped, 1px quad). Number alignment is by construction, not by tuned offsets: the pill (22px) and the pin's first function block now share one top anchor — `.fnRow`/`.funcWrap` align flex-start, every function-wrap chip is exactly 22px tall (spacer and comment chips were 26px), and the number column's 5px top padding is gone — so pill centre and first-block centre coincide at 11px from the row top on every pin (measured delta was +2..+5px before, varying with the pin's badge/wrap layout; it is 0.0px on all 13 library parts + synthetic LQFP-32/SOT-23-3, desktop and phone, after the fix). Badge chips (26px, own column) are not function blocks and keep their size.
- RENDER IDENTITY: editor-side-model change only in effect — all 13 library parts render byte-identical before/after (node render comparison, 13/13 equal; the only render.js change is the quad branch consuming chartSides, which reproduces the previous derivation exactly at default state). A quad part with a user sideOrder now renders following it (that is the point of the fix); codec/JSON round-trips for sideOrder already covered quad-agnostically and are now asserted for QFN-28 too.
- Verification: check.sh 89/89 (88 before; the Item B test's "QFN ignores sideOrder" assertion updated to the unified semantics — derivation without override, complete override honoured, incomplete falls back — plus a new "bundle: unify-move" test: quadSides routing, editorSides never null, no inline re-derivation in renderSVG, the commitRowDrag quad branch, quad override round-trips + chart-follows, and the row-geometry CSS rules). Playwright on the real page (local server, fresh context per part): grips on every row of all 13 library parts + synthetic LQFP-32 and SOT-23-3; alignment delta 0.0px and pill inset 27px everywhere, desktop 1500px and phone 390x844. Drag matrix 38/38: within-side and LEFT↔RIGHT cross-side drags with chart-follows + undo-restore on LM358 (DIP-8), CH32V003F4P6 (TSSOP-20), CH592F (QFN-28), a synthetic LQFP-32 part, Raspberry Pi GPIO (HDR-2x20, drag inside the flipped Reverse right display), Arduino (Image, package-defined sides), and a SOT-23-3 whose built-in gap card travels with its pin.

## Image Overlay: Opacity joins the percent control set; Move row de-duplicated, hint deleted, cluster reordered (2026-12-23, overlay bundle)

- Reports (Mingjie 2026-12-23 15:15–15:17, screenshots): "opacity can use the same control set as scale or stretch Y"; the Move row's "pt" is duplicated (column headers "X (PT)" / "Y (PT)" AND a pt suffix inside each field); "remove the comment below, let user find out" (the "+X right, +Y up — or drag / wheel on the chart." hint); and Move should sit directly below Marking so it clusters with the three sliders.
- OPACITY = THE SCALE CONTROL SET: the bare 0..1 number field is replaced by the exact Scale/Stretch Y construction — an `.imgScaleWrap` row (`#imgOpacityRow`) with `.sliderStep` − / + buttons flanking a 0..100 integer-percent range input and the `%`-suffixed number field (same `imgOpacity` id). The model stays 0..1; the field shows percent with one decimal max (the Scale field's formula), the slider and steppers work in integer percent, and everything syncs through the existing updateImage -> syncImageCfg path. `bindPctSteppers` gains (min, max) parameters defaulting to the canonical 10..400 — Opacity passes 0..100, so its steppers step exactly 1% and clamp at 0% / 100%. The typed-float discipline is unchanged (the helper holds intermediate text; clearing the field can no longer silently zero the opacity), and the field joins the Shift+arrow ×10 list like the other percent fields. The section help text now names Opacity among the stepper sliders.
- MOVE UNIT ONCE: the column headers are plain "X" / "Y"; the pt unit lives only in the fields (the number-field helper's suffix, as with Scale's %). The "(pt)" aria-labels on the inputs stay — they are not visible duplication.
- HINT DELETED: `#imgMoveHint` is removed from index.html, js/app.js (its Custom-only toggling in syncImageCfg) and css/style.css — no replacement text anywhere. (The coordinate convention itself is unchanged and still documented in the section help and docs/data-format.md.)
- CLUSTER ORDER: the Move row moves from below Stretch Y to directly below Marking, so the section reads Image / Fit / Marking / Move / Scale / Stretch Y / Opacity — Move plus the three percent sliders form one cluster. Flip X / Flip Y stay in the title bar and Centre stays inside the Move row (Item E placements untouched); Move/Scale/Stretch still show only in Custom fit, Opacity in every fit, as before.
- Scope: editor only (index.html, css/style.css, js/app.js) + tests + this file — render.js/data/codec untouched; all 13 library parts render byte-identical before/after (node render comparison, 13 parts × full/no-remap = 26/26 hashes equal).
- Verification: check.sh 90/90 (89 before + new test "bundle: overlay opacity control set + Move-row cleanup"; the Custom-rows test's hint assertions inverted to assert the deletion, and the Item E test's Move-row slice and stepper-clamp assertions updated to the parametrized helper). Playwright on the real page (local server, no page errors, 22/22): LM358 (Custom) — section order Fit/Marking/Move/Scale/Stretch Y/Opacity, Move headers X/Y with exactly one pt per field, no hint text or element; Opacity starts at 100 (field + slider + chart attribute), − stepper -> 99 / 0.99, + clamps at 100, slider 40 -> field 40 / 0.4, typing 55 -> slider 55 / 0.55, 0% bound holds under −, slider restores 100. Arduino (Image type) — full Opacity control set present, stepper drives the chart to 0.99. Phone 390x844: same order, stepper works, no horizontal overflow.

## Unified nav: U3 centred stacked brand + U4 menu-hidden actions on narrow (2026-12-23, unified-nav bundle)

- Mingjie picked the exact package from the nav-unified prototypes (2026-12-23 15:53): "U3 centred brand + U4 menu icon hiding the actions". The earlier phone layout (44a49dc: brand + ALL controls on row 1, title/spec re-ordered to a full-width row 2) is superseded — it was the one place the DOM order was overridden, and in read-only it put brand + icons ahead of the part's identity.
- ONE ELEMENT ORDER: brand -> titleSpec -> actions at every width and in both modes (the DOM order; mode changes only which actions exist, width changes only wrapping). Wide (>600px) is visually unchanged: one row, 43px, one-line brand, actions at the right.
- U3 STACKED BRAND (narrow only): "PINOUT" over "Atlas", built from the real brand geometry via a new `brandStackedGroup` in brand.js (brandGroup was refactored into pinoutRun/atlasRun helpers; its output is byte-identical — verified over 256 parameter combinations, and all 13 library charts render byte-identical). Atlas is CENTRED under the PINOUT line (offset (PINOUT − Atlas)/2). At the shipped fs 13.7 the block is 59.4 × 29px (prototype: 59.58 × 29; Atlas offset 12.5 vs prototype 12.6). brand.js exports the run widths (BRAND_PINOUT_EM ≈ 4.338, BRAND_ATLAS_EM = 2.51) so the centring is arithmetic, not tuned. CSS swaps the marks: #brandMark hidden ≤600px, #brandMarkStacked hidden above it. The letters are larger than the old shrunk one-liner (13.7px vs 12.3px) — the wordmark is more legible, and the 29px brand block pairs with the 31.6px titleSpec block.
- titleSpec FLEX BASIS 0 (the prototype's key finding): `.titleSpec{flex:1 1 0;min-width:0}` in the narrow query. With basis auto, a long spec's max-content wraps the whole block to its own row, silently restoring the old layout for exactly the stress parts. The Arduino title survives beside the stacked brand at 390px (subtitle/spec tails ellipsize — the accepted cost); LM358 truncates nowhere at 390 or 360.
- U4 MENU BUTTON (narrow only): a ☰ button (#navMenuBtn, 38px tap target, aria-expanded + aria-controls="navRight") at the far right of row 1. The mode's action row is HIDDEN by default (`header:not(.navOpen) .navRight{display:none}`) and toggles in flow as the header's own second row — not a floating dropdown — RIGHT-aligned, the wide story. It applies to both modes (edit shows its five units, read-only its three). The toggle is view behaviour only: a `navOpen` class on <header>, no state field, nothing in the codec/JSON, not persisted across loads (it does survive an in-page edit/read-only switch, which is not a load). Measured at 390px in both modes: collapsed header 47px (was 78.6), expanded 85px; wide stays 43px.
- NOT TOUCHED: the Pins-editor side headers and the Natural/Reverse order control (separate parked decision), the Library/Examples nav button behaviour, the overlay section. Editor chrome only — render.js/data/codec state model untouched.
- Verification: check.sh 90/90 (89 before; the 44a49dc phone-header test rewritten for the unified block + stacked geometry + view-only-toggle assertions, and the one-button-base test's nav-button count 8 -> 9 for the menu button). Playwright on the real page (local server, no page errors, 35/35): wide edit + read-only unchanged at 43px with the one-line brand and no menu button; 390×844 and 360×740 narrow edit + read-only — collapsed 47px / expanded 85px, stacked brand 61.4×29 incl. padding with Atlas offset 12.5, actions hidden by default, right-aligned when open (right-edge slack 0), read-only expanded shows exactly copy/download/edit, Arduino title intact collapsed, LM358 untruncated, no horizontal overflow anywhere. Whole-tree diff vs 650063d: only index.html, css/style.css, js/app.js, js/brand.js, tests/run.mjs and this file.

## Empty-pin cleanup: beyond-count pins are dropped only when empty (2026-12-23, empty-pin bundle)

- Principle (Mingjie 2026-12-23): "if user defined 30 pins but accidentally change to a 8 pin package, we should keep those pins and grey them out. However, we should not keep all empty pins like all the way to 144." His TQFP-32 part carried stray empty pin entries to 43 and showed eleven greyed ghost rows under RIGHT.
- DEFINED (has content) = anything the user put there: any block in any row (function, badge, comment, spacer, badgeSpacer, remap), a user gap (gap / gapSet / gapList), or a custom display number (num). The predicate is `pinHasContent` in data.js, shared by both enforcement points.
- DROP RULE: a pin with n > the current package's pin count AND no content is removed from state. Enforcement is at the two funnels so the rule holds everywhere: `canonicalizeState` (format.js — part load via file and share link, save/share encode, undo restore, draft restore) and the editor's `resizePins` (app.js — every package switch and pin-count change), which previously kept ALL extra pins "in case user reverts package". Pin 0 is exempt (exposed pad, always kept); within-count pins are never dropped, empty or not; beyond-count pins WITH content are never dropped.
- RENDERING UNCHANGED: beyond-count pins still render greyed with the inert grip in the trailing ungrouped group — after the drop rule, the only greyed rows that can exist are content-carrying ones, which is exactly the accidental-switch protection: a 30-pin part switched to an 8-pin package shows pins 9–30 greyed and intact, and they return to life when the package grows back. No renumbering; saved/exported JSON keeps content pins (they are user data). The chart is untouched (activePins already excluded beyond-count pins).
- Verification: check.sh 91/91 (90 before + new test "bundle: empty-pin cleanup" covering: 30 content pins 32→8 kept greyed and 8→32 live again; empty strays to 144 dropped on canonicalize/file/link load with zero entries beyond the count; within-count empties untouched; gap-only / gapSet-only / gapList-only / num-only / comment-only / spacer-only beyond-count pins kept; Pin 0 kept; resizePins source carries the same rule). Playwright on the real page (no page errors): Mingjie's case (TQFP-32 file with empty strays to 144) loads with exactly 32 pin cards and zero inactive rows; the 30-content-pin part switched to DIP-8 keeps 30 cards with pins 9–30 greyed and back on TQFP-32 all live; a part with empty pins 9–32 switched live to DIP-8 drops to exactly 8 cards. All 13 library parts render byte-identical before/after (length + hash comparison) and keep their pin counts.

## Package row: one labelled-row grammar + Type/Family/Kind taxonomy + DFN family (2026-12-23, pkg-row bundle)

- ONE GRAMMAR (Mingjie 2026-12-23: "When switch to header package, the control is not consistent with IC package or image. Make them consistent."): the Package section's first row is a `.segRow.customRow` like the Colors/Custom rows — left "Package" label always present, a small top label above EACH select (Type / Family-or-Kind / Package), `#hdrTopLabels` and the `hdrMode` rules deleted. Row height is 48px in every branch, desktop and phone (before: IC/Image 32px with unlabelled selects, Header 55px with a separate full-width label strip and the left label hidden). The unified row is 16px taller than the old IC/Image row — the price of giving those selects the labels every other row already has — and 7px shorter than the old header stack. Phone cost (accepted in the prototype): the Header Package value ellipsizes ("HDR-2x8 (…") because the row shares width with the label column; the section chip carries the full name.
- TAXONOMY (Mingjie's sketch, then "Ship it"): Type = ICs / Image / Connector. ICs -> Family -> Package; Connector -> Kind -> Package; Image has no middle layer (slot collapses, grid `1fr 2fr`). It is a thin layer over the untouched engine: UI variables `pkgBranch` / `connKind` / `pkgFamily` plus one translator, `engineType()`, which reports the family string the pre-taxonomy code expected from the Type select; every engine read (syncCustomPkg shape conversion + seed, the pkg change handler's Header check) goes through it, and everything downstream (headerCfg, customPkg, image controls, canonicalize) is unchanged. On load, buildEditor classifies the state: IMG custom -> Image; HDR custom -> Connector with Kind from the saved header kind; anything else -> ICs with the preset's family (a QFP-shaped Custom is filed under LQFP — the shape, not the family, drives its geometry).
- FAMILY LAYER (ICs): the middle select lists the package families — the presets' `type` field — and the Package select narrows to that family's presets + Custom… (was: all 65 presets in one grouped list). Switching family selects its first preset unless the current package belongs to it. Header labels: "Family" for ICs ("package family" is the industry term for this level), "Kind" for Connector — each branch's middle word names what the layer is.
- CONNECTOR KINDS: USB / Pin Header / Pin Socket (Mingjie's terms; the engine kind values stay header/socket — renames are UI labels only, and Pin Header/Pin Socket share the one HDR variant list, kind living in the header config as before; switching Kind on a live header re-kinds it in place). Columns widened 88/92 -> 106/110 so "Connector" / "Pin Header" never ellipsize on desktop; on phone the Package value truncates further ("HD…"), Type/Kind stay fully readable.
- USB IS A PLACEHOLDER, NOT A DESIGN: no USB package geometry exists. Its Package slot is a disabled select reading "Not designed yet", and choosing USB changes ONLY the row — state, chart, preview and chip keep the previously selected package; the header/Custom field groups hide while it is selected (the marking greying is carried over from the header family). What a USB geometry is (shell, tongue, TH vs SMD, A/B/C/mini/micro) is separate future work.
- DFN FAMILY SPLIT: DFN-6, DFN-8, DFN-10 and WSON-8 are reclassified type "QFN" -> "DFN" in data.js (ten families now: DFN, DIP, LQFP, MSOP, QFN, SOIC, SOT, SSOP, TQFP, TSSOP). DFN is the two-sided sibling of the four-sided QFN — a different lead layout, so it gets its own family. Audit of preset-`type` consumers: the renderer never reads preset.type (pkgOf returns the preset itself; geometry comes from `sides` and the preset's own `ep` field — DFN/WSON stay sides:2, ep:"inherent"), currentEp reads the preset `ep` field, and the tests key DFN behaviour off preset ids. The one behaviour keyed off the old type was the custom seed/shape path, and it is preserved explicitly: the syncCustomPkg shape map and the seed map both carry DFN:"QFN" — a custom seeded from a DFN preset takes the QFN shape exactly as before the split (CUSTOM_PKG_TYPES, the codec vocabulary, has no DFN and is unchanged).
- Verification: check.sh 92/92 (91 before; the simplified-header-config test's squeezed-row assertion rewritten for the unified row, the Image-plumbing and headerCfg-gating assertions retargeted to the taxonomy plumbing, + new test "bundle: package taxonomy" covering the DFN split, family list, classification strings, family filtering, the USB placeholder and the unified-row structure). Render identity: EVERY preset in the catalogue (70 presets × EP off/on, chart + package preview) plus the 5 custom shapes and all 13 library parts — hashes identical before/after. Playwright on the real page: all branches desktop + phone, 48px row everywhere, Header->Socket derived line flips, USB row-only, zero page errors.

## Unified nav: U4 actions become a popup-shell overlay (2026-12-23, nav-overlay bundle)

- Reversal (Mingjie 2026-12-23, minutes after the in-flow U4 shipped in 6689e61): "make the popup menu an overlay, so the pinout chart do not shift after opening it." Approved from the nav-overlay-menu prototype ("Approve — ship the overlay menu"). The in-flow second row grew the header 47px -> 85px and pushed the chart down 38px; the overlay keeps the header at 47px open or closed and the chart-top delta is 0px in both modes (Playwright-measured at 390x844 and 360x740).
- SHELL, NOT A SECOND SPECIES: openNavMenu() calls the same showPopup as Examples/Download with the same option set (menuKey "navMenu", align "right", liveAnchor, gap 6, scroll "move", globalEsc, isAnchorTarget = the menu button, onClose resets aria-expanded). Popup chrome is the download menu's (.blockPopup.navMenuPopup) plus one row rule (.navMenuPopup .navRight) that keeps the moved nav a single flex row inside the panel. Clamping, Esc / outside-click close and button-toggle behaviour are inherited.
- THE REAL NAV MOVES: the build appends the actual #navRight into the popup; onClose appends it back to the header (it was the last child, so order is restored). No clone — every button keeps its listeners and ids, and the read-only visibility rules keyed off .navRight hold inside the panel (read-only shows exactly Copy Link / Download / Edit). CSS: the <=600px block's in-flow pair (.navRight order/flex + header:not(.navOpen) display rule) is replaced by the single `header .navRight{display:none}`; index.html unchanged; the navOpen mechanism is deleted everywhere. Wide is untouched (43px, no menu button).
- ACTION CLICKS CLOSE (the Examples select behaviour): a delegated click listener on the popup closes after the clicked button's own handler ran. The button is found via e.composedPath(), NOT e.target.closest("button") — the theme and copy-link buttons replace their own innerHTML mid-dispatch, orphaning e.target (found by the prototype's Playwright run: theme fired, menu stayed open). Examples / Download are excepted: their own menus replace this one through the shell.
- SUB-MENU ANCHOR FALLBACK: Examples and Download anchor to elements inside #navRight; opened from the overlay, the shell closes the overlay first (restoring the nav into the hidden header row), leaving the natural anchor with an empty rect. Both open functions fall back to anchoring on #navMenuBtn when their anchor sits inside the open popup (popupEl?.contains(anchor)) — the sub-menu hangs from the same top-right corner (Examples at top 48, all 13 entries). The fallback never triggers on wide, so wide geometry is byte-identical.
- HIGHLIGHT NEEDED THREE MOVES (the hard case, all found by Playwright): the search field cannot survive a plain close — (1) its button's handler opens the field inside the popup, and the restore move drops the field's focus, whose blur-collapse (dispatched after the move) undoes the open; (2) back in the header the field sits inside the display:none nav row, so it can neither show nor take focus. Shipped handling: in the delegated listener the Highlight button blurs the field first (its collapse runs harmlessly inside the closing menu), the menu closes, the field is parked as a direct header child (its <=600px rule already positions it as the header's full-width overlay), and the button is re-fired to open + focus it there. The field returns to the highlight wrap when it next collapses (blur listener) or on a breakpoint cross. The park/unpark pair is flag-guarded (searchParked): moving the focused field fires its blur mid-move, and a second mover inside that blur handler throws in Chrome — the guard makes the restore single-shot.
- BREAKPOINT CROSS: a matchMedia("(max-width:600px)") listener closes the menu on a cross (on wide the live anchor becomes display:none and positionPopup would park the panel top-left) and unparks the search field (wide shows it inline in the nav row when open).
- KNOWN COST (accepted with the prototype): Copy Link's check feedback is not seen — the menu closes on the action; the clipboard write itself happens. Clicking the menu button while a sub-menu is open closes that menu and opens the nav menu (the shell's anchor-toggle guard only recognises the sub-menu's own anchor).
- Scope: js/app.js, css/style.css, tests/run.mjs, this file. index.html unchanged; render.js/data/codec untouched — all 13 library parts render byte-identical before/after (node render comparison, 13 parts x full/no-remap = 26/26 hashes equal).
- Verification: check.sh green (the unified-nav test rewritten for the shell wiring: verbatim <=600 block, composedPath close, anchor fallbacks, navOpen gone, popup chrome; the no-menu-state-in-codec/format/data assertion still holds; 91/91 against its 86ca085 base, 92/92 in the merged tree it landed in — main had advanced to 71f2356, the pkg-row bundle, during this bundle's push, so the change was three-way merged onto it and the full gate + Playwright + render-identity checks re-run on the merged tree). Playwright on the real page (local server, 54/54, no page errors): 390x844 + 360x740 — header 47px open and closed, chart-top delta 0 in edit and read-only; the real #navRight moves into the panel and returns; edit panel shows the five edit units, read-only exactly copy/download/edit; theme fires and closes; Highlight ends with the search field open and focused; Examples opens anchored at the menu button (top 48, 13 entries) and loads the Arduino through it; Download opens anchored the same way; Copy Link fires and closes; read-only is entered and left from the overlay; Esc and outside-click close; breakpoint cross with the menu open closes it (header 43px on wide, nav visible), a parked search field returns to the nav row on cross, and Esc-collapse after parking restores the field with no page errors (incl. the double-park sequence). Wide 1280: header 43px, menu button hidden, nav in header.

## Pins header icons: sort toggle (123 / L/R) + Remap/EP as icon toggles (2026-12-23, pins-header-icons bundle)

- SORT TOGGLE (Mingjie: "Two orders. 1 - by pin numbers. 2 - By left and right, top to down", then "Use icon like (123) / (L/R)", then "Sort toggle (123 / L/R) deliver with remap and EP icons."): ONE pill button, first in the Pins header's option cluster; its face is a glyph plus the current order's mark in words — `123` in Number mode, `L/R` in grouped mode — never icon-only. One tap toggles. Tooltip and aria-label name the current order and the action ("Order: by pin number — tap to change"); aria-pressed marks Number mode. The segmented 3-option control (Chart / Number / L/R) and the ascending re-sorted L/R from the first prototype are superseded: there are exactly two orders.
- THE TWO ORDERS: "L/R" IS today's grouped band view exactly — each side's band sequence as drawn, read top to down (TQFP-32 Left = 25–32 then 1–8; CH592F Left = 22–28 then 1–7; a DIP's right side stays mirrored), and the rightOrder Natural/Reverse preference applies ONLY in this mode. "Number" is one ungrouped list, pins ascending 1→N, Pin 0 rendered ahead of the list as today and never part of the sequence. In Number mode every grip (pin rows, gap cards, trailing gaps) renders inert — a sort is not a sequence, so dragging cannot rewrite the band order from the numeric view; block/gap editing works in both modes.
- VIEWER PREFERENCE ONLY: the mode persists in localStorage `pinSort` ("lr" / "number", try/catch — the openSection / panelW pattern). The word pinSort exists nowhere in data.js / format.js / codec.js / render.js: it is never part of a part's state, the JSON or a share link, and the chart never changes (all 13 library parts render byte-identical in both modes).
- REMAP + EP ARE ICONS NOW: both are `.hdrCircle` buttons (24×24 disc, 15px glyph) — the section headers' own species (Flip X / Flip Y, Add Set). Same ids (`noRemapView`, `epToggle`), same click handlers, same behaviour; only the face changes. State is the species' existing `.on` treatment (accent-filled disc, white glyph) synced with aria-pressed; Remap's disabled state (no remapping functions on the part) is the species' `:disabled` opacity and its tooltip still flips to "No remapping functions". Tooltips and aria-labels keep the full words ("Show Remapping Functions" / "Remap", "Show Exposed Pad (EP / Pin 0)" / "Exposed Pad (EP)"). Wiring adaptations are inside the two sync functions: state syncs via aria-pressed + `.on` instead of aria-checked, `syncEpControls` hides the button itself (was the wrap span), `syncRemapControl` puts the tooltip on the button (was the wrap), and the EP click handler reads aria-pressed.
- GLYPHS: Remap = two opposing swap arrows (the universal swap/exchange mark — a pin's function exchanged for its alternate; the literal alternative, solid block → dashed block, was drawn and rejected: at 15px the dashes collapse and it reads as a chain/loop mark). EP = a square outline (the package in top view) with a filled centre square — the exposed pad as datasheets draw a QFN footprint (a leaded variant was drawn and rejected: reads as an adjustment knob large, ticks vanish at real size). The pad is drawn large — 6.5 of the 16-unit body, about double the prototype's first-draft pad area — per Mingjie's amendment (2026-12-23 17:58): "make the centre pad bigger".
- DELIBERATE EXCEPTION TO THE ONE-ON/OFF-CONTROL RULE: the .tog switch remains the on/off species everywhere else (Custom-package Auto switches, Layout show/hide, Package Width Auto, block popup); these two space-starved header toggles take the headers' own icon species instead. The pair measured 126.5px as word+switch controls and 55px as icons (71.5px back); on phone the words were already hidden below 520px, leaving two identical bare switches distinguishable only by tooltip — the icons are self-evident and the full cluster (sort pill included) stays on one line at 390px with no summary wrap. The sort pill is 58–60px against the segmented control's 142px.
- Scope: index.html, js/app.js, css/style.css (6 lines for the pill; the icon half needs zero CSS — `.hdrCircle` / `.on` / `:disabled` already exist), tests/run.mjs (the three old-face assertions — "remapCheck exactly once", "short labels Remap / EP", "noRemapView is a switch" — rewritten for the new faces, + a new bundle test), this file. data.js / format.js / codec.js / render.js untouched.
- Verification: check.sh green (92 before; the three rewritten assertions + the new "bundle: pins header icons" test asserting the exact editorSides sequences for CH592F / LM358 / Raspberry Pi GPIO in L/R, the Number merge+sort to 1–N with band-order non-mutation, the L/R-only right-side flip, the grip-inert guards, persistence wiring and pinSort's absence from the state pipeline). Playwright on the real page (desktop + phone 390px): full cluster on one line, toggle flips views with the DOM sequences matching, Remap/EP aria-pressed/.on track and produce their effects (Pin 0 card appears/disappears with EP; chart re-renders with Remap), zero page errors. All 13 library parts render byte-identical before/after.

## EP glyph: 2 pins per side (2026-12-23, ep-glyph micro-bundle)

- Mingjie's pick (2026-12-23 18:06): "Swap arrow, 2 pin per side. Ship it" — Remap keeps the two opposing swap arrows shipped in ebe2204 (no change); the EP glyph becomes the 2-pins-per-side variant drawn in the pins-header-icons micro-prototype (mockups/pins-header-icons/ NOTE addendum).
- THE PICK OVERRULES THE PROTOTYPE'S READABILITY CAUTION: at the real 15px size the eight lead ticks merge toward a gear/sun rosette around the pad, and the prototype recorded the variant as "not recommended". Mingjie saw that verdict and the comparison shots and chose the variant anyway — his call, recorded here so the caution is not re-litigated.
- GEOMETRY EXACTLY AS DRAWN: 11×11 body (rect 6.5,6.5 rx 1.5), exactly two 2.6-long lead ticks on each of the four sides at ±2.75 from centre, centre pad 4.6×4.6 (the enlarged proportion against the smaller body). Same #epToggle button, same .hdrCircle / .on treatment, same handler and aria — only the SVG paths changed. No behaviour, layout, state, codec or render changes.
- Verification: check.sh 93/93 (the one EP-glyph assertion in tests/run.mjs updated to the new paths). Playwright on the real page (CH592F, desktop 1280 + phone 390×844, zero page errors): the button carries the variant glyph and the old 16×16 outline is gone, Remap's glyph is untouched, EP on/off flips aria-pressed/.on, Pin 0 appears/restores and greys when off, the chart pad hides and restores byte-identically. Render identity: every preset, custom shape and all 13 library parts hash-identical before/after.

## Duplication audit #1: one Auto key list (2026-12-23, background queue)

- The Custom-package Auto key list existed twice: `CUSTOM_AUTO_KEYS` in format.js (["bodyW","bodyL","span","pitch","lead"]) and `CP_AUTO_KEYS` in app.js (["pitch","lead","bodyL","bodyW","span"]). The format.js order is load-bearing — codec.js packs `pkgCustom.auto` as a bitmask indexed by it and canonicalizeState re-emits in it — so the editor's divergent order was a silent codec-corruption risk if the two ever drifted in membership.
- Fix: `CP_AUTO_KEYS` deleted; app.js imports `CUSTOM_AUTO_KEYS` from format.js (its two "all Auto" writes and the typed-field membership check use it). No codec, format or render change. The editor now writes the in-memory array in canonical order; every consumer reads it by membership (`.includes`) or per-key, and canonicalize already re-emitted in canonical order, so nothing observable changes.
- Byte-compat proof: all 13 library parts plus Custom states of every type with Auto subsets written in BOTH orders produce identical share links, JSON and renders before/after (111 hashed rows, 0 differences). A regression test ("auto keys: one canonical list (format.js), frozen codec order") pins the frozen order, the per-key bit positions (mask 31 for the full set), the single-source wiring in app.js, and link/JSON identity from either written order.
## Library plan Phase 1 deltas + Phase 2 Browse Library (2026-12-23, library-plan bundle)

- ADOPTED PLAN: Mingjie adopted the pasted 3-phase library plan as-is (2026-12-23 16:08), answered its six open questions (17:54) and said "Ship it" (17:55). This bundle is Phase 1's remaining deltas + Phase 2's UI; Phase 3 (NE555 / LM393 / 74HC595 / STM32F103C8T6 / Raspberry Pi Pico / ESP32-WROOM-32) is a separate later bundle. The earlier same-day simple-tree direction (one Category > Vendor > Family > Part tree, no toggle) is superseded by the plan's two-view design.
- EXAMPLES CATEGORY REMOVED: library/examples/ is deleted; EXAMPLE is no longer a library part. The frozen category list is now mcu / logic / analog / board (library/README.md updated). scripts/library-index.mjs no longer pins EXAMPLE first — entries sort by part name.
- LAYER "Examples" RETIRED: the four parts that carried it (74HC00, LM358, Arduino Uno, Raspberry Pi GPIO) are now "Community". The layer vocabulary is Verified / Community (library-index.mjs already defaulted a missing layer to Community). Part-row marking follows the new semantics: a part row shows a "Verified" tag iff layer === "Verified"; Community parts are unmarked (before, every row carried its layer text). Pin data untouched — all 12 remaining parts render byte-identical.
- FIRST LOAD LANDS ON THE LM358: the embedded GENERIC_EXAMPLE state is removed from js/data.js (with blankExample and the now-unused fn/badge helpers). With no draft and no share link, init awaits the library index (libraryReady) and loads the LM358 part file like any library load; if the index or the file cannot be fetched (offline, file://), it falls back to a blank part. The bad-hash fallback (no draft) also lands on the blank instead of the EXAMPLE. The pre-load placeholder state is the blank.
- "+ NEW" IS A BLANK SOP-16: startNew() loads blankPart("SOP-16") — unnamed, no functions, the default sets (GPIO / Power / Ground / Default). The New-confirm modal's "nothing to lose" set is the blank itself plus any library part loaded untouched (designJson remembered in libraryJsons on every library load, first load included) — an untouched LM358 landing therefore starts New without the modal, the role the embedded EXAMPLE used to play.
- ONE LIBRARY SURFACE: the nav button (same #examplesBtn element, label now "Library") opens the Browse Library panel at the nav spot through the shared popup shell (menuKey "library", the span anchor + nav-overlay fallback unchanged). The Share step's Browse Library button and its popup are deleted; the flat Examples dropdown is gone. There is one grouping implementation (libTree/libGroup in app.js).
- PANEL HEADER = SEARCH + TWO-ICON SWITCH: one row — search field plus two 28x28 icon buttons (layers glyph = By category, tag glyph = By vendor), each with title, aria-label and aria-pressed; the choice persists in localStorage "libGroupBy" (try/catch, following the viewer-pref pattern). No title row, no text mode buttons.
- CATEGORY VIEW: category > vendor > family > part, vendor level ONLY under MCU and Dev Boards (Logic/Analog go straight to family). VENDOR VIEW: vendor > category > family > part. Labels: MCU, Dev Boards; families CH32V003 / CH55x / CH59x / 74xx / OpAmp / Uno / GPIO via LIB_FAM_LABELS (the libLabel title-case fallback covers future keys).
- GENERIC READS TWO WAYS (Mingjie's rule #6): the stored vendor value stays "generic"; inside the category hierarchy its node reads "Generic", in the vendor view it reads "Multi-vendor" and sorts LAST among vendors (sortLast in libGroup, overriding the natural sort for that one node).
- TREE RULES: collapsible, COLLAPSED by default (libOpen starts empty; state kept per group path for the session), part counts on every group node, natural case-insensitive sort at every level. Single-item board families collapse — a Dev Boards family with one part (within its vendor) lists the part directly under the family node's parent (today: Uno under Arduino, GPIO under Raspberry Pi, in both views). Search matches part / package / layer / spec plus category, vendor (key AND both display words) and family (key and label); matching parts keep their tree and their branches are forced open while a query is present.
- DOCS: data-format.md layer vocabulary, CONTRIBUTING.md layers line, library/README.md (category list, layers, no-EXAMPLE note), build-library.mjs catalogue texts (Examples layer removed). The PR template already said submissions are Community — unchanged.
- LIBRARY PHASE 3 — SIX NEW PARTS (2026-12-23, the adopted plan's Phase 3; every pin from the manufacturer's official datasheet, URL in meta.source, layer "Community" for all six): NE555 (analog/timer, DIP-8, TI SLFS022K Table 4-1), LM393 (analog/comparator, DIP-8, TI SLCS005AH Table 4-1; supply per its Recommended Operating Conditions for the plain non-B/non-V device: 2-30V), 74HC595 (logic/74xx, DIP-16, TI SCLS041J Table 5-1), STM32F103C8T6 (mcu/stm32f1, LQFP-48, ST DS5319 Rev 20 Table 5 + Figure 8 — pin numbers cross-checked between the table's LQFP48 column and the pinout figure; Default alternate functions as normal blocks, the table's Remap column as dashed remap blocks, JTAG main functions JTMS/SWDIO etc. as Debug blocks with the GPIO name as a remap block), Raspberry Pi Pico (board/raspberry-pi, family "pico", Image/Custom 21 x 51 mm, pitch 2.54, sidePins [[1..20],[40..21]]; pins from the Pico datasheet Figure 2 pinout + section 2.1 — GP0-GP22/GP26-GP28 with their SPI/I2C/UART boxes, AGND on pin 33, RUN on 30), ESP32-WROOM-32 (board/espressif, family "esp32", Image/Custom 18 x 25.5 mm, pitch 1.27, sidePins [[1..24],[38..25]] wrapping the bottom edge in physical order; pins from Espressif datasheet v3.8 Table 2, RTC_GPIOx aliases omitted).
- NEW VENDOR/FAMILY LABELS: LIB_VENDOR_LABELS gains st -> "ST" and espressif -> "Espressif"; LIB_FAM_LABELS gains stm32f1 -> "STM32F1", esp32 -> "ESP32", timer -> "Timer", comparator -> "Comparator", pico -> "Pico" (registered explicitly even where the title-case fallback would agree).
- ESP32 PHOTO PENDING: the part ships as an Image package with the image unset (no "image" key — the canonical form of null; it renders as the dimensioned area with pin bands, verified in Playwright). Mingjie to supply a photo of his module; the overlay can be added later without touching pin data.
- ESP32 GND PAD NOT CHARTED: the module's bottom GND pad (pin 39 in the datasheet layout figure) is deliberately NOT a Pin 0 row — a Pin 0 bottom row on an Image package breaks the renderer's footer/legend geometry (the alignment-geometry test caught it: legend block top off by ~251pt). Recorded in the part's meta.notes. Revisit if the renderer gains Pin 0 support for Image packages.
- TEST COUNT: the LQFP/TQFP bundle test's curated-library count moves 12 -> 18 with this bundle.

## Mobile popups: badge actions in the one popup, strict centring, 350 floor (2026-12-23, mobile-popups bundle)

- BADGE BUG ROOT CAUSE (proven by the joint prototype, mockups/mobile-popups/): one CSS line — `@media(hover:none){.stripBlock .blkZone,.badgeEars .blkZone{display:flex}}` — matched permanently on any phone, so every badge's duplicate/delete ears rendered at once (80/80 zones on the Pi GPIO part under touch emulation; desktop 0 idle, exactly 2 on hover). The rule predates the 2026-12-23 queue run (byte-identical at 2972b8c and every commit since) — NOT a regression from the recent bundles. The pin-17 "overlap" was the same cause: the discs never overlap; adjacent badges' ear circles crowd the 4px gap.
- FIX: badge ears are a hover-capable-pointer affordance only — the reveal rules moved under `@media(hover:hover)` and `.badgeEars .blkZone` is removed from the hover:none rule. Function-block touch zones (.stripBlock) keep their always-shown-on-touch design, untouched. Desktop hover/click behaviour unchanged.
- NO NEW POPUP (Mingjie correction 1, overriding the prototype's badge actions menu — openBadgeMenu is NOT shipped): "I must use the existing popup to do all actions, not a new one." The existing block popup's foot gains a Duplicate button beside Delete (`.popDup`, neutral card button), shown for any existing block — badges and function blocks alike, since they share that popup. Duplicate clones the saved block at ci+1, exactly like the desktop ear. On touch, tapping a badge follows the standard click path into that popup, where Edit / Duplicate / Delete all live.
- STRICT CENTRING (Mingjie correction 2): at viewport <= 600px (the existing phone breakpoint), positionPopup centres every shell popup on BOTH axes of the VISUAL viewport (visualViewport width/height/offsetLeft/offsetTop), not horizontal-only as prototyped. The box is first capped to the visual viewport minus the shell's 8px margins; a popup taller than that is top-anchored at the margin by the centring math and scrolls internally. One mechanism in positionPopup for every showPopup consumer; above 600px the anchored placement is byte-for-byte the old code.
- SECTION FLOOR 350 (Mingjie correction 3 — his number, not the prototype's 344): `#panel{min-width:350px}` in the single-column (<=1020px) layout; the splitter clamp rises 320 -> 350 and a saved narrower width is re-clamped on load (floor 350, ceiling 1000, default 460). At <=600px the main side padding compresses from 10px to 5px per side, so a 360px phone shows the 350px panel whole (360 - 2*5 = 350) with no horizontal scrolling.

## Duplication audit #2: one style-defaults definition (2026-12-23, background queue)

- The style defaults (chipW 150, chipH 50, leadColor "Silver", pkgColor "Black", markingColor "Auto", titleFs 100, subtitleFs 42, blockFs/specFs 36, fonts Sans/Mono/Sans/Mono + subtitle Sans, silk Mono) were stated three times: as literals in canonicalizeState (format.js), as the elision comparisons in codec.js pack(), and as the `||` fallbacks in codec.js unpack(). The "only the first 6 of SPACING_KEYS ride in the link tuple" rule was likewise written three times (codec pack, codec unpack, and migrateLegacyState's literal spacing defaults).
- Fix: format.js exports one `STYLE_DEFAULTS` object (plus `LINK_SPACING_KEYS = SPACING_KEYS.slice(0, 6)`); canonicalizeState fills from it, codec pack elides against it, codec unpack restores from it, and migrateLegacyState's legacy-spacing fallbacks read DEFAULT_SPACING. codec.js no longer contains any of the default literals. Pure refactor — no visual, state, codec, JSON or share-link change.
- Byte-compat proof: all 18 library parts plus a 45-state battery exercising every defaulted field at and off its default (each scalar, each font slot, each link spacing key, subtitleGap alone and mixed, ext-slot neighbours) produce identical share links, JSON and renders before/after (63 hashed rows, 0 differences). A regression test ("style defaults: one canonical definition (format.js STYLE_DEFAULTS)") pins the frozen STYLE_DEFAULTS values, the LINK_SPACING_KEYS order, the single-source wiring (codec imports both, restates no literal), canonical fill from the definition, and the elision agreement (explicit defaults link/save byte-identically to omitted defaults).

## Duplication audit #4: one gap-scale definition (2026-12-23, background queue)

- The pair-pitch scale behind gapK (pt per mm for gap fine offsets) was derived three times from the same arithmetic — (max(68, chipH + 14) + 16) / pitch: in render.js (LINE_H and the gapK used to lay out both pin bands), in format.js (the load-time conversion of legacy {rows, pt} gaps to mm, at the state's own scale), and in app.js (gapKOf, the ±400 pt clamp behind the editor's gap mm fields). Same numbers today; a block-height scaling change in any one layer would silently desynchronise the chart, the load-time conversion and the editor clamp.
- Fix: data.js exports one definition — `lineHeightPt(chipH) = max(68, chipH + 14)`, `pairPitchPt(chipH) = lineHeightPt + 16`, `gapKFor(chipH, pitchMm) = pairPitchPt / pitchMm` — and all three layers call it: render.js derives LINE_H from lineHeightPt and gapK from gapKFor, format.js converts legacy pt gaps at gapKFor(style.chipH, gapPitchMm), app.js gapKOf delegates to gapKFor. Each site keeps its own inputs (renderer-clamped CHIP_H, canonical style.chipH, editor `state.style?.chipH || 50`; catalogue pitch vs pkgCustom.pitch in format) — only the shared arithmetic moved. Pure refactor — no visual, state, codec, JSON or share-link change.
- Byte-compat proof: all 18 library parts (share link, JSON, full + no-remap renders) plus synthetic gap states — gaps on both sides of a 2-sided part at chipH 64, gaps in both bands of a QFN-28 quad at chipH 36, an LQFP-48 quad at chipH 80, and legacy pt gaps converted on load for a catalogue part (chipH 72) and a Custom part (chipH 44) — hash identically before/after (23 hashed rows, 0 differences). A regression test ("gap scale: one canonical definition (data.js gapKFor), frozen values") pins the frozen scale values, the single-source wiring (all three files import gapKFor from data.js, none restates Math.max(68...), and the legacy pt -> mm conversion landing exactly on 20 / gapKFor(72, 2.54).

## Repository cleanup: reference/, archive/prototype/ and the early planning docs removed (2026-12-23, cleanup bundle)

- APPROVED: Mingjie asked for a cleanup plan (2026-12-23 20:17, low priority, "show me the list to remove before action"), reviewed mockups/repo-cleanup-plan.md (every one of the 72 files classified by traced references: 31 required by the live website, 14 required by the workflow, 27 candidates) and approved removing ALL candidates (20:22, "Remove all").
- REMOVED (27 files, 15,831,071 B; repo 17,294,467 B -> 1,463,396 B, 72 -> 45 files): reference/ (18 files — the original hand-made WCH charts, PNG + SVG; design source material, never loaded by the site), archive/prototype/ (3 Python files — the dead first renderer sketches, duplication-audit finding #16), and six early planning docs superseded by this file (docs/requirements.md, docs/terminology.md, docs/terminology.svg, docs/user-journey.md, docs/ideas.md, docs/architecture.md).
- README: the Docs line now lists only data-format.md and the JSON v1 schema; the folder paragraph keeps only the library/ sentence. The three root favicons stay — favicon.svg, favicon-32.png and apple-touch-icon.png are <link>ed from index.html and are not cleanup candidates.
- VERIFIED on the pruned tree: no remaining reference to any removed path outside this file's historical prose; ./scripts/check.sh and the library build both green; all library parts render byte-identical (the deletions touch no site, codec or render code).

## Root icons move into images/, touch icon renamed (2026-12-23, Mingjie's instruction)

- The three root icon files move into a new `images/` folder: `favicon.svg` -> `images/favicon.svg`, `favicon-32.png` -> `images/favicon-32.png`, `apple-touch-icon.png` -> `images/touch-icon.png` (the word "Apple" leaves the filename entirely, per Mingjie: "it might be a good idea to not use the word apple"). This supersedes the cleanup entry's note that the three stay at root — they stay in the repo, under images/.
- Every reference updated: the three <link> tags in index.html, the generated library pages' icon hrefs in scripts/build-library.mjs (`../../images/favicon.svg` on part pages, `../images/favicon.svg` on the catalogue page), and the build's dist copy list now copies the whole `images/` directory instead of three root files. Tests assert the new paths and read the favicon from its new home.
- The `rel="apple-touch-icon"` attribute value in index.html stays exactly as-is — it is iOS's defined keyword, not a filename; it is the one legitimate remaining occurrence of the word outside this history.

## Library images: Pico photo added; ESP32 photo blocked on pad offset (2026-12-23, Mingjie request)

- PICO PHOTO (Mingjie: "I notice a few pinouts do not have image, such as ESP32 and Pico, can you fix those?" — photos sourced by Muse, not supplied): "Raspberry Pi Pico top" by Phiarc, CC BY-SA 4.0, via Wikimedia Commons; the credit is recorded in the part's meta.notes (meta.source keeps the datasheet URL, meta.license stays CC0-1.0 for the pin data). The photo (7872x3720, flat top view) was perspective-corrected with a homography fitted to the board outline and verified against 28 measured pad-hole centroids, then cropped exactly to the board outline (21 x 51 mm) at 24 px/mm (504x1224 WebP, 151 KB).
- PICO ALIGNMENT: on the real board the first pad centre sits 1.35 mm from the USB end; chart row 1 anchors 34 pt (= 1.03 mm at this part's scale) from the area top. The 0.32 mm difference is absorbed by the image's Custom fit — scale 1 (the outline still fills the dimensioned area exactly) with ptY +10.7, the existing Custom/Move-Y mechanism; no pin data touched. Playwright-verified on the real page: all 40 leader endpoints land within 0.12 mm of the measured pad centres (the residual is the source photo's lens distortion).
- ESP32 PHOTO NOT SHIPPED (a measured blocker, not a licensing one): a freely-licensed photo exists — "ESP32 Espressif ESP-WROOM-32 Shielded" by Ubahnverleih, CC0, Wikimedia Commons — and it flattens cleanly (homography on the module outline; shield text reads correctly, antenna at top; all 14 + 14 edge pads and 10 bottom pads located). But the module's first side pad sits 7.28 mm from the antenna end while chart row 1 anchors 0.51 mm from the area top — a ~6.8 mm offset no image-field setting can absorb: Fit-by-outline leaves every leader ~6.8 mm (5+ pitches) short of its pad, and a Custom ptY shift of ~448 pt would push the photo past the chart's top edge. Aligning this photo needs an alignment gap before pins 1 and 38 (pin data — outside this fix's scope) or the four-side model; the flattened WebP is prepared and the part keeps its unset image until one of those lands. This supersedes the Phase 3 note "Mingjie to supply a photo" — the blocker is geometry, not the photo.
- NO OTHER CHANGE: both parts' pin data, sidePins and every other field are byte-identical; the other 17 parts and library/index.json are untouched (the index does not embed image data). Tests 97/97.

## Shared image transform: footprint photo rotated, never re-measured (2026-12-23, image-direction bundle)

- REPORT (Mingjie, live site, Arduino Uno): the Package section's dimensioned preview drew the part's photo in the wrong direction (rotated 90° from the chart), and the chart's own package/footprint preview showed no image at all. He asked Muse to decide between rotating the image and re-measuring (swapping Length/Width).
- DECISION: ROTATE THE IMAGE, NEVER RE-MEASURE. Length/Width are physical truth — the board really is 74.6 x 52.2 mm and every pin position derives from them; the photo is presentation. Swapping the numbers to make a preview fit would falsify the data every other surface trusts.
- ROOT CAUSE: the footprint frame is the chart area turned on its side — footprintBox gives an Image body as bodyL x S wide x bodyW x S tall (Length horizontal), while the chart area is bodyW wide x bodyL tall (Length along the pin rows). renderPackagePreview fed the footprint box straight into imageEl's chart-area semantics, so the height-driven area Fit fitted the photo by its native aspect into the transposed frame: the Arduino photo (530x757) rendered small, portrait and centred inside the landscape frame — 90° from the chart. The chart footer called footprintGroup alone, whose Image branch draws only the body rectangle + dimensions, hence no photo there.
- FIX (render.js, one shared transform): a new footprintPhoto(state, box, clipId) places the photo by the very same imageEl area call the chart makes, into the transposed box (bh wide x bw tall about the same centre), wrapped in a group rotated -90° about the body centre, clipped to the body rectangle. The -90° direction is the footprint's own convention: DIP notch (chart top -> footprint left) and pin-1 dot (chart top-left -> footprint bottom-left) already encode it. Fit/Stretch/Custom, offsets, flips and overlay rotation all ride inside imageEl, so chart, panel preview and chart footer can never disagree again. The panel preview and the chart footer both call footprintPhoto (clip ids pkgPrevClip / footImgClip); the footer photo is inside the showFootprint group, so it toggles with the dimensions exactly as they do.
- VERIFIED: check.sh green incl. a new regression test ("bundle: shared image transform") pinning the rotate(-90) group, the transposed-box placement numbers, the footer's second <image>, the footprint-toggle behaviour, Flip X on all three surfaces, and the no-photo/non-IMG exclusions. Byte-identity harness over all 18 library parts (renderSVG + renderPackagePreview): only parts with a photo change (Arduino Uno; Raspberry Pi Pico once its photo landed) — every other part is byte-identical. Playwright on the real page: Arduino panel preview before (portrait photo in the landscape frame) vs after (photo fills the frame, USB-B at the left = chart top, power jack at bottom-left = chart top-left); chart footer before (dimensions only) vs after (photo inside the outline, same orientation as the panel); Flip X flips all three surfaces consistently; ESP32 and Pico with a photo show the identical footprint-frame image in panel preview and chart footer.
- REBASE NOTE: main moved 444ea74 -> 7e20e7a (library-images bundle) while this bundle was in flight; the change was re-applied onto 7e20e7a's tree and the full gate re-run there. js/render.js was identical on both bases, so the renderer change applied cleanly.

## Repair: main restored after a stale-tree push resurrected the deleted files (2026-12-23, repair bundle)

- WHAT HAPPENED: the library-images bundle (7e20e7a) was pushed from a stale ~16a9e6b-era staging tree. A push replaces the whole tree, so it silently resurrected the 27 files the cleanup bundle (1c4ee1a) had removed (reference/, archive/prototype/, the six early planning docs), reverted the root-icon move (444ea74) \u2014 root favicons back, images/ gone, index.html/README/scripts/build-library.mjs/tests back to their pre-move state \u2014 and replaced this file, dropping the cleanup and icon-move entries. The shared-image-transform fix (365823c) then landed cleanly on top of the corrupted tree, changing only its own three files.
- REPAIR: main is rebuilt as exactly the 444ea74 tree (45 files: cleanup + icon move) PLUS the Pico part JSON from 7e20e7a (photo, meta credit, alignment \u2014 byte-identical) PLUS the footprintPhoto fix from 365823c: its js/render.js, its regression test merged into the 444ea74 tests (so the favicon-path tests survive alongside it), and its entry. This file again holds all four entries in chronological order: cleanup, icon move, library images, shared image transform.
- VERIFIED BEFORE PUSHING: the file list equals 444ea74's 45 exactly; the diff against 444ea74 touches only the Pico JSON, js/render.js, tests/run.mjs and this file; render.js contains footprintPhoto and the tests contain both the favicon tests and the footprintPhoto regression test; ./scripts/check.sh passes 98/98 (97 + the new test) and the library build is green on the repaired tree.
- LESSON: a whole-tree push is only as fresh as its staging tree \u2014 re-fetch main and rebuild the staging tree immediately before pushing, every time. Work staged meanwhile on the corrupted tree (the ESP32 image change) must re-base onto this repaired main, not push over it.

## Package preview centred in its column (2026-12-23, Mingjie's screenshot)

- REPORT (Mingjie, Pico Package section): "Center preview to all the space on the left." The dimensioned preview sat off-centre in the left half of the preview-and-parameters row, with dead room around it.
- FIX (css/style.css, container layout only — no drawing math touched): the row's own rules now carry the centring instead of relying on the distant bare-#pkgPreview flex rule. `.pkgPreviewRow #pkgPreview` gains `display:flex;justify-content:center;align-items:center` (centres the preview box horizontally and vertically inside the left column), and the svg is aspect-sized — `width:auto;max-width:100%;margin:0 auto` replacing the forced `width:100%` — so when the 260px height cap binds, the box hugs the drawing and centres, rather than staying column-wide with the drawing letterboxed inside it.
- VERIFIED: Playwright on the real page (base a2e0ccb vs fixed tree) — svg and drawing centre offsets ≤ ~2px for LM358 (DIP), Pico (Image) and CH592F (QFN) on desktop, and for LM358 + Pico at 390px phone width with no horizontal scroll (scrollWidth == innerWidth); zero page errors. The two pinned CSS assertions in the 50/50 preview test updated to the new rule strings.

## Package preview readout renamed: "Image area" → "Dimensions" (2026-12-23, Mingjie's word)

- The Package-section preview parameters for an Image part read "Image area 21 × 51 mm"; Mingjie asked for a better, shorter word, Muse offered "Photo", and he chose **"Dimensions"** — the value is a W × H pair, so the plural fits.
- CHANGE (editor chrome text only): the one readout label in js/app.js ("Image area" → "Dimensions", beside the unchanged "Pitch" row). Nothing else renamed: the Image package type, the Image section, the "Image Area"/"Overlay" section title and the image-area concept in code comments and docs/data-format.md stay as-is. Renders are byte-identical; no test asserted the old label.

## Package preview: the label column is no longer reserved (2026-12-23, Mingjie's screenshot)

- REPORT (Mingjie, on the centred Pico preview): "there is still empty space on the left of the preview in package section, maybe a hidden label holds it?" — his hypothesis was right. The preview row has no label, yet it still reserved the labelled rows' 68px label column, so the preview centred inside a narrowed cell and a blank strip sat on its left.
- ROOT CAUSE (measured, Playwright on the real page, desktop): the live reservation is `padding-left:68px` in the shared-width rule `.pkgPreviewRow{max-width:calc(var(--ctlMax) + 68px);padding-left:68px;...}` — computed padding-left on the row: 68px; the preview cell started 69px into the section while the svg already centred exactly in its cell (centre delta 0, the earlier centring bundle working as intended — inside the wrong width). The row rule's older `margin-left:68px` is dead (killed by `details.step>*:not(summary){margin:...!important}` — computed margin-left: 0px) and is removed with it so the reservation cannot resurrect. `.ctlIndent` rows keep their 68px — they carry real labels.
- FIX (css/style.css only): the preview row drops both 68px reservations; `max-width:calc(var(--ctlMax) + 68px)` stays, so the readouts' right edge stays on the shared 468px line the labelled rows end on. The grid stays 50/50; the preview now centres in the left column of the full-width row. At <=520px the media queries already zeroed both offsets, so phone geometry is unchanged.
- VERIFIED: check.sh green incl. new assertions pinning the reservation's absence (and .ctlIndent's survival). Playwright before/after, desktop: preview-cell strip 69px -> ~0 for LM358 and Pico; the drawing centre moves to the centre of the row's full-width left column; readouts' right edge still flush with the Package row's right edge (delta 0); 390px: no horizontal scroll (scrollWidth == innerWidth), strip stays ~0. Editor chrome only — chart renders byte-identical.
- REBASE NOTE: main moved fea58f9 -> 1dff549 (the "Dimensions" rename bundle) while this fix was in flight; the change was re-applied onto 1dff549's tree and the full gate re-run there before pushing.

## ESP32 photo shipped — the datasheet's first-page render (2026-12-23, Mingjie's source change)

- SOURCE (Mingjie): "Use the image in the datasheet on first page" — the ESP32-WROOM-32E/32UE datasheet (Espressif, documentation.espressif.com/esp32-wroom-32e_esp32-wroom-32ue_datasheet_en.pdf). This supersedes the staged CC0-photo change and the "ESP32 PHOTO NOT SHIPPED" note above; his message was also the plain go-ahead for the held run. The held staging was re-based onto the repaired main and its gap fix kept; only the image source changed.
- IMAGE: page 1 shows both variants; the one used is the ESP32-WROOM-32E render (767x1090 native, onboard PCB antenna — NOT the 32UE's U.FL-connector render). Extracted at native resolution and perspective-flattened on the module outline (source edges x 1.5-761.5, y 6.5-1081.5 mapped to the 18 x 25.5 mm outline) at 24 px/mm -> 432x612 WebP (22 KB), antenna at top, outline-exact Fit like the Arduino. Credit recorded in the part's meta.notes (image from the datasheet, Espressif — no free licence claimed for it; meta.license stays CC0-1.0 for the pin data, per the Pico precedent).
- MEASURED ON THE NEW IMAGE: gold-pad centroids in the flattened render — first-pad centres 7.069 mm (left) / 7.067 mm (right) from the antenna end; a least-squares fit over all 14 pads per edge at the chart's exact 1.27 mm pitch puts the stack origin at 7.113 / 7.114 mm with max residual 0.077 mm. The render is symmetric, unlike the CC0 photo (7.122 / 7.329 mm — ~0.21 mm of photographic shear), so per the brief the datasheet image's own pad positions govern: leading gaps {rows: 5, mm: 0.2488} on pin 1 and {rows: 5, mm: 0.2496} on pin 38 (totals 6.599 / 6.600 mm over the 0.514 mm row-1 anchor). No pin assignment, function or side membership touched; the notes keep the pin-39 explanation and add the keep-out explanation.
- VERIFIED: check.sh 98/98 and the library build green on the pushed tree; the regenerated library/index.json is byte-identical (it embeds no image data). Playwright on the real page: leader-endpoint vs pad-centre error over all 28 long-edge pins — max 0.078 mm, mean 0.037 mm (bar 0.25 mm); the editor share link (14,380 chars) loads in a fresh page with the photo rendering; zero page errors. Pins 15-24 continue below the photo in the left band, the part's pre-existing schematic wrap (unchanged). All other 17 library parts byte-identical.

## Four-side rollout: side selection, real 0°, degree list, marking, one-sided packing (2026-12-23, Mingjie approval of prototype v3 + six amendments)

- WHAT SHIPPED: the approved four-side design (DESIGN.md §§1–15 in the research mockups) is now the real implementation: `state.sides` (codec slot 24, bitmask), `pkgCustom.sidePins4` (physical perimeter assignment), `state.sideOrder4` (codec slot 23), rotated Top/Bottom bands drawn in the L/R band frame, fanout walk Left → Bottom → Right → Top into the next selected band, the Pins editor's four band groups, and the one-sided collapse. The ESP32-WROOM-32 library part is migrated to the model (sidePins4 {left 1–14, right 38–25, bottom 15–24}, pin 39 added as Pin 0, sides [left, right, bottom]). REBASE NOTE: while this rollout was in flight, main shipped the ESP32 photo on the pre-rollout model (datasheet render + leading gaps on pins 1/38, entry above); the merged part carries BOTH — the migration and the photo with its gaps — and the photo entry's "pin 39 not charted" note is superseded by the migration (pin 39 is now Pin 0). The side-stack gap alignment was re-verified against the migrated model before this push (see the verification line at the end of this entry).
- AMENDMENT 1 — EP PLACEMENT: the EP / Pin 0 never sits mixed among a side's pins. If the side it hangs from carries pins, it goes at the END of that side's row (the band-order end — for the bottom band, its right end; ESP32's EP is the proof: a vertical strip under the bottom band's end). If the side carries NO pins, it sits CENTRED on that side (CH592F at the default: effective sides {L,R}, so its pin-0 band stays centred — the same rule the classic 2-side EP row already followed).
- AMENDMENT 2 — REAL 0°: the orientation zero point is redefined. A four-side package's default pose is the SQUARE with pin 1 on the BOTTOM edge (marking upright), labelled 0°; a 2-side IC's unchanged classic pose is labelled 90°. Stored steps were renumbered accordingly (quad step s → quarter turns k: square k = (s/2 + 3) mod 4, diamond k = ((s − 3) mod 8)/2; non-quad k = (s + 3) mod 4); absence = quad step 0 / non-quad step 1. Verified: the three quad library parts (CH591F, CH592F, STM32F103C8T6) render at the new default in the square pose, and at step 3 (135°, the classic diamond) they are BYTE-IDENTICAL to their pre-rollout default renders; every non-quad part is byte-identical at defaults in SVG, share link and JSON (14/18 parts fully identical; the quads' links/JSON also identical — only the default pose changed; ESP32 differs by its migration).
- AMENDMENT 3 — DEGREE CONTROL: the Rotate button and the family toggle are gone. The Package section carries ONE degree list — the site's native select species (`orientSel`): 0/45/…/315 for four-side packages (even steps square + live side selection, odd steps diamond + sides forced {L,R}), 0/90/180/270 for everything else. The LRTB selector stays tied to it (multi-select for four-side-capable parts, single-choice for 1-row headers, hidden for plain 2-side ICs, whose row is labelled Orientation).
- AMENDMENT 4 — MARKING, NOT SILKSCREEN: every UI string, help text, aria-label, tooltip and doc now says "marking" (the Fonts row label included). The format identifiers keep their frozen names — `silkRot`, `silkFs`, `fonts.silk`, the `silkRotate` element id are JSON v1 keys / codec slots documented in data-format.md and the schema; renaming them would break the frozen formats. Past entries in this file are history and keep the old word.
- AMENDMENT 5 — ONE-SIDED PACKING: a selection that leaves sides empty keeps NO space for them, and the body packs against the populated side: {Right} only → body flush left (its edge exactly one side margin inside the crop), {Left} only → flush right; symmetric selections stay centred. Proven on an Image/Custom USB fixture (amendment 6) and a 1-row header fixture, both pinned in tests.
- AMENDMENT 6 — USB IS AN IMAGE PACKAGE: USB connectors are modelled as Image/Custom parts (photo + sidePins4), not as an IC package type. No USB library part was added and no USB package geometry invented; the proof is a labelled test fixture (16P map, sides {Right}, body left-aligned).
- FANOUT DESIGN NOTE (flagged for Mingjie, not silently fixed): the square family's fanned leaders (pins whose pads sit on a deselected perpendicular edge) use the prototype's bend construction, verified BYTE-EQUAL to the approved v3 prototype at the pose-equivalent step. Measured on the shipped code: with all four sides selected the leaders are perfect (0 crossings, 0 go-backs, 0 bends outside the crop), and the diamond family is likewise clean (pinned by the fanout test). Under deselection the fanned diagonals form a harness pattern that crosses itself: STM32 default {L,R} 240 crossings / 32 go-back bends / 4 bends outside the crop; CH591F/CH592F defaults 75 / 18 / 0; synthetic QFN-48 240 / 32 / 24; synthetic LQFP-64 428 / 43 / 34. The rollout ships the approved construction unchanged; a square-fanout leader redesign (channel routing for perpendicular pads) is a separate prototyped bundle if Mingjie wants one. The square stub width likewise keeps the historic cap (prototype scope, DESIGN §15.6).
- DOCS: docs/data-format.md documents `sides`, `orient`, `sideOrder4` and `pkgCustom.sidePins4` with codec slots 23/24/25 (incl. the slot-24 mask-6 padding rule when slot 25 rides alone); docs/pinout-atlas-v1.schema.json gains `orient`, `sides`, `sideOrder4`, `pkgCustom.sidePins` and `pkgCustom.sidePins4`. Tests 104/104 (98 + 6 rollout tests pinning the zero point + round-trips, the quad default pose, both EP branches, one-sided packing, square gaps and the all-4 crossing-free case).
- REBASE VERIFICATION (against main 3171799, the ESP32-photo + preview-centring + Dimensions tree): three-way merges clean except this file (resolved by hand, entries kept in chronological order); gate 104/104 on the merged tree. ESP32 photo alignment: all 28 side-stack leader landings are byte-identical (0.00 pt delta) between the shipped photo model and the migrated model — the pins 1/38 gaps transplant exactly. The bottom band's 10 leaders land on the photo's bottom edge at the model's spacing (84 pt = 1.27 mm at this part's scale); their coincidence with the photo's bottom-pad centroids has NOT been measured yet — that is the same pad-centroid measurement the photo bundle did for the side stacks, and it is the one verification still owed on this part.

## Package preview block compacted: cap 150, tightened readouts, 60/40 split (2026-12-23, Mingjie)

- ASK (Mingjie, on the Pico Package section): "Can parameters section take less space?" — then, on the prototype: "The cap looks good, what if the readout section takes less percentage of the horizontal space? 2/5 or less?" He tapped the ship option for **60/40 with cap 150**.
- PROTOTYPE FIRST (mockups/pkg-params-compact, real page, nothing shipped): at the default panel width both previews are width-bound, so the old 260px cap never bit; the stacked-readouts variant made the block taller; the winning recipe is a cap low enough to bind (150px) + the readout tightening + the margin trim, with the split varied on top. 65/35 clips the ESP32's "18 × 25.5 mm" and 70/30 clips three of four parts checked — 60/40 is the narrowest split healthy across the whole library (worst slack +17.7px, ESP32), and the shared right edge is undisturbed at every ratio.
- CHANGE (css/style.css only, editor chrome): `.pkgPreviewRow` grid `1fr 1fr` -> `3fr 2fr` (preview 60% / readouts 40%); preview svg `max-height:260px` -> `150px`; `details.step>.pkgPreviewRow{margin-bottom:2px!important}` trims the block's bottom margin 10px -> 2px (the specificity is needed to beat the step's `margin ... !important` rule); `#pkgSizes` tightens to `line-height:1.25` with row padding 2.5px -> 1px. The <=520px media query deliberately keeps the phone split at 50/50 so narrow screens keep readout room.
- VERIFIED: check.sh green with updated + new assertions pinning the split, the cap, the margin trim and the readout tightening. Playwright on the real page (panel at default width): LM358 block 152px, drawing 179.8x150.6, readout list 89px; Pico block 152px, drawing 233.2x115.9, list 35px; ESP32 block 152px — all matching the prototype's 60/40 numbers; a sweep of all 18 library parts shows no clipped readout value; 390px: no horizontal scroll (scrollWidth == innerWidth), no truncation, zero page errors. Chart renders byte-identical (no render/codec/data file touched).

## ESP32 bottom band aligned to the photo's pads: leading gap on pin 15 (2026-12-23, rollout follow-up)

- THE OWED MEASUREMENT (the one verification the four-side rollout entry left open): the bottom band's 10 leader landings were compared with the photo's bottom-pad centroids, measured on the flattened datasheet render the same way as the side stacks (gold-mask windowed centroids; the detector reproduces the side stacks' known first-pad centre within 0.04 mm). The physical bottom pads are CENTRED on the module — centroids span 3.218–14.732 mm from the left edge, centre 8.975 ≈ the 9.0 mm body centre (independent re-measurement for this fix: 3.230–14.728 mm, centre 8.979) — while the model anchored the bottom band at the area's left edge with no leading offset, so every leader missed its pad by a near-constant −2.622 mm (spread ±0.044 mm).
- FIX (library part data only): pin 15 gains a leading gap {rows: 2, mm: 0.08} = 2.62 mm — the same side-stack mechanism as the pins 1/38 keep-out gaps. Nothing else in the part changes: no pin assignment, function, side membership, the photo, or the pins 1/38 gaps.
- VERIFIED: check.sh 104/104 and the library build green on the pushed tree; the regenerated library/index.json is byte-identical (it embeds no pin data). Playwright on the real page (share link with the photo riding in it, zero page errors): all 10 bottom landings re-measured against the pad centroids — deltas for pins 15–24: +0.025 / −0.001 / +0.027 / +0.001 / −0.022 / +0.004 / −0.020 / −0.046 / −0.019 / −0.043 mm (max 0.046 mm against the 0.25 mm bar); the 28 side-stack endpoints are identical to the shipped model (0 svg-unit delta), and the bottom band's order and straightness are unchanged (endpoints on the bottom edge line, x strictly increasing). All other 17 library parts byte-identical.

## Footprint dimensions: text clearance 36 + header extension lines unified (2026-12-23, Mingjie's header screenshot)

- REPORT (Mingjie, on a 2×8 header footprint): "Make the text a bit further from the arrows on all measure, also why the lines near the arrows are missing for header? Different code? Unify the behavior."
- TEXT CLEARANCE: every dimension label's centre sits one constant, DIM_TEXT, from its dimension line (hDim and vDim both use it, horizontal and vertical alike). It was 27 — with dominant-baseline central and a 60.75 font the visible gap between line and glyphs was only ~5 units, so the text crowded the arrowheads. DIM_TEXT is now 36 (visible gap ~14). Because footprintBox's reserves are computed from the same constant (sideNeed = DIM_ARROW + DIM_TEXT + DIM_FS/2), every footprint box grew to fit — no label escapes its box. All 18 library parts' footprints/charts change by exactly this: label positions +9 from their lines, box reserves +9 on the sides the clearance binds. Pinout bands and bodies are untouched. One pinned snapshot moved with the geometry: the Pin 0 squeeze test's total chart height 894 -> 893 (the squeeze relationships themselves are unchanged; the SOP-8 footprint's aspect shifted by the reserve growth).
- HEADER LINES — THE ANSWER TO "DIFFERENT CODE?": partly. The dimension lines, arrowheads and text were NEVER separate code — every package branch (IC, image, header) draws them through the same hDim/vDim helpers. What differed was the EXTENSION lines (the thin lines that run from the measured feature to each arrowhead): the IC branch drew them as a group after the body, the image branch drew its own small duplicate set (extL), and the header branch returned early and drew NONE — so its pitch and head/width arrowheads floated with nothing meeting them, which is what reads as "lines missing near the arrows" at small sizes.
- UNIFICATION (js/render.js, footprintGroup): one shared ext() helper + extGroup() now sits beside hDim/vDim and serves all three branches. The IC branch dropped its local copy and the image branch its extL — both produce byte-identical output to before (verified: ext geometry relative to the body is unchanged for LM358 and CH592F, and ext line counts are unchanged for all 17 non-header library parts). The header branch now draws the same construction: length and width lines from the body corners, pitch lines from the first two post centres' body-edge points, head/slot lines from the last post's edges — each running from the feature to 5 units past its dimension line, exactly the IC pattern. Header ext lines: 0 -> 8 (the Pi GPIO part is the library's header proof).
- VERIFIED: check.sh green on the pushed tree (105 tests), incl. a new test pinning the 36 clearance on horizontal, vertical and header-pitch measures, the header's 8 extension lines incl. the exact first-post pitch line, and the DIP ext count at 10. Playwright on the real page (local server): LM358 (default load), Raspberry Pi GPIO and CH592F loaded through the Library UI, Package previews screenshotted — zero page errors; the only failed resource is the pre-existing /catalogue.json 404, reproduced identically on the unmodified base tree (the optional generated catalogue, unrelated).
- REBASE NOTE: main moved twice while this fix was in flight — afb7409 -> 682bbf1 (the Package preview 60/40 bundle) and then again for the ESP32 bottom-band entry above (a first push attempt was rejected as non-fast-forward and nothing landed). The change was re-applied onto the newest tree before pushing: js/render.js carried over as-is (neither upstream bundle touched it — the diff was exactly this bundle's edits), the two test changes were merged into upstream's updated tests, and upstream's css/style.css change, the ESP32 part change and both decisions entries are preserved untouched. The full gate was re-run green on the merged tree.
## Quad default is all four sides (2026-12-23, Mingjie's ruling on the rollout screenshot)

- RULING (Mingjie, on the STM32 rollout screenshot — the square 0° pose with sides {L,R}): "First of all, it's not 4 sides... If it's 4 sides, you should not use 45 degree line, all lines should be straight." The shipped quad default presented a 2-side view in a square body, its top/bottom pins rerouted through the 45° fanout (the rollout entry's flagged harness: 240 crossings on the STM32 default).
- CHANGE: in the SQUARE family, a four-side package's DEFAULT side selection is now ALL FOUR sides (top, left, right, bottom) — the true 4-side pinout, every pin on its own edge, no fanout. The DIAMOND family is unchanged (odd steps still force { left, right } — the classic diamond is a 2-side presentation). Deselecting sides in square mode remains the user's choice, fanout included; a straight-line routing redesign for deselected quads is a separate prototype, not this bundle.
- SEMANTICS: the default is a property of the package class, stored as the field's ABSENCE as always — but the absence now decodes per class: quad + square family → all four; everything else → { left, right } (the {L,R}=absence convention for non-quads is byte-for-byte as before). `defaultSidesOf(pkg, state)` in data.js is the one resolver; canonicalizeState stores a selection only when it differs from the class default, so an explicit ["left","right"] on a square-family quad is a REAL stored selection, honoured as stored (proven: its render is byte-identical to the pre-ruling default render). Codec: slot 24 stays a bitmask, but the filler mask written when slot 25 (orient) rides without a stored selection is now the class-default mask — 15 for a square-family quad, 6 otherwise — so a rotated quad's link still decodes its sides to the absence; a real mask 6 on a square-family quad is the user's explicit { left, right }. Pre-ruling links decode to the same renders they were created with (their filler/explicit 6 reads back as a stored { left, right }); only links and files with NO selection change render — deliberately, per the ruling. docs/data-format.md and the schema document the class default.
- MEASURED (leader geometry on the pushed code, stroke-width 2.5 polylines): STM32 default — crossings 240 → 0, chart-spanning fanout diagonals (48 segments, max length 2780 pt) → none; CH591F/CH592F defaults — crossings 75 → 0, max diagonal 1592 pt → none. The only non-orthogonal segments remaining are the band construction's short pad→row jogs (≤ 87 pt on the STM32, ≤ 47 pt on the CH59x — where a leader steps from the pad's pitch to its band row's pitch), byte-identical to the approved prototype's all-4 construction: each quad's new default render equals its explicit all-4 render byte-for-byte, and all 15 non-quad library parts are byte-identical in SVG.
- RIPPLES, each pinned by an updated test with its reason recorded: CH592F's Pin 0 moves to amendment 1's pinned-side branch at the default (its bottom band now carries pins 1–7, so the EP is the vertical strip at the band's end; the centred branch is now pinned via an explicit {L,R} selection); the square-gap invariant is stated relative to the re-centred vertical stack (the all-4 view centres the stack, so an added pitch re-centres every band by half a pitch — the gap still shifts exactly its own side's pins by +84 relative to the rest); the fanout test's square extractor (circle+text leaders) now sees a 28-pin quad's 14 vertical-band leaders, its horizontal-band leaders being pinned by this entry's geometry test instead. The editor shows all four sides at first load of a quad (readout "Top + Left + Right + Bottom", all four toggles on; deselecting stores the remainder, and toggling down to { left, right } stores it explicitly — the readout stays "Left + Right" with live toggles, distinct from the diamond's forced state).
- VERIFIED: check.sh 106/106 on the pushed tree (the new ruling test; the round-trip test gains the explicit-{L,R}, rotated-default and rotated-explicit cases). Playwright on the real page: STM32 + CH592F first load show all four sides selected with the four-band chart and four editor groups; the 135° diamond step still forces {L,R} and disables the toggles; zero page errors (the only 404 is the build-generated /catalogue.json, absent on a raw tree as before). REBASE NOTE: main moved 682bbf1 → ec296da while this bundle was in flight (the footprint-dimension fix and the ESP32 bottom-band alignment landed); the change was re-based onto ec296da — the eight files of this bundle re-applied over theirs, gate re-run green there — and the byte-identity claims above were re-measured against the ec296da tree (the ESP32's render on that base already carries its pin-15 gap; it is unchanged by this bundle).


## Share redesign: nav Import, 3+3 grid, submission guide link, ctlMax 448, full-res link choice (2026-12-23, Mingjie "Ship it all")

- ASK (Mingjie, on the Share section): "Change prepare library submission into a Library Submission and link it to a wiki or markdown page"; "The open json button might be another good candidate for nav bar called import"; "3 buttons on the left, copy links and library submission. 3 download buttons on the right"; "try to provide a working link with the maximum image resolution"; "The green message bar should follow the max control size"; "should we lift the max control size in all sections?" Prototype first (mockups/share-section), then his tap: "Ship it all — redesign, cap lift, full-res choice".
- LAYOUT: the grid's seven buttons map exactly, nothing invented — left column **Copy Editor Link · Copy Read-Only Link · Library Submission**, right column **Download SVG · Download PNG · Download JSON** (DOM order fills the 2-col grid row-wise). **Open JSON…** left the grid and joined the nav as **Import** — same button id (`openJson`), same hidden file input, now a direct `.navRight` child between + New and Library, so it rides the narrow ☰ menu and read-only hiding like + New; drag-and-drop import is unchanged. The nav button count on the one `.btn` base goes 9 → 10 (test pin updated).
- LIBRARY SUBMISSION IS A LINK: the button became an anchor styled as the grid's buttons (`.shareGrid a`), opening the guide in a new tab. The old Prepare behaviour (CC0-stamped download + GitHub new-file tab) and its JS handler are gone. The guide ships in-repo as **docs/library-submission.md** (the prototype's draft, checked against library/README.md, CONTRIBUTING.md and the PR template — categories, vendor-as-field, gen-library-index, schema path and the checklist all agree), linked at `github.com/limingjie/Pinout-Atlas/blob/main/docs/library-submission.md` — in-repo over the wiki: versioned and PR-reviewed, no second system. CONTRIBUTING.md's first line now points at the guide.
- GREEN BAR: `#shareImgMsg{max-width:calc(var(--ctlMax) + 68px)}` — the prototype measured the green box at 700px on a 720px panel against the 468px cap everything else in the section obeys. The `#status` line is capped by the same rule (the prototype's flagged consistency choice).
- CAP LIFT: `--ctlMax` **400 → 448** globally. Prototype-verified: at the default 460px panel nothing changes (the available row is below both caps); on wide panels the Share grid and Package fields widen 468 → 516 with no overflow; the Pins editor never consumes the cap; the 60/40 preview drawing is height-bound at its 150px cap and is unaffected.
- FULL-RES LINK CHOICE: the select's "Original image" is now **"Original — full resolution"** with real semantics. It is offered (enabled) exactly when the original fits the format's own 60,000-char `image.link` cap — encodeState is the ground truth (its length is computed via the existing fragLen probe; Infinity = over cap). Chosen, it bypasses the 16,000 budget **for that copy only** and the readout + green box show the true total (ESP32: 31,706 chars, verified loading in a fresh page with the full-res photo). Auto and every other choice are untouched. When the original is over the cap (Arduino 92,663 chars → ≈94,600-char link; Pico 201,723 → ≈205,400), the option is disabled ("too large for a link") and the readout states the reason with the numbers (original size, the 60,000 cap, the ≈ would-be link length at the measured ×1.014 deflate factor); a persisted "orig" choice on such a part gets the same explanation as a warning box. The format cap is NOT raised — six-figure URLs are a separate data-format decision, recommended against in the prototype. One more no-offer case found in validation: an original that is an SVG (the LM358 landing part's 741-char diagram) can never ride as image.link (PNG/JPEG/WebP only) — the option is disabled with the true reason ("SVG — can't ride in a link") and a matching readout note, while Auto's raster copies carry on as before.
- RACE FOUND + FIXED (validation): refreshLinkImage had no re-entrancy guard (updateShareLink's linkSeq did not cover its DOM writes), so interleaved refreshes could let the previous part's run write its readout/message/option state last — switching from the LM358 (741-char image) to a photo part briefly left the LM358's numbers and a bogus "not offered" note on the new part. The refresh is now sequenced with the same token pattern (linkImgSeq; only the newest run writes, guard placed before every DOM/state write incl. the option state).
- REBASE NOTE: main moved three times while this bundle was in flight — 682bbf1 -> c702433 (ESP32 pin-15 gap) -> ec296da (footprint dimensions) -> 78cfb08 (quad default all-4). Merged three-way each time (app.js/tests clean, this file's appends ordered by landing); the full gate + Playwright suite were re-run on the final merged tree before pushing.
- VERIFIED: check.sh green on the merged tree (107/107 at push: 104 base + footprint + quad tests + the bundle test pinning the nav position, grid order, anchor + guide, CONTRIBUTING repoint, bar cap, 448, and the full-res branches behaviourally at the format layer: ESP32's real 29,779-char original encodes and round-trips, the cap boundary is exactly 60,000, the Arduino's 92,663-char original is rejected). Playwright on the real page + live checks in the shipping report. Editor/nav chrome + one docs page only — chart renders byte-identical.


## Header preview readout: "□" shape symbol removed (2026-12-23, Mingjie)

- ASK (Mingjie, on the header Package preview): "What's the square after head?" — on learning it was the square-post shape symbol: "Remove it."
- CHANGE (js/app.js, one line): the header parameter readout beside the package preview read "Head □" / "Slot □" (one shared ternary, socket vs header kind). The glyph is gone from both branches — it was the identical construction, and leaving it on Slot alone would keep the same unexplained symbol in the same list position. The rows now read "Head — 0.64 mm" / "Slot — …" exactly like Body / Pitch / Strip / Post, which carry no symbol. Value, layout and everything else unchanged; chart renders byte-identical (editor readout text only).

## Gap control: combined cluster, steppers on the unit, label in the number column (2026-12-23, Mingjie's Design 2 ruling)

- RULING (Mingjie, on the gap-UI prototype's Design 2): "I like this one, with small changes. 1. Like in other controls, the +/- should lay on top of unit, here rows and mm. 2. Move the label Gap to the pin number column. ship it." Design 1 (in-column chips) is NOT part of this bundle.
- COMBINED CLUSTER: the prototype's one combined `.segCtl` cluster [rows | + | mm] ships as designed — a single `buildGapFields` builder constructs it once and all three gap-editing sites (block popup Gap row, Pins-list gap rows, trailing-gap card) share it, so the sites cannot drift. Clamps, step sizes, the half-pitch warning and commit behaviour are untouched; this bundle changes geometry and label placement only.
- STEPPERS ON THE UNIT: the prototype docked the +/- steppers LEFT of the unit cell (its deviation, taken because "rows" did not fit the stock 22px unit cell). Rejected per the ruling: the cluster's controls are the STANDARD numCtl construction (`bindNumField` with a unit, exactly like the Block Dimension control) — steppers overlay the unit cell on hover/focus. The unit cell is sized to fit the word instead: 34px inside `.gapSeg` only (`.gapSeg .numCtl .unit`/`.arrows` both 34px, so the arrows cover the unit exactly). No docked-left arrangement anywhere; every other control keeps its 22px unit.
- LABEL IN THE NUMBER COLUMN: in the Pins list's gap rows and the trailing-gap card, the "Gap" label now sits in a `.gapNumCol` cell that mirrors the pin-number pill's box exactly (43px wide incl. its right divider — measured identical x and width to `.pinNum` at desktop widths), so the combined control starts where the function blocks start and the gap rows align with the pin rows' column grid (measured: control left edge == `.pinRows` left edge). The block popup's gap row keeps the popup's internal label-then-cluster structure — the popup has no pin-number column; the same combined cluster serves it there.
- CARD HEIGHTS: list/trailing clusters are 28px tall (the pin-row height); the popup keeps the standard 32px segCtl height. The old loose-field gap CSS (`.gapCard input`, `.gapCard button`, `.popGapRow input`) is deleted with the loose fields it styled.
- VERIFIED: check.sh 108/108 on the pushed tree, incl. a new test pinning the cluster construction (parts = [label, segment]; steppers-on-unit CSS; the 43px number column; the builder still defined once and called at all three sites). Playwright on the real page (ESP32 with its real pin-1/pin-38 gaps, LM358 trailing gap, 390px phone): label column x/width == pin-number column x/width (1006/43px at a 460px panel); the gap rows ctl's arrows rect == its unit rect (1141.91/34px) and the Block Dimension ctl's likewise (1211/22px) — same overlay construction, wider unit; popup cluster 32px with the same overlay. Editing end-to-end unchanged: stepper + (5→6 rows), mm edit, half-pitch warning at mm=2, duplicate → 2 cards, remove duplicate, rows 0 + mm 0 removes the gap, popup commit lands a gap on the next pin, trailing gap created via Shift+Enter, edited and removed. Zero page errors; phone shows no horizontal scroll. Editor chrome only — js/render.js, codec.js, data.js and format.js are untouched, so chart renders are byte-identical.
- REBASE NOTE: main moved twice while this bundle was in flight — ec296da -> 2ce6cc9 (the quad all-4 default and the Share redesign) -> d36e992 (the header readout glyph removal). The changed code files merged three-way cleanly both times; the full gate (108/108) and the Playwright suite were re-run green on the merged tree before pushing.

## Pins-editor text centring: controlled line-height inside the chips (2026-12-23, Mingjie)

- ROOT CAUSE (measured in Mingjie's own macOS Chrome after the 369d4c8 box fix shipped): the chip BOXES are centred there too (all within ~0.3px; every row an even 30px at his panel width) — what sat wrong was the TEXT inside the boxes: glyphs rode ~0.5-1.0px HIGH (pin-number digits ≈ -0.5px, badge letters ≈ -0.7px, function-block text ≈ -0.7px, comment-chip text ≈ -0.6px, the gap row's "Gap" label ≈ -0.6px; the gap number fields measured centred and are untouched). With line-height:normal, ink placement derives from the platform font's natural line box and baseline metrics: macOS system fonts park the ink high, while the headless fonts park the same constructions LOW (screenshot ink centroids: block text +0.70px, gap label +0.72px) — no box change could ever fix both sides of that.
- FIX (css/style.css only, one appended block): a controlled line-height on exactly the measured text carriers, so each label's line box is a known quantity that the chips' existing flex centring centres — `#pinBuilder .chipLabel{line-height:1}` (function blocks, badge circles incl. the dashed slot, comment chips; the .pinSideHdr construction), `#pinBuilder .gapCard .gapLbl{line-height:1}`, and `#pinBuilder .pinNumInput{line-height:20px}` (the input's content height). No box, row-height or gap geometry changes; chart renders byte-identical (editor chrome only). The block popup's gap row (.popGapRow .gapLbl) carries the same label class on a different surface and was not part of the measurement; deliberately left untouched.
- VERIFIED: check.sh green incl. a new test pinning the three rules and the gap fields' untouched state. Playwright on the real page (headless Chromium, ESP32 part; method: element screenshots at deviceScaleFactor 3, ink = pixels differing from the element's dominant colour in the central strip, ink centre = distance-weighted row centroid vs the box centre): function-block text +0.70 -> -0.30 mean (per-glyph -0.17..-0.43, was +0.57..+0.83), gap label +0.72 -> -0.27, comment text within ±0.4 per glyph (residual scatter is each glyph's own ink shape), badge letters and pill digits unchanged in headless (their residuals there are likewise per-glyph scatter, ±0.35; the label line boxes centre exactly — chipLabel centre deviation 0.00px before and after). Box centres vs row centres identical before/after at the measured panel width (blocks -3.00, badges -1.00, gap label -0.50 — the standing top-anchor construction), and row heights unchanged. Final confirmation is Mingjie's own browser: the macOS side of this root cause can only be measured there.

## Repair: gap-control bundle restored after a raced push (2026-12-23)

- WHAT HAPPENED: the text-centring bundle (entry below) was staged on d36e992; in the seconds between its final freshness check and its whole-tree push, the gap-control bundle landed as 2fa60f6, so the centring push (83d8168, parented on 2fa60f6) carried the older tree and silently reverted the gap bundle's four files (css/style.css, js/app.js, tests/run.mjs, docs/decisions.md) — the same stale-tree failure mode as the 7e20e7a incident, this time by seconds rather than by a stale staging.
- REPAIR: this commit's tree is exactly 2fa60f6's tree plus the text-centring bundle's three changes re-merged (its css block appended to the gap bundle's stylesheet, its test added to the gap bundle's suite, its decisions entry below). Verified before pushing: file list identical to 2fa60f6's (46 files); the diff against 2fa60f6 touches only css/style.css, tests/run.mjs and this file; check.sh green on the merged tree (109/109). The Pins-editor ink measurements were re-run on the merged tree: every element matches the centring bundle's numbers, and for the gap label — now centred inside the gap bundle's new .gapNumCol cell — the ink-extent centre (-0.16px) and the label line-box centre are exactly as before; only its distance-weighted ink centroid moved (+0.77 vs -0.27), an anti-aliasing phase effect of the label's new subpixel position in the cell, not a placement change.


## PinBuilder top padding removed (again) + first-row ear flip restored (2026-12-23, Mingjie)

- ASK (Mingjie, verbatim): "#pinBuilder has a padding 7 on top, so first row might look like centered, others not. The 7 should be removed."
- FOUND — WHICH BUNDLE REINTRODUCED IT: the rule `#pinBuilder{padding-top:7px}` was back at css/style.css line ~700 wearing its pre-369d4c8 comment ("room for badge ears on the first pin row"). Commit archaeology (style.css checked at every commit): absent at 369d4c8, which removed it; present again from **682bbf1** (Package preview block: cap 150 / 60-40) onward. That bundle was staged on a pre-369d4c8 stylesheet and its whole-tree push resurrected the rule. The same push reverted the REST of 369d4c8's style.css construction — `.fnRow`/`.funcWrap` back to `align-items:flex-start` (top-anchor), `.pinNum`'s `justify-content:center` dropped, the centred `.pinGrip` flex box back to the padded top-anchored grip, and `.pinCard:last-child`'s `padding-bottom:4px` compensation dropped. Those sibling reversions are NOT touched by this bundle; they are flagged to Mingjie separately (the text-centring entry above already records the standing top-anchor box numbers as the current construction).
- WHY THE EAR FLIP RIDES ALONG: the padding was load-bearing without its companion rule. Badge ears reach 8px above the badge (`top:-8px`) and #pinBuilder clips its top edge (`overflow:hidden`); measured on the real page (ESP32, number sort, first row = pin 0's card), the first row's ear cleared the builder's clip edge by only 3px BECAUSE of the 7px padding — deleting the padding alone would clip 4px off the first row's ears. 369d4c8's companion rule (first-child ears flip to the badge's bottom corners) was reverted in the same 682bbf1 push, so it is restored verbatim here; the two changes are one design, not two.
- CHANGE (css/style.css only): the padding rule and its stale comment are deleted (a no-padding note stands in their place) and `#pinBuilder>.pinCard:first-child .badgeEars .blkZone{top:auto;bottom:-8px}` is restored beside the .badgeEars rules with its 369d4c8 comment. Nothing else.
- VERIFIED: check.sh 110/110 incl. a new test pinning both halves (no padding-top on #pinBuilder; the flip rule present verbatim). Playwright on the real page (ESP32, both sort modes, before -> after): builder padding-top 7px -> 0px; gap above the first child 7px -> 0; single-line rows 35px before and after, wrapped rows 61/87px unchanged, first-card centre offsets identical (grip -0.5, number column -0.5, badge -1.5, first chip -3.5 — the standing top-anchor construction, untouched by this bundle); first-row ear computed style top:-8px/auto -> top:auto/bottom:-8px, and on hover the flipped ears render fully inside the builder (nothing clipped). Chart SVG byte-identical in both modes (147,883 chars, same SHA-256 prefix before/after) — editor chrome only.

## Pins rows: vertical centring restored by construction + gap cluster content width (2026-12-23, Mingjie)

- ASK (Mingjie, with a screenshot of the Pins editor): "the func block and pin field are not vertically centered, fix it" and the Gap control "should not stretch as wide as the column, make it shorter, and add some space on left, it's too close to the vertical line." This is the fix he deferred at the PinBuilder-padding bundle ("I will start a new fix for it later").
- ROOT CAUSE (measured on the real page, ESP32-WROOM-32, getBoundingClientRect centres vs the row centre): the row's content unit is 28px tall (the fnRow minimum, set by the 28px row tools) while the number pill and function/comment chips are 22px and the badge column 26px. The standing construction top-anchors all of them — `align-items:flex-start` on `.fnRow` and `.funcWrap`, the number column stacking its pill from the top, the grip glyph on a 6px top padding — so each element sat high by half its slack: pill −3.5px, function blocks −3.5px, comment chips −3.5px, badges −1.5px, grip glyph ≈−2px (the 28px boxes — grip, number column, row tools — measured −0.5px, the bottom-border half-pixel). This is the 369d4c8 centre construction that the 682bbf1 stale-tree push reverted (see the PinBuilder-padding entry); the text-centring bundle fixed the ink inside the chips, not the boxes.
- FIX (css/style.css only): centre by construction, no per-element offsets — `.fnRow{align-items:center}`, `.funcWrap{align-items:center}` (chips centre line by line; on a wrapped pin the second line's chips centre against the 28px row tools in that line, verified cy-identical), `.pinNum{justify-content:center}` (the column's only child is the pill), and `.pinGrip` becomes a centred flex item (`display:flex;align-items:center`, top padding removed; horizontal padding unchanged so the grip column's geometry is identical). The unify-move comment block in style.css now records the centring construction. The 163c2cf line-height rules and the no-padding #pinBuilder state are untouched.
- GAP CLUSTER: in gap cards only, `.gapSeg` no longer flex-stretches: `flex:0 1 auto` with fixed content columns `minmax(0,76px) 22px minmax(0,100px)` (rows = 2 digits max, mm = signed 2-decimal, each half carrying its 34px unit cell) and `margin-left:70px`, so the cluster starts exactly where the pin rows' function blocks start (divider + 1px rows inset + 65px badge column + 4px row gap, measured: cluster left == first function block left on ESP32). The duplicate/remove tools stay at the row's right edge. The other two buildGapFields sites (block popup, trailing-gap popup row) keep the base stretching `.gapSeg` — the card-scoped rule does not reach them.
- VERIFIED: check.sh 111/111 (the unify-move geometry assertion updated to pin the centring construction; a new test pins the grip rule and the card-scoped cluster rule). Playwright on the real page, before -> after (ESP32, wide panel): single-line rows (35px) — pill −3.5 -> −0.5, function −3.5 -> −0.5, comment −3.5 -> −0.5, badge −1.5 -> −0.5 (the −0.5 is the standing bottom-border half-pixel every 28px box already showed); grip glyph ≈−2 -> −1.0 (text-range rect); LM358 identical (−3.5 -> −0.5/0 on every type). Gap cluster 301px wide starting at the divider -> 200px starting 70px right of it, aligned with the function blocks; tools unmoved. Narrow panel (430px viewport, card 398px): cluster compresses to 191px via its minmax columns, ends exactly where the tools begin — no overlap, nothing outside the card. Editor chrome only — no js changes, chart renders untouched.

## Pin Numbers segmented control: variant class restores its four columns (2026-12-23, Mingjie)

- ASK (Mingjie, with a screenshot of the Display section): the "Pin Numbers" control (Circled | None | Dots | Plain) "is never working" — only Circled is visible and clickable.
- ROOT CAUSE (verified in the tree): #pinNumsSeg was the one button .segCtl with no variant class and no columns rule anywhere, so the base .segCtl grid (display:grid, no grid-template-columns) stacked its four buttons in a single column inside the 32px-high overflow:hidden box — None/Dots/Plain were clipped below the visible area. The JS and renderer were always wired: app.js toggles .on and sets state.pinNums from data-pin-nums, and the codec slot + renderSVG styles round-trip (already pinned by the pinNums round-trip tests). Only the CSS columns rule was missing.
- FIX (the variant-class pattern, beside .pkgSeg/.colorsSeg/.customSeg): index.html — #pinNumsSeg gains the pinNumsSeg variant class; css/style.css — `.pinNumsSeg{grid-template-columns:repeat(4,1fr)}` on the line after the other seg variants. No JS changes, no per-button patches.
- VERIFIED: check.sh 112/112 (a new source-guard test pins the variant class, the four data-pin-nums buttons and the columns rule). Playwright on the real page (staging base 1551c30): four buttons in one row, 92px each (computed columns 4 × 92.5px), no label clipping; narrow viewports 1000 and 760 — one row, 112px each, no clipping. LM358 (DIP-8): None and Dots change the render (Dots: 8 pad dots, one per pin); Plain renders identically to Circled — by design on lead packages (render.js: the number sits ON the lead, so Circled and Plain are the same there); .on follows every click and re-clicking Circled restores the baseline render byte-identically. CH592F (QFN-28, the circle+leader case): all four styles pairwise distinct; Circled draws 29 r=24 number circles (28 pins + Pin 0), the other styles none; Dots draws 30 r=7 pad dots. Persistence: after clicking Plain the URL carries the #p3. link and a reload restores Plain (.on + identical render). No page errors.

## Pins Number mode: drag grips hidden, not greyed (2026-12-23, Mingjie)

- ASK (Mingjie): in 123 (Number) mode he cannot drag — by design (a sort is not a sequence, so the grips render inert there). His ruling: "Hide the drag and drop handle in 123 mode then."
- FIX: one mode class, one rule — `buildPins` toggles `pinsNumber` on `#pinBuilder` from `pinSortSorted()`, and `#pinBuilder.pinsNumber .pinGrip{display:none}` hides every grip in that mode (pin rows, gap rows, the trailing gap, Pin 0). No per-card conditionals; grip arming and geometry in L/R mode untouched. Drag behaviour unchanged — the grips were already inert in Number mode; this is visibility only. The whole list is in one mode at a time, so every row loses the grip column together and the number columns stay aligned.
- VERIFIED: check.sh 111/111 (two new source-guard assertions pin the class toggle and the CSS rule). Playwright on the real page (ESP32-WROOM-32: 42 cards incl. 3 gap cards and Pin 0): L/R — all grips visible, number-column spread 0px; 123 — every grip computed `display:none`, number columns still aligned (spread 0px, one x); live header toggle L/R -> 123 -> L/R -> 123 flips correctly both ways with no reload, no page errors.

## Rotation complete fix — Prototype A + A2 shipped (2026-12-23, Mingjie approved 23:27)

- ASK: ship the rotation complete fix prototyped in `mockups/rotation-fix/` (Prototype A as updated by A2): corrected CW degrees, one two-band construction, pads on band lead axes, diamond body from true L×W corners, footprint transposition, A2's one margin rule, the L=W direction rule, upright pin numbers, unified opposite band extents. NOT included: Prototype B, the deselected-side fanout (unchanged), the DIP top/bottom number construction (a separate bundle).
- D1 — ONE CW ANCHOR: the diamond family's k was anchored two steps off the square family's (the classic pose sat at 135° for one family and 45° for the other). `orientOf` now maps diamond step s to k = (s−1)/2, so pin 1 on the bottom = 0° is the single anchor for both families and the classic diamond pose is step 1 = 45°. Stored step numbers do not change; only their meaning is corrected (a link saved at the old "135°" now renders the 225° pose — accepted, pre-publish).
- D2 — ONE TWO-BAND CONSTRUCTION: `twoBandSides` builds left = rev(Q.top) ++ Q.left and right = Q.right ++ rev(Q.bottom) for every k; the old k=0 shortcut through chartSides is gone from the rotated branch (chartSides itself is untouched — the classic pose still honours sideOrder through it, and the formula reproduces the shipped classic bands exactly).
- D3 — PADS ON BAND LEAD AXES: when a quad square-step pad's physical edge is the band's own side, the pad sits on the lead axis (L/R in drawPin, T/B in drawBandTB) — every square-step leader is one straight segment (0 diagonals measured on STM32/CH592F/HC595/RECT-32 at every square step; before: 48/24/16/32 per step). Diamond steps keep the vertex rule.
- D4 — TRUE L×W DIAMOND BODY: the diamond polygon is the rotated true rectangle (corners from the body's own W and L), shared by the body shape, the image clip and the stubW clearance search; square bodies keep the exact historic points. The footprint drawing transposes at odd quarter turns (new `footTurnsOf`: square/flat family k, diamond family (k+3) mod 4; the preview and the chart footer swap together; the footer photo keeps its ORIENT.k rotation). Footprint body-ratio error 0 at every step (RECT-32 before: 0.686 at the transposed steps).
- A2 — ONE MARGIN RULE: the band-frame body is sized from the longer T/B stack (LINE_H/2 + diaGrow on all four sides — STM32 1140×1140, CH592F 666×666, HC595-on-QFN-16 420×420, RECT-32 656×656) and opposite band extents are unified to the pair max. Containment is measured against the true diamond half-height (pkgW·(W+L)/(4·max)), so a rectangular body no longer grows for a diamond that already fits (RECT-32 grow 52 → 0). Applies to the QFN-family band frame; other packages' sizing is untouched.
- CIRCLE-DISTANCE GATE (Mingjie: "keep the circle distances the same on each side, lines as short as possible"): measured from the rendered SVG, the visible leader length (body edge to circle edge, along the leader) is now ONE number per part on all four sides — STM32 202.0, CH592F/HC595/RECT-32 118.0 — equal to the minimum the shipped construction produced on any side (its axis distance, stubW − 62). Before the fix the visible paths varied by side (STM32 203.8–227.6, CH592F 118.0–131.7) because of the diagonal jogs D3 removes; the axis distance itself was already uniform.
- L=W RULE: a 4-sided part offers all 8 orientation steps only when its body is square (L == W); a rectangular body offers the 4 square steps. Migration rounds DOWN to the preceding square step, in both places a stored step is read: `canonicalizeState` (links/JSON) and the `orientOf` clamp (in-memory states), plus a live migration when a Custom body's W or L is edited onto a diamond step. The degree select is rebuilt from the step list per package class.
- UPRIGHT PIN NUMBERS: T/B band number texts (circled and plain) carry a +90° counter-rotation about their circle centre inside the −90° band group, so every pin number on the chart reads upright at every step (before: T/B numbers lay rotated 90° — 24 texts on STM32, 14 CH592F, 8 HC595, 16 RECT-32 per render).
- VERIFIED: check.sh 113/113 (fixtures that pinned the old 135° anchor moved to the corrected mapping — marking fixture, Item C quad builders, fanout builders, unify-move override fixture, rollout deepEqual — plus a new test pinning the L=W migration/clamp, footprint transposition, straight leaders and upright texts). Scripted acceptance on the final tree: pin sequences 88/88 MATCH vs an independent geometric perimeter model (chart bands + editor groups; STM32/CH592F/HC595 × 8 steps, RECT-32 × 4), inversions 0, pin-1 CW table 28/28, square-step diagonals 0, rotated number texts 0, footprint ratio error 0, bodies as above, circle gate as above. Non-quad parts byte-identical except the upright-number transforms on T/B band texts (flat parts at steps 0/180 and every quad T/B band). Quad classic pose: new step 1 renders byte-identical to the old step 3. Playwright on the real page: RECT-32 link stored at 45° lands on 0° with only [0°, 90°, 180°, 270°] offered; the square 7×7 variant at 45° offers 8 steps; live Width edit 7 → 5 migrates to 0° and shrinks the list; STM32 turns through 90°/45°; no page errors. Known miss carried over from the prototype: CH592F at 135° keeps 1 diamond leader crossing (all other diamond steps 0).

## Pin Numbers: one toggle, placement by the edge's lead (2026-12-24, Mingjie 23:37–00:09)
- ASK (three messages, then two refinements): replace the four-style Pin Numbers system (shipped the same evening in `bb75c13`) with ONE option — "We probably just need one option, show pin number somewhere" — placed as a toggle in the Layout diagram on the pinout. His model behind it: Mode 1 = number on the lead (ICs with obvious leads, the default), Mode 2 = circle + leader lines (ICs without obvious leads, connectors, images), Mode 3 = None for that same group, space reclaimed for the function blocks. The user never picks the mode: one toggle, placement automatic by package kind. Two refinements folded in mid-bundle: (1) the number CIRCLE paints ABOVE its leader line everywhere the construction is drawn — his diagnosis that the visible line-length inconsistency was a layering artefact (line over circle reads as the line extending into the circle); (2) the circle + leader sits AS CLOSE as the retired Plain mode sat — the standard 76 slot, circle centre 38 from the body edge, visible leader 14 on all four sides — replacing the circled fanout's clearance-solver slot (discs at 142 on CH592F, 226 on the STM32).
- CONTROL: the Display section's #pinNumsSeg segmented control is removed entirely. The Layout (pt) diagram's Pinout block gains a second switch, `data-show="pinNums"`, cap "Numbers" — the same button.tog construction, wiring (SHOW_TOGGLES) and sync (syncLayoutChart) as Package / Legend / Spec / Pin Bands; it mirrors to the block's LEFT edge (Bands keeps the right), cap on its outer side. Default ON.
- STATE / STORAGE: state.pinNums is now "shown" / "hidden". Migration, pinned in tests: JSON v1 display.pinNums and codec slot 21 both map circled/dots/plain → shown, none → hidden (slot indices 0/2/3 → shown, 1 → hidden, via PIN_NUMS_FROM_SLOT; new links write only index 1, omitted when shown, so default links stay byte-identical). All 18 library files re-canonicalized — the only diff is display.pinNums "circled" → "shown".
- PLACEMENT (the DIP fix): the number's construction follows the EDGE's lead, via the same branch signal drawPin already used to draw stubs vs pads (header / isQFN / Image ⇒ leadless; everything else ⇒ leaded) — no per-part list. drawBandTB previously drew circle + leader unconditionally, so a DIP/SOIC rotated onto a top/bottom band got circles; it now draws the L/R construction in the band's local frame (lead stub in the slot, 40 tall on the lead axis, number ON it in #111, counter-rotated upright), so a leaded part shows on-lead numbers in all four directions. Classification the signal produces: leaded = SOIC/SSOP/TSSOP/MSOP/VSSOP, DIP, SOT, SC-70 and the 2-sided DFN/WSON (the chart draws stub leads for them today) — 43 catalogue packages; leadless = QFN (27 catalogue quads incl. LQFP/TQFP — the STM32's LQFP-48 falls leadless by this signal, as its chart edges are fanout pads, not stubs), headers/sockets, Custom QFN/QFP, and Image parts.
- HIDDEN RECLAIM, BOTH PATHS: hidden collapses the number slot to 14 — on the L/R path via stubW for the leadless families (as before), and now on the T/B path for leaded parts via the band slot (tbStubW / tbFn0 / tbBadge0: the T/B geometry derives from the L/R source with the slot delta applied). Measured: STM32 hidden — L-band and B-band function chips exactly 62 closer to the body, canvas 3302 → 3178 wide; rotated DIP hidden — canvas height 1222 → 1098. On-lead L/R layouts are unchanged when hidden (the number lived on the lead; recorded in the 2026-12-23 entry and still true).
- LAYERING FIX (his): one shared paint-order rule — every leader line collects in leaderLines, every number circle + text in numGlyphs (drawPin header/QFN/Image branches, drawBandTB glyph groups, the Pin 0 glyph), flushed lines-then-glyphs at the end of the chart. Before, T/B leaders flushed after the band groups and painted through their circles. Verified in the emitted SVG: on every leadless part, zero leader polylines appear after the first number circle. The footprint does not use the construction (pads + dimension lines only), so it is untouched.
- 76 SLOT, VERIFIED (his "as close as the plain mode now"): the stubW clearance solver is deleted; the slot is 76 for every family when shown. Measured from the rendered SVG on STM32F103C8T6 (12/side), CH592F and RECT-32 at ALL orientation steps (diamond included): square steps — every leader's first segment exactly 38, visible leader 14 on all four sides; crossings identical to the solver geometry at every step (STM32 0, RECT-32 0, CH592F 7 segment intersections at steps 3/7 — pre-existing in the shipped construction, not introduced); no leader passes through a foreign disc anywhere (min centre-to-foreign-segment distance 60.8, CH592F diamond; ≥ 79.6 elsewhere); no disc overlaps the body (min centre-to-edge 38); circle-to-circle minimum 84 (= row pitch, 36 clear) everywhere. One behaviour the 76 slot creates: on CH592F diamond steps the tightest fanout bend sits 2 units from its disc centre (under the disc) — the layering fix is exactly what makes that read correctly, the line emerging from the disc edge. No part/step needed the solver kept: the 76 rule ships for everything, no exceptions.
- VERIFIED: check.sh 113/113 (the unified-styles test rewritten to the toggle model — storage, both migrations, DIP four-direction on-lead, T/B reclaim at exactly 62, layering order, the 38/14 slot, Pin 0, unnumbered pins; the bb75c13 source-guard replaced by the toggle guard; the .tog count goes 4 → 5; the fanout test's extractor pairs lines with circles by first point under the new paint order, and its straight-≥-radius invariant — the deleted solver's condition — is replaced by the no-go-back rule). Scripted acceptance on the final tree: leaded LM358 / SOP-8 / 74HC595 at all four steps — on-lead numbers, 0 circles, 0 leaders; header + Image parts' circle/leader geometry identical to pre-change (order only); all 11 leaded library parts byte-identical when shown; a USB-C-style HDR socket (2×12) draws 24 circles + 24 leaders. Playwright on the real page: Display section has no Pin Numbers control; the Layout Pinout block shows the Numbers switch (left) beside Bands (right), starting ON; CH592F toggles 29 circles ↔ 0 with the canvas closing up 3484×4378 → 3360×4235 and restoring exactly; a hidden state loaded from a share link renders hidden with the switch OFF; legacy slot-21 links (indices 0/1/2/3) load as shown/hidden/shown/shown; a rotated LM358 link renders 0 circles, 0 leaders, 8 on-lead numbers; the other four Layout switches flip and restore; narrow (760px) panel keeps both Pinout switches visible and clickable; no page errors.
- SUPERSEDES: the "Unified pin number option for all packages (2026-12-23)" entry's style system and the `bb75c13` segmented control; the rotation entry's circle-distance gate numbers (202/118) are superseded by the uniform visible leader of 14.

## Unified side model: one four-side assignment, decided in the editor (2026-12-24, Mingjie 00:18–00:44)
- ASK: "It should be consistent to all package, not just in meta data, user won't have a chance to directly edit the meta data. Now, how user decide which side should have pins?" — a part's behaviour was decided by which metadata its library entry happened to carry (sidePins4 parts got the Sides controls and the four-band editor; sidePins parts got neither; the Sides row was hidden outright for image parts without sidePins4). One model for every package, decided by the user in the editor, never by metadata the user cannot see or edit.
- MODEL: `physicalBands` is total — every package (catalogue ICs, headers, Custom, Image) resolves to ONE four-side assignment; two-side data (sidePins lists, header columns, the default split) is that assignment with top/bottom empty, not a different model. `pkgCustom.sidePins` canonicalizes to `sidePins4` (the identical assignment); the codec reads the legacy slot the same way; library files migrated (Arduino Uno, Raspberry Pi Pico). Old #p3. links and JSON v1 files decode to the identical pin-to-side assignment (pinned per part in tests, incl. an old-form link tuple). The two-band projection of a four-side part (chartSides) is its own left/right lists, not the numeric default split.
- CONTROL: the Package section's row is "Sides & Orientation" for EVERY package (was "Sides", "Orientation", or hidden, by metadata). The Pins editor's groups are exactly the sides the part has. The Pins list-order toggle's grouped mode is renamed "L/R" → "Sides" (the two modes read Sides / 123).
- EDITABILITY (his refinements, 00:39–00:43): IMAGE packages are fully user-controllable, library boards included — the library assignment is only the starting default, never a lock: toggle any side, add a pin to any side group (+ in the group header; an empty selected side shows a drop zone), drag pins between side groups, remove a pin (× at the row's right edge). The same powers on the user's own Custom parts (any style whose nature allows the side). Non-image catalogue packages (defined IC packages and connectors) are FIXED: no add/remove, no cross-side drag; reorder within a side unchanged. A stored `sideOrder4` IS the assignment wherever the band path is in play (quad and image parts always; any part turned from its default pose; a non-{L,R} selection); numbered pins it does not list are unplaced. Add/remove write through the same assignment paths the drags use; pin add/remove is scoped to parts the user owns (Image + own Custom) because a catalogue package's pin list is its definition.
- STYLE GOVERNS SIDES (his reversal + framing, 00:42–00:44): the package STYLE sets side capability, Custom parts included — DIP means dual-inline, exactly two sides ("I don't know any DIP have pins on 3 or 4 sides"). A Custom DIP exposes exactly two sides everywhere and no file, link or editor path can assign a pin to a third side: canonicalize empties the top/bottom lists of a stored sidePins4 for two-side styles (their pins stay unplaced, visible in the editor's ungrouped group) and physicalBands applies the same guard in memory. Sides live in the part's own frame and rotation maps them to chart sides — never hard-code "DIP = chart left/right": the Sides & Orientation control offers exactly the part's pair wherever the current orientation puts it (90°/270° Left+Right, 0°/180° Top+Bottom), selSidesOf clamps the selection to that pair, and the Pins groups follow the chart bands (a DIP at 0° groups Top/Bottom). Quad styles and Image parts offer all four sides.
- SIDE DESELECTION IS AN IMAGE FREEDOM (his ruling, 00:51, overriding the brief's "toggle any side for every package"): a known package cannot turn off a side it has pins on. For every non-image package (catalogue ICs/connectors and Custom parts within their style's nature) the effective selection always includes each chart side carrying pins at the current orientation — selSidesOf unions them in, so a legacy link/state that deselects a pinned side migrates in effect to that side selected (the class default) and renders the all-bands chart; the toggle of a pinned side is disabled ON in the control. Known packages therefore never enter the deselected-side diagonal-fanout state (that fanout is retired for them; it survives only where it was always an image-board feature). Sides with no pins follow the package's nature as above. On IMAGE packages the full flexibility stands, turning off a pinned side included: the side's pins leave the chart and wait in the editor's ungrouped group, data untouched. Pinned in tests (STM32 {L,R} → all four in effect, render byte-identical to the default all-bands chart; the pre-ruling "explicit {L,R} honoured" quad-default assertions and the CH592F {L,R} EP-branch fixture were updated to this ruling, the centred-EP branch now exercised on a deselected ESP32) and in Playwright (STM32: all four toggles disabled ON; the legacy deselected STM32 link renders byte-identical to the default; Pico: bottom toggle live, deselects, group leaves the editor).
- PICO DEBUG PINS: the library Pico gains its bottom-edge debug header as bottom-side pins 41/42/43 in board order — SWCLK, GND, SWDIO — with blank display numbers: the official Pico pinout designates them by name only, outside the 1–40 castellated numbering (representation chosen by Muse, reported to Mingjie). Stored selection [left, right, bottom] (the ESP32 precedent — a sidePins4 part without a stored selection takes the two-band path). A "Debug" function set joins the part's sets (auto-added in encounter order, #ff7043).
- VERIFIED: check.sh 114/114 (new bundle test: physicalBands totality for all 18 library parts, all 70 catalogue packages and a 2×10 header fixture; legacy sidePins → sidePins4 migration equality from JSON and from an old-form link tuple; per-part link round-trip assignment equality; the Pico assertions; the sideOrder4 pose rule; the Custom DIP lock; source guards for the label, the offered-pair toggles and the editability gate; the Arduino assertion moved to the migrated sidePins4 shape; the USB one-sided fixture's assignment now spans both edges so its pinned selection-packing behaviour is what is measured). Scripted before/after snapshot over 30 states (all library parts at default + rotated/selection variants + synthetics): every library part renders BYTE-IDENTICAL except the Pico (its new bottom band only); the Arduino's file and link change representation only (same assignment, same render); ESP32's editor two-band projection now reports its true left/right lists (render identical). Two synthetic non-library fixtures change render because their two-band projection now follows their own sidePins4 (a sidePins4 part with no stored selection previously rendered the numeric default split — pins drawn where its own assignment never put them). Playwright on the real page, 51 checks, no page errors: LM358 — "Sides & Orientation" label, Sides/123 toggle, groups Left/Right at 90° with Top/Bottom toggles disabled, groups Top/Bottom at 0° with Left/Right disabled, no add/remove controls; Pico — row visible, rotates 0/90/180/270, debug pins in the Bottom group and on the chart, Top toggled on → group + add button → pin 44 renders on the top band, pin 41 dragged Bottom → Left, pin 44 removed; a user Custom IMG — Bottom group appears on toggle, pin dragged into its drop zone; a user Custom DIP — exactly two groups, Top/Bottom toggles disabled at 90°, groups Top/Bottom at 0°, drag between its two sides works; STM32 — all four toggles locked on, a legacy {L,R}-deselected link renders byte-identical to the default all-bands chart; Pico — bottom deselects (image freedom). Two stored-selection snapshot states (STM32 and CH592F at {L,R}) change render by the 00:51 ruling: all-bands instead of the retired fanout. Screenshots: Pico chart shows the SWCLK/GND/SWDIO bottom band under the board; Custom DIP at 0° shows pins 8–5 on the top band and 1–4 on the bottom with the DIP lead construction.

## Verification fixes: paint order, image fit invariant, no number no lead, T/B distance anchors (2026-12-24, Mingjie 00:31 + 01:03 + 01:15)
- ASK: three findings from his pass over the live site, then two fold-ins. (1) At 0°/180° the body paints UNDER the top/bottom band's pin stubs; at 90°/270° the order comes out the other way — one paint order for every step: pins first, body above the pins, function blocks and pin numbers above that. (2) "I rotated both body and image, the fit yields different result, it must be something wrong" — the image fit must be computed in the part's own frame and rotation applied as a pure transform. (3) "No pin number no lead, reclaim the space for band and func block" — consistently, on every path. Fold-ins: the Package row label "Sides & Orientation" is too long — rename to "Orientation" for every package type (01:03); and a fourth defect from the same pass (01:15): "the band is at the right position, but badges and blocks pushed away" on the bottom band.
- PAINT ORDER (fix 1): the accident was call order — drawPin's L/R stubs were pushed into `out` before the body while drawBandTB was invoked after it, so its stub rects painted over the body edge. One shared construction now: every pin stub (L/R from drawPin, T/B from drawBandTB, the latter wrapped in its band's own group transform) collects in `pinStubs` — the leaderLines/numGlyphs discipline — and flushes immediately before the body; band parts (chips, badges, on-lead glyphs) keep their layers above it. Baseline contrast measured: LM358 at 180° had all 8 T/B stubs after the body, at 90° none. After: 0 stubs after the body at every orientation for LM358 / CH32V003J4M6 / 74HC00; leadless quads draw no stub elements at all (pads are points), so their renders are byte-identical.
- IMAGE FIT INVARIANT (fix 2): imageEl's area fit was height-driven off the SCREEN-frame box — at the classic pose the area height is the part's Length axis (displayed pitch = row pitch by construction), at odd quarter turns the transposed box scaled the fit off the Width axis. Now the photo is computed by imageEl in the PART frame (the unrotated area — the exact classic-pose call) and at k≠0 the result is wrapped in `translate(chartCentre − partCentre) rotate(90·k, partCentre)`; the area box itself transposes with the part (imgAreaH). Scripted invariant for ESP32 / Pico / Arduino: the displayed image box at steps 0/2/3 is the classic box turned k×90° CW with max deviation 0.02–0.09 (tolerance 0.51 — the renderer's 1-decimal printing), and the classic pose (k=0, the part-frame pose) stays byte-identical to pre-fix for every image part. Note the UI's "0°" label is step 0 = k=3 for flat parts, so it is the classic pose that is byte-identical, not the 0° label.
- NO NUMBER ⇒ NO LEAD (fix 3): hidden numbers already reclaimed the slot on the leadless path and (since the Pin Numbers bundle) on the T/B path, but a leaded part on the L/R path kept its 76-unit stub with the number gone. Now `stubW` itself collapses to 14 when numbers are hidden and no stub rect is drawn on ANY path — tbStubW / tbFn0 / tbBadge0 are exact aliases of the single source (the DIP-fix delta construction is deleted). Chart only; the footprint keeps its real pads and dimensions. Measured: LM358 / CH32V003J4M6 / 74HC00 — stubs 8/8/14 → 0 hidden at both orientations, slot 76 shown / 14 hidden on BOTH the L/R and T/B paths (chip-to-body = slot + 14 on each), 74HC00 hidden canvas reclaims 124 of width at both orientations, numbers shown again restores the pre-fix render element-for-element.
- T/B DISTANCE ANCHORS (fix 4, his 01:15 report): root cause found by measuring the baseline renders — the ESP32's bottom band sat with its function chips at 994 from the body edge and badges at 891/955 where its own L/R bands read 218 and 115/179 (displacement +776 shown, +714 hidden); the Pico at steps 0/2 was +183 out; the band background was at the correct position in every case. The DIP fix in `19314e7` introduced the tbFn0 / tbBadge0 snapshot, freezing the T/B anchors at their first computation; the A2 quad margin rule and the canvas-widening branch re-base fn0 / badge0 / pkgX afterwards, and drawBandTB then mixed the frozen anchor with the live pkgX — while the band strip, positioned by the distances lay.ext / tbStubW, stayed right (verified from source: at `956de99` drawBandTB read the live fn0 / badge0). Fix: drawBandTB's chipX / badgeCx read body-edge DISTANCES captured at the same moment as lay.ext (tbFnDist = pkgX − tbFn0, tbBadgeDist = pkgX − tbBadge0) — one invariant geometry for strip, badges and blocks, immune to any later re-basing. After: a scan of all 228 snapshot renders finds 0 displaced T/B bands (was 12); ESP32 bottom band chips 994 → 218, badges 891/955 → 115/179, exactly its L band; Pico step 0 chips 337 → 154, badges 298 → 115. STM32/CH592F quad bands never moved (their anchors are never re-based) and stay byte-identical.
- LABEL (his rename, 01:03): the Package section's unified row is "Orientation" for every package type — one string in the row label (index.html + the app.js sync), the Package and Pins help texts, and the tests that pin the wording. Nothing else about the control changes. This entry supersedes the "Sides & Orientation" name in the unified-side-model entry above.
- VERIFIED: check.sh 114/114 (the pin-numbers bundle test updated: DIP hidden now asserts stub rects 14 → 0 and crop width −124; the IMG source-grep test pins the part-frame image construction; the side-model source guard pins the new label). Scripted acceptance over all 228 snapshot states (18 library parts × orientations × shown/hidden + quad steps): every render is byte-identical, document-order-only (leaded parts shown — the stub consolidation), or changed by exactly one of the four intended effects (hidden leaded geometry, image parts at k≠0, the ESP32/Pico T/B correction — the ESP32 classic render differs from baseline in exactly one line, its bottom band group; photo, area and crop byte-identical). Playwright on the real page, all passed, no page errors: LM358 — label "Orientation", 8 stubs with 0 after the body at all four orientations, Numbers toggle 8 → 0 stubs and back to the exact render; Pico — photo box 694.5×1686.6 in the part frame at the classic pose and again inside the rotate(90) wrapper at the next step (fit never re-measured); ESP32 — bottom band chips at 218, badges from 115 on the page.

## Image editability follows kind, not origin (2026-12-24, Mingjie 01:21)
- RULING (verbatim): "User should have full control over image package, no matter it's from library or user defined." — the follow-up defect to the unified side model: he could check Top for both the ESP32 and the Pico in the Package section, but no Top section appeared in the Pins section.
- DEFECT: the editability gate asked about ORIGIN, not KIND. `assignmentEditable()` led with the state sentinel (`state.pkg !== "Custom"` → false) and only then tested `pkgCustom.type === "IMG"`, so its truth for a library board rested entirely on the library file happening to declare the sentinel pkg id "Custom" — a metadata accident, the exact failure mode the unified model was built to remove (one mixed/stale state shape and the gate and the renderer disagree about whether the part is an image). The add/remove helpers repeated the same sentinel test as private backstops (`state.pkg !== "Custom"` in addPinToSide and removePin), so the origin question was asked in three places.
- FIX: one shared gate expressing kind. `assignmentEditable()` first tests the RESOLVED package's own image flag — `pkgOf(state)?.img`, the same signal data.js/render.js key every image behaviour on — and returns true for an image package from any origin; only then does the previous rule apply (a non-image part is editable only as the user's own vendor-free Custom). addPinToSide and removePin route through the same gate instead of re-testing the sentinel. No board is special-cased by name or id. Behaviour preserved exactly where it was already right: catalogue non-image packages fixed (no empty groups, no add/remove, no cross-side drag), the user's own Custom parts unchanged (a Custom DIP keeps exactly its two sides, toggles for the other pair disabled).
- VERIFIED: check.sh green (new pins inside the unified-side-model test: pkgOf resolves img:true for all three library boards (Pico, ESP32-WROOM-32, Arduino Uno) after canonicalize, and no img for the LM358 (a catalogue DIP carrying an overlay photo is NOT an image package); source guards pin the gate's kind test (`if (pkgOf(state)?.img) return true;`), the absence of the old sentinel IMG line, and both helpers routing through the gate. Playwright on the real page, 17/17, no page errors: Pico loaded FROM THE LIBRARY (no forking step) — check Top → Top group with + and the drop zone → add pin 44 → it sits in the Top group and renders on the chart's top band → bottom debug pin 41 dragged into the Left group (the app's own HTML5 drag handlers, driven by dispatched DragEvents — headless Chromium cannot synthesize a native drag from raw mouse events) → pin 44 removed via ×; ESP32 — Top group with + after checking Top; LM358 — Left/Right groups only, zero add/remove controls; a user Custom IMG (link state, no vendor) — unchanged powers; a user Custom DIP — exactly two groups, Top toggle disabled, add controls on its two groups.

## Side-group folding: every side expandable (2026-12-24, Mingjie 01:45)
- ASK (verbatim): "Make each side expandable." Each named side group in the Pins editor gains a fold chevron on its header, ahead of the fixed name cell — [chevron | name | direction toggle | direction text]. Leading every header identically keeps the direction-toggle column at one x position (Playwright spread 0px with a group folded, STM32 all-4 and ESP32).
- BEHAVIOUR: collapsing hides the group's rows only — pin cards, gap cards, the trailing gap and the empty drop zone; the header stays fully visible with its controls live: the direction toggle still flips the side while folded (text reverses; unfolding shows the flipped order), and the + add control still works — adding to a folded group unfolds it first, so the user sees where the pin went. A pin dragged onto a FOLDED header joins that side, appended at the end of the group's sequence (the bundle moves to just before the next header and hides with the group; the dragend commit reads it there) — verified byte-for-byte equivalent to the same drop at the end of the expanded group. Gap cards never land on a header, and crossing sides keeps the assignmentEditable gate the card dragover enforces.
- STATE: the folded set is a VIEWER preference in the pinSort pattern — localStorage `pinFoldedSides`, keyed by side key (L/B/R/T), persisting across part switches and sessions; default every group expanded. It never enters the part state, the JSON, the share codec or the renderer: a link generated with groups folded is byte-identical to one generated expanded, and the chart SVG is identical either way (both pinned in tests + Playwright). Folded rows stay in the DOM under `display:none` (`.pinFoldedRow`) — both drag commits read group membership and order from the DOM, so removing the rows would read as the side losing its pins; a drag bundle's fold class follows its destination group in moveDragBundle.
- VERIFIED: check.sh 115/115 (new test: localStorage pattern + keying, fold vocabulary absent from codec/format/render/state, header wiring source guards). Playwright on the real page, all passed, no page errors: STM32 all-4 — fold Bottom (12 cards in DOM, 0 visible; Left untouched; 4 headers stay; toggle x-spread 0px; chart + hash byte-identical folded vs expanded; flip while folded 1 → 12 becomes 12 → 1; unfold shows the flipped order, first card 12; the flipped state's link + chart identical folded vs expanded); ESP32 3 groups fold/expand with spread 0; Pico — + on a folded Bottom expands it and pin 44 lands there; drag pin 1 onto the folded Bottom header appends it to Bottom (display [1,43,42,41], identical to the expanded end-drop control), the group staying folded until unfolded.

## Side order + per-side direction: fixed group order, sideDir toggles (2026-12-24, Mingjie 00:55–01:45)
- ASK: the Pins editor's side groups were listed in perimeter (Top/Left/Right/Bottom canonical) order, and the only direction control was the retired rightOrder Natural/Reverse segment on the RIGHT header. Approved prototype (`mockups/side-order-arrows/`, shots 06/07/08, "ship it" 01:08), then one spec change mid-ship (01:45, verbatim): "Can we introduce a fixed order of the four sides? Always Left -> Bottom -> Right -> Top based on availability."
- GROUP ORDER (as shipped, per the 01:45 ruling): the named groups always appear in the FIXED sequence Left -> Bottom -> Right -> Top, showing only the sides the part actually has in its effective selection; the Orientation readout lists the selected sides in the same fixed sequence (its diamond "Left + Right" and one-sided-header strings are unchanged). The prototype's pin-journey order (groups sorted by their smallest pin number) was superseded by this ruling BEFORE it ever shipped and exists nowhere in the shipped code — no smallest-pin ordering remains in the editor, the readout, or the fanout walk.
- PER-SIDE DIRECTION STATE: `state.sideDir` maps a side name to "desc" for flipped sides only; absent = every side ascending (the new model has no per-package default trend). Editor/readout concern only — it never reaches the chart renderer (byte-identity harness below). Storage: JSON v1 field `sideDir`; codec slot 26 = bitmask (top 1, left 2, right 4, bottom 8), omitted when nothing is flipped — EXCEPT that a state whose retired-model default was Reverse (Image packages, odd/even headers) writes slots 24/25 padded with the class defaults and slot 26 = 0 as a new-semantics marker, so its own link cannot be misread as a legacy link. (Consequence, flagged at ship time: the prototype note's remark that a plain ESP32 link gets shorter does not survive this padding rule — the marker rule was implemented as specified, since round-trip editor order is the correctness criterion.)
- LEGACY MIGRATION (lossless, pinned in tests): codec slot 22 (decode-only now) 2 -> `sideDir { right: "desc" }`, 1 -> none, via the shared trend rule in canonicalizeState, which JSON loads also use (an explicit sideDir in a file wins over a legacy rightOrder in the same file). A legacy link with NEITHER slot 22 nor slot 26 for a Reverse-default package decodes with `{ right: "desc" }` baked in — the editor order the old site showed for it; a present slot 22 suppresses the bake (an explicit legacy Natural pick on a Reverse-default part survives). JSON files never bake. The retired model's helpers (`defaultRightOrder` / `effectiveRightOrder` in data.js, `legacyDefaultOrder` in format.js) remain as migration vocabulary only.
- TOGGLE HEADER (his 00:55 spec): each named group header is [side name | SVG toggle | direction text] — the name in a fixed-width cell (`.pinSideName{flex:0 0 54px}`) so all toggles form one aligned column, a 20x20 button with an inline SVG arrow immediately beside the name (never floated right), then the side's actual first -> last pin labels of the displayed order (`1 → 14`; flipped `38 → 25`). The arrow points the way the displayed list's numbers run along that side on the chart; on a quad the four arrows trace the numbering around the part (Bottom →, Right ↑, Top ←, Left ↓). A flipped side's button fills (ink) and its arrow reverses. Groups with fewer than 2 pins show the name only. The add-pin (+) button keeps its place after the text on editable parts. One display-flip helper (`sideDisplayFlipped`: a side displays flipped when its pin trend disagrees with its sideDir pick) feeds displayGroups, buildPins and both drag commits, which un-flip the dragged sequences back to chart order at the boundary — the drag model is otherwise unchanged.
- VERIFIED: check.sh 114/114 (Item A rewritten for the sideDir model: legacy-default vocabulary, canonicalize migration both ways, bogus sideDir/rightOrder rejected, JSON round-trip + explicit-beats-legacy, slot-26 masks 4 and 9, the slot-26 marker round-trip, slot-22 migration incl. the no-bake-over-explicit-pick case, slot-less Reverse-default bake, renderer byte-identity with sideDir set, source guards for the toggle header / fixed order / CSS; Item B and the pins-header test re-pinned to the generalised flip helper). Byte-identity harness on the final tree vs a pristine 50e1e17 fetch: 432/432 renders identical (18 library parts x orientation steps x side selections), and every render is unchanged with all four sideDir flips set. Playwright on the real page, 17/17, no page errors: ESP32 groups Left/Bottom/Right with texts 1 → 14 / 15 → 24 / 25 → 38 and toggle x-spread 0px; STM32 all-4 groups Left/Bottom/Right/Top with texts 37 → 48 / 1 → 12 / 13 → 24 / 25 → 36, x-spread 0px across the four groups, readout "Left + Bottom + Right + Top"; flipping ESP32's Right updates only its text (38 → 25), list order and filled toggle, chart byte-identical; group order survives an orientation change (a diamond step shows the two diamond bands, Left then Right); a legacy slot-22 CH32 link opens with Right descending 20 → 11 and its toggle filled; a slot-less legacy Arduino link opens with Right descending (baked default).
- SUPERSEDES: the rightOrder Natural/Reverse control and its package-default trend (2026-12-23 Item A) — the control, the state field and codec slot 22 as a writer are retired; slot 22 remains decode-only.

## Verification fixes round 2: turned-content image fit, pose-invariant body, band symmetry on every path, upright footprint, spec-sized canvas (2026-12-24, Mingjie 01:37 + 01:45 + 01:49)
- ASK: five findings from his verification of the round-1 fixes. (1) "Image fit - LM358, package orientation 0 + image rotate 0 - works; package orientation 0 + image rotate 90 - not working as expected." (2) On the 74HC00 at 0°: "the body is longer than expected, also top and bottom bands are not symmetry." (3) "I noticed the package preview on the pinout chart is rotating with the IC body, always keep it upright." (4) On the STM32 chart: "Pin band is shorter than function blocks required." (5) "The width of the pinout chart is too narrow, it should be measure based on widest components on the page" — the spec line clipped at both edges.
- IMAGE ROTATE = FIT OF THE TURNED CONTENT (fix 1): the de487f6 invariant made ORIENTATION a pure wrapper of the part-frame fit, but the image's OWN rotate in imageEl still took the legacy cardinal path — content sized from the unrotated box and merely turned, so at 90/270 its bounding box transposed and it overflowed (LM358's Custom overlay: content 176x324 against a 324x210 body) or underfilled its area. Now, for a cardinal quarter turn, imageEl emits the TRANSPOSE, about the same centre, of the box the turned content must display in: area Fit with known dims displays the contain of the swapped-dims image in the target (element ratio-exact, par "none"); every other mode (body contain, Stretch, Custom) displays the unrotated placement itself, the photo turning inside the region it already occupied. Non-cardinal angles keep the diagonal shrink path; rotate 0/180 renders are byte-identical everywhere. Measured: LM358 (Custom, as stored) content region now identical at 0/90/180/270 at every orientation step; LM358 as Fit matches a pre-rotated reference state exactly (deviation 0); ESP32/Arduino at 90/270 — content contained (was up to 744 past the area), turned aspect exact (612/432), centre deviation <= 0.12 (1-decimal rounding), touching the area on the constraining axis. One test re-pinned: the overlay-Fit bundle test asserted the legacy 90/270 element geometry ("unchanged from 0") — it now asserts the turned-content contain; 180 keeps the unchanged-geometry assertion.
- POSE-INVARIANT BODY (fix 2a): the rotated two-side body came from an unrelated mm formula (_bl at pitch scale) where the classic pose uses the pin-stack length — DIP-14 628 vs classic 572 (+56), DIP-16 628 vs 656 (-28), SOP-8 330 vs 728, TSSOP-20 840 vs 1232, cross axis 210 vs the classic 192. The flatOdd body now derives both axes from the classic construction: long axis = the classic stack length (the exact per-side stack arithmetic bodyBottom uses — per-pin gaps, multi-line heights, the side's gapEnd trail — taken over the drawn T/B bands), cross axis = the classic clamped ratio width on that length. Measured: at 0°/180° the body long axis equals the classic pose's exactly for all 11 flat library parts (74HC00 572, 74HC595 656, LM358/LM393/NE555 320, CH32V003J4M6 728, CH32V003F4P6 1232, CH552/4E 404, /4G 656, /4T 824), cross axis likewise (192/220/208/300/...). Classic-pose renders byte-identical.
- BAND SYMMETRY ON EVERY PATH (fix 2b): the A2 opposite-extent unification was gated on isQFN, so the two-band (rotated two-side) path kept independent extents — 74HC00 at 0° measured top 475 vs bottom 311 (one PITCH: pin 14's comment column counted on one side only). The gate is dropped; wherever both T/B bands exist they share the pair max, one rule for quad and two-band alike. Measured: top/bottom strip extents spread 0 on every measured part (74HC00 475/475 in the live page); quad renders' band geometry unchanged (the STM32's changed renders differ only in the footprint group).
- FOOTPRINT ALWAYS UPRIGHT (fix 3): the chart footprint no longer follows orientation — renderSVG computes its box with turns 0 and emits the classic unrotated group at every step; the footRot rotation block is deleted (the editor's panel preview keeps its own footTurnsOf — the ruling named the chart block). Footer layout follows the classic footprint height, as it does at the classic pose. Measured: the emitted footprint group is byte-identical to the classic-pose group at all 119 part/step combinations checked, no rotate in any wrapper; classic-pose renders byte-identical; the STM32's non-classic renders differ ONLY in the footprint group (canvas size unchanged), CH591F/CH592F additionally in the footer height that follows the classic box.
- BAND vs BLOCKS (finding 4): measured exhaustively before touching code — 18 library parts x all orientation steps x shown/hidden numbers x 25 themes x both views x chipW 60-260 / chipH 36-80 extremes x synthetic comments and gapEnd: ~3,200 band instances, ZERO shortfalls; the strip and the blocks already derive from one shared quantity (linesOf columns + comment reserve) with a uniform +7 pad on every path (L/R via maxExtent/contentHalf, T/B via layoutBand's m). No construction change was needed and none was made; his screenshot state does not reproduce on current main (a stale cached module is the likely source — the same verification session confirmed the round-1 fixes, which shipped minutes earlier). Reported to Mingjie with the numbers rather than patched blind.
- SPEC-SIZED CANVAS (fix 5): the canvas WAS sized from components, but the spec's width entered through a 0.52 em/char estimate — the Sans spec font measures 0.525 worst-case in Chromium's system-ui and wider in macOS SF Pro, and the beside-area is sized to the estimate with zero slack (CH32V003J4M6: beside area 1572 = the estimate exactly), so a real font overflows the area and then the crop, centred, at both edges. specTotalW now uses 0.60 — the codebase's own Sans factor (dimTextW, comment text) — and every consumer (specContentNeed, baseContentW, the legend/spec collision extent) reads the one value. Charts whose pinout is the widest component are byte-identical; spec-driven charts widen to fit their spec (74HC595 content 1238 -> 1422, the CH552s, LM358/LM393/NE555 — enumerated in the ship report). Browser corpus (164 renders, 69,444 elements, real fonts, getBBox vs viewBox): violations 127 on the base tree -> 61, the fixed set a strict subset of the base set (zero introduced); the STM32 spec renders fully inside. Pre-existing exceptions, all present identically on the base tree and out of this bundle's scope: the Pico {right}-only one-sided crop still cuts footer/band elements (86+ violations on base -> 34; a cropFlush construction, not the spec width); the GPIO header's rotated silk GROUP bbox overhangs the crop by 332.8 while every painted child is inside (group-bbox artifact, render byte-identical); three EMPTY Pico silk texts anchor 8 units past the crop edge (nothing paints).
- VERIFIED: check.sh 115/115 on the shipped tree (fb9d33f base + this bundle). Playwright on the real page: LM358 image rotate 90 at orientation 0 — element 174.7x320, displayed content 320x174.7 inside the 320x208 body, artwork visibly fitted inside the body; 74HC00 at 0° measured in the page — body 572x192, top/bottom strip extents 475.0/475.0, strips cover their blocks; the F5 corpus above. Render classification over the dump corpus (216 renders): changes confined to the five findings — image rot90/270 files, flat parts at turned steps (body/bands/footprint), quad parts at non-classic steps (footprint only, + footer height follow on CH591F/CH592F), and the spec-driven widenings; rot180 files, board default renders, the header part and every classic pose outside the spec-driven set are byte-identical.

## Connector rotation: headers join the one orientation system (2026-12-24, Mingjie 01:04)
- ASK (verbatim): "connector cannot rotate, it doesn't have the degree dropdown. I thought it's part of the unification." He was right — headers were the one family left out of the unified orientation system: data.js `orientOf` hard-returned `{steps: 0, family: "flat"}` for any `pkg.header`, and the editor hid the degree list for headers (`degSel.hidden = !!pkg?.header`).
- MODEL: a header's two columns ARE its two part-frame sides (a 1-row header: the single column its stored Left/Right pick names). Headers now fall through `orientOf`'s flat branch like every two-side part — absence of a stored step means the classic pose (step 1 = 90°), and the stored step turns the columns through the same `rotateSides` walk DIPs use. The 1-row pick is a PART-FRAME choice and turns with the part: pick Left at 0° puts the row on the Bottom band (reading 1..N left to right), at 180° on Top (N..1), at 270° back on the Left band (N..1 top to bottom). `chartBands`' 1-row case reads the pick off the ALREADY-ROTATED physical assignment instead of the stored side, so the row lands wherever the rotation put its column; a hand-written `sides: ["top"]` on a 1-row header (unreachable from the editor — the pick control only writes left/right) now resolves to the column's physical side rather than fanning the row onto the top band. `selSidesOf`'s known-package pair clamp now covers 2-row headers (their pinned sides cannot be deselected, like a DIP's); 1-row headers stay unclamped — the stored selection IS the pick. The editor shows the degree list for headers and its help text no longer claims headers have no orientation; the Orientation readout for a 1-row header names the part-frame pick at every step (that is what the pick means), while the Pins groups follow the chart bands.
- RENDERER: no header-specific path was added — the shared machinery admitted headers with three corrections. (1) The turned-pose cross axis: round-2's flatOdd construction derives it from "the classic width formula", but the formula it carried was only the generic [150, 300] clamp; the width formula is now hoisted (`widthFor`) so BOTH poses use each package class's own clamp — a header's [120, 260] — and a turned 1-row header's cross axis is 120, its classic width, not 150 (byte-identical for every non-header: the hoisted expression is the same arithmetic). (2) Header posts are placed from the BANDS at every step: one column helper (`hdrColOf` — the pin's physical column from the numbering rule; `hdrDrawColOf` — that column mirrored at the half-turn steps k ≥ 2) feeds drawPin's leader anchor and both cell loops, so a post and its pin's leader agree by construction; at T/B steps the posts sit at their pins' tbLayout leads in the drawn column's cell of the transposed body. At k = 0 every value reduces to the historic one (leader fractions 0.25 / 0.75 / centre; the L/R cell loop is row-major over the part-frame columns exactly as before), so the classic pose is byte-identical. (3) The pin-1 corner marker turns with the part — the corner sequence [TL, TR, BR, BL] by k, the same cycle the other packages' pin-1 dot follows; the k = 0 string is unchanged. The chart footprint needed no work: round-2 made it always upright, headers included.
- EDITOR GROUPS: `pinGroups` carried a private copy of the 1-row side logic — it read the stored pick as if it were a chart side, which at rotated steps grew a phantom EMPTY group named after the pick (the row itself grouped correctly under its band). It now takes a 1-row header's group selection from the resolved bands, the same single source the chart uses; at the classic pose the groups are unchanged.
- MIGRATION: headers could never store an orientation, so every legacy header link/state IS the classic pose: absence decodes to step 1 and renders byte-identical (pinned for the Pi 2×20 library part, custom 2×8 odd-even and sequential, 1×8 default and with each pick, and a 2×8 socket — render, codec, JSON and share-link round-trips). A stored step round-trips through codec/JSON for both header shapes. Every non-header library render is byte-identical to the base.
- VERIFIED: check.sh 116/116 (new test pins the orientOf behaviour, both carve-outs' absence, the migration equivalence, per-step chartBands tables for 2-row and both 1-row picks, the selSidesOf clamp, editorBands at rotated steps, and rendered geometry). Scripted geometry over Pi / 2×8 / 1×8 (both picks) × 4 steps: post/circle/leader counts exact; every leader starts on its number circle and ends on its post (L/R steps) or on the body edge at its post's x (T/B steps); pin 1's post is nearest the marker corner at every step; the turned body is the classic body turned exactly (Pi 166×1664 ↔ 1664×166, 2×8 164×656 ↔ 656×164, 1×8 120×656 ↔ 656×120). Probe vs the base (a37eab1): exactly the 15 intended diffs — the five header fixtures at steps 0/2/3; all 18 library renders and every header default/codec byte-identical. Playwright on the real page, all passed, no page errors: Pi GPIO — dropdown visible, default 90°, readout "Left + Right", 40 posts; stepping to 0°/180°/270° turns the chart (readouts "Bottom + Top", Pins groups [Bottom, Top] at 0°, 40 posts at every step); back at 90° the chart is byte-identical to the classic pose; direct links at 0°/180° open with the step selected; 1-row — dropdown visible, Left pick at 0° shows the Bottom group only. One pre-existing quirk left untouched (identical on the base): a 1-row header whose state carries NO pick reads "Left only" in the Orientation readout — the readout's first-of-selection default, unchanged by this bundle at every step.

## EP bottom-band rule: Pin 0 joins the bottom band (2026-12-24, Mingjie 00:16)
- SPEC (verbatim): "The EP pad is always placed on bottom, if the IC has bottom pins, place is on the left of the left most one on bottom, the same vertical style. For IC without bottom pin, keep the current style. The band and block should be always the same as other pins."
- RULE AS SHIPPED: Pin 0 is a member of the chart's bottom band. `chartBands` prepends the Pin 0 entry (new shared `epPinOf` in data.js: the state's own Pin 0 data, or the synthesized GND entry when the package carries an EP) to the bottom band whenever that band is non-empty and EP is shown — one construction on the shared band builder, no per-package branches. The band then draws it like every other bottom pin: same band strip, same function blocks, same circled-number treatment (it is Pin 0). When the bottom band is empty — a part with no bottom pins, a deselected/emptied bottom side, or a diamond step (whose bottom band is empty by construction) — the previous renderings run unchanged: the QFN centre row at diamond steps and the centred narrow band below the chart otherwise. The old square-pose fallback for populated bottom bands (the vertical hanging strip at the band's end, and the centred row's use there) is retired; the hanging-strip drawing path is deleted, not bypassed. The editor follows the same assignment: Pin 0 appears as the first row of the Bottom group (the fixed Left -> Bottom -> Right -> Top order puts it second) with the same row treatment as its neighbours, and it is never written into a stored `sideOrder4` — its placement is derived, and both drag commits and the add-pin path keep it out of the stored assignment.
- GEOMETRY: the EP entry occupies its own slot in the band layout like any pin (advance + gap), so on edge-anchored (non-QFN) bands the numbered pins keep their exact pre-rule chart positions and the band grows leftward by the EP slot; on centred (QFN) bands the band re-centres with the extra entry. The body-width rule reads the bottom band's length without the EP slot, so the EP never widens the body. Pin 0's leader on a leaded T/B band takes the body-edge point on its own axis (it has no pad in the footprint map; the footprint itself is untouched everywhere).
- VERIFIED: check.sh 116/116 (the two tests pinning the old placement re-pinned to the rule: Pin 0 first in the bottom band at the QFN default and at 180°, band-strip equality with neighbours, chartBands/editorBands head-of-bottom assertions, the centred fallback on a pin-less side byte-pinned by the unchanged SOP-8/ESP32-{L,R} geometry assertions). Byte-identity sweep over all 288 library states (18 parts × orientation steps × shown/hidden): 260 identical, 28 changed — every change an EP state whose bottom band is populated (CH591F/CH592F square steps, ESP32 steps with a bottom band, STM32F103C8T6 with EP forced on at square steps); zero non-EP changes, zero changes at diamond steps or in any empty-bottom state. Playwright on the real page, no page errors: CH592F at the default (bottom band numbers 0,1..7; editor Pin 0 card in the Bottom group) and at 180° (0,8..14; Pin 0 in the Bottom group); ESP32 at the default (0,15..24).

## Duplication audit #12: vestigial image fields removed from the carried format (2026-12-24)
- FINDING (duplication audit #12, quoted): "Vestigial image fields are carried through every layer but rendered by none — `image.anchors`, `image.leaders`, `image.showNumbers` are validated and kept by `canonicalizeState`, serialized into share links by `imageTuple` / unpack, and accepted in JSON — but the renderer no longer uses them: render.js notes the current model is 'gaps + Scale/Offset only (no anchors, no leader lines)'. These are leftovers of the rejected follow-anchors design." The audit's closing note — that the unified pin-number option might revive `showNumbers` — did not come to pass: pin numbers are the global `pinNums` shown/hidden setting, and nothing ever read the image-level flag.
- PROOF BEFORE REMOVAL: every occurrence in the tree was traced. No read of the three fields exists in render.js, app.js, data.js, the build scripts, index.html or the CSS — no property read, no keyed/dynamic access, no destructuring, no generic key iteration over the image object; imageEl reads exactly mode / data / fit / opacity / scale / scaleY / offsets / pt / iw / ih / rotate / flips. The only consumers formed a closed loop: canonicalizeState (validate + store) -> toJsonV1 (emits state.image wholesale) -> codec imageTuple (packs them at [9..11]) -> unpack (restores them) -> canonicalizeState; the editor's upload seed also wrote `anchors: {}` into fresh image state. All three fields were dead; none was kept.
- CHANGE: the state no longer stores the fields and neither writer emits them. canonicalizeState drops them (the dead fields' validation goes too — like the other retired keys `mode` / `missing`, a malformed value is now ignored rather than an error); the codec image tuple shrinks to [mode, fit, opacity, scale, offsetX, offsetY, rotate, flip, marking, scaleY?] (9/10 elements); the editor seed no longer writes anchors. LOADING STAYS LIBERAL: the three keys remain in format.js's JSON_IMAGE_KEYS acceptance table and in the published schema (now described as legacy — accepted on input, ignored, never emitted — following the schema's `missing` precedent), so old files are not flagged as carrying unknown keys; the codec unpack accepts legacy 12/13-element tuples, drops elements [9..11] unread, and reads scaleY from [12] in that shape ([9] in the new 10-element shape). The four library files that carried the fields (LM358, Arduino Uno, ESP32-WROOM-32, Raspberry Pi Pico) are re-canonicalized — their only diff is the three removed keys. docs/data-format.md is updated to match (emitted shape, tuple positions, legacy note). The audit #8 drift test stays green honestly: the schema's image properties still equal the acceptance table exactly; only the three descriptions changed.
- FORMAT SURFACE: this is the one audit bundle whose output bytes change, by design — JSON for image parts loses exactly `showNumbers` / `leaders` / `anchors`, and share links for image parts get shorter (the image tuple loses three elements). Every render is unchanged.
- VERIFIED: check.sh 122/122 (new test pins accept-and-drop in canonicalize, JSON never emitting the fields, legacy 12- and 13-element link fixtures decoding to the same state minus the fields with scaleY read from the right position, the malformed-value liberalization, source guards on all three layers, and the acceptance table keeping the keys; the catalogue round-trip and Arduino assertions re-pinned from "anchors survive / no anchors" to "not carried"). Sweep vs base `48664a0`: 864 render/preview hashes (18 parts x 8 steps x shown/hidden x both chart views + package preview) byte-identical; JSON diffs confined to the 4 image parts and exactly the three keys; link diffs confined to the same 4 parts (64 links). Format differential (base vs new loaders): legacy links carrying the fields in non-default forms (flags false, non-empty anchors, scaleY != scale), the 4 legacy library files, and synthetic legacy JSON all load to the base state minus exactly the three fields, with byte-identical renders at every step and view; malformed anchors: base rejects, new accepts-and-drops. The corrected schema validates 18/18 library files + 18/18 writer outputs under a real Draft 2020-12 validator. Playwright on the real page, no page errors: legacy Pico and LM358 links open on the new build with charts byte-identical to the base build; the legacy Pico file imports byte-identically; the Numbers toggle edits and restores; the Pico JSON export carries none of the three keys.

## Side capability: one model for the Orientation toggles (2026-12-24, Mingjie 08:46)
- ASK (verbatim): "Sides control is buggy, disable the sides where package does not have pins." His screenshot: 74HC00 switched to Connector / Pin Header HDR-1x8 at 180°, readout "Left only" — yet the sides control showed T and B toggles active-looking and pressable, and the chart drew the row on the top band. A 1-row header's pins live on ONE long side; Top and Bottom can never have pins.
- ROOT CAUSES (reproduced first, then confirmed in code): (a) `syncSidesRow` derived a 1-row header's toggle states from `selSidesOf` — the chart-frame multi-side selection, which defaults to { left, right } and unions in the pinned-side rule's rotated chart side — so a one-sided part lit two or three "on" sides, and the offered-pair rule disabled the pick side itself at 0°/180°, making the pick unchangeable exactly where his screenshot sat. (b) The hdr1 readout derived the pick from `eff.has("left")`, so with the {L,R} default it always said "Left only", contradicting the actual pick. (c) Package switches never re-derived `state.sides`, and `canonicalizeState` stored any valid-named selection verbatim, so a stale selection from another package (or a legacy file/link) was honoured as a live selection by the control while `pkgOf` honoured only the exact ["left"] pick — control, readout, Pins groups and chart could all disagree. The renderer was NOT at fault: `chartBands`' hdr1 branch already reads the rotated physical assignment, and the Pins groups already follow it.
- THE RULE (one capability model, `sideCapability` in model.js, derived from the package's nature — the same physicalBands assignment the renderer draws from, never a per-package list): every side of every package is in exactly one of three states — "locked" (the side carries pins and the package is a known/fixed package: selected, toggle disabled ON), "off" (the package's nature gives that side no pins and never can — a two-side style's cross pair, a 1-row header's top/bottom: disabled OFF, never selected), or "free" (image packages: any side; a capable side carrying no pins; and a 1-row header's two long sides — the pick alternatives, exactly one selected, both pressable, the pick read from the resolved package's flip1). Custom packages follow their style's nature (Custom DIP = two sides). The diamond family keeps its existing forced { left, right } + disabled selector.
- CONTROL: `syncSidesRow` reads only the capability model for on/off and disabled; the hdr1 readout names the capability pick. Changing the package re-derives the selection in the same edit (`rederiveSides` in format.js, called by the package-switch handler after the new package's shape settles; the header branch's canonicalize call already covers it), and `canonicalizeState` intersects any stored selection with the offered pair before the storage convention applies (image and quad packages untouched; a 1-row header keeps only the exact ["left"] pick). selSidesOf's clamp, pair fallback and locked-on union already rendered every corrected state exactly as it rendered before, so the correction changes stored fields, never charts.
- VERIFIED: check.sh 127/127 (three new tests pin the per-family capability matrix, the canonicalize corrections + rederive cases with render-equality, and the editor wiring; three pre-existing assertions re-pinned where they had encoded the old verbatim-storage rule or the removed `offered`/`pinned` constructions). Byte-identity sweep vs base `3dd53d3`: 1,680 hash lines (18 parts × steps × shown/hidden × both views + preview + JSON + link + side-model dumps) — zero differences. Playwright acceptance on the real page, no page errors, 51/51: his exact flow (74HC00 → HDR-1x8: T/B disabled-off and click-proof at 0/90/180/270, exactly the pick on and pressable, readout/groups/chart in agreement at every step, the Left pick changeable at 180°); matrix DIP-14 / STM32 quad / Pi 2-row header / ESP32 image / (Custom DIP via the unit matrix); switch sequence DIP → HDR-1x8 → LQFP-48 → DIP-14 sane at each step; legacy links generated with the pre-fix codec naming ["top","bottom"] for a DIP and for HDR-1x8 both load corrected.
## Pin-number customization removed: every pin prints its true number (2026-12-24, Mingjie 00:58 + 08:58)
- RULINGS (verbatim): "we need to remove the pin number customization function. If user wants, use badge." (00:58) — and the sub-question that parked the bundle, whether a package definition may still declare a pin unnumbered: "assign pins numbers anyway even if the package doesn't define it" (08:58). There is NO unnumbered-pin exception: every pin displays its true number, including pins a package leaves unnumbered.
- REMOVED EVERYWHERE: the display-number override `pin.num` is gone from state, codec, JSON and the editor. canonicalizeState drops the key unread (it stays in format.js's JSON_PIN_KEYS acceptance table and in the published schema, both now describing it as legacy — accepted on input, dropped, never emitted — so the audit #8 drift test stays green honestly); the writer never emits it; codec slot 14 is decode-only (pack never writes it; unpack still shape-validates legacy entries, reads their legacy gap payload, and drops the num element unread). The renderer's pinLabel is the true n. The editor's number cell is a static value showing the true n (the editable input, its change handler, and the duplicate-display-label detection + hint are deleted — duplicates of a true number cannot occur in a valid state, and canonicalize already rejects duplicate n). `pinHasContent` no longer counts a num as content, so a beyond-count pin carrying only a legacy num is now an empty stray and is pruned like one. Badges are untouched — they remain the sanctioned custom-text mechanism.
- PICO: the library file is re-canonicalized without its three `num: ""` keys (its only diff); the bottom debug pins print their true numbers 41/42/43 in board order (SWCLK, GND, SWDIO) — superseding the blank-number representation recorded in the side-model entry above.
- MIGRATION: legacy links/files carrying num (custom text or blank) load with the override dropped and print true numbers; a malformed legacy num is ignored rather than an error (the audit #12 accept-and-drop pattern).
- VERIFIED: check.sh 125/125 (the pin-gap bundle test re-pinned to dropped-num behaviour incl. writer non-emission; the empty-pin test's num-only-kept case re-based to dropped-as-empty; the renderer's unnumbered-pin assertion re-based to true-number printing; the Pico assertions re-pinned to 41/42/43 with no num carried; a new codec test decodes a pre-removal slot-14 fixture — pin 2 "A5", pin 4 "" — to a num-free state rendering 2 and 4). Sweep vs base `3dd53d3` (1,680 lines: 18 parts × steps × shown/hidden × both views + preview + JSON + p3 links + model dumps): the ONLY differences are the Raspberry Pi Pico — its JSON/link lose the three num keys, its editor-band dumps lose the field, and its renders change only in the three debug-pin number circles (blank → 41/42/43, at every step where they are drawn); every other part is byte-identical. Playwright on the real page, no page errors (the one console 404 is the pre-existing local catalogue.json fallback, identical on base): Pico via share link — chart prints 41/42/43 over SWCLK/GND/SWDIO, all 43 editor number cells are static .pinNumVal spans with the true numbers, no pinNumInput exists; the legacy NUMTEST link opens with no A5, pins printing 2 and 4, editor cells showing 2 and 4.

## Chart image drag removed: the image moves only through the Move fields (2026-12-24, Mingjie 09:03)
- ASK (verbatim): "The image is movable by hand or mouse in the pinout chart, remove this feature."
- CHANGE: the `#chart` pointerdown drag on the chart image (`[data-ic-image]`, one handler covering both the IMG-package photo and the IC-package overlay, since render.js emits that attribute for both modes) is deleted from js/editor/image.js. The handler was the only chart-drag affordance tied to the image: no drag cursor was ever styled on the image element, and nothing else reads it. Position is now set only through the Image section's Move X/Y fields (and Centre), exactly as before; the drag's side effect (switching Fit to Custom on grab) goes with it. Wheel-over-photo scale stays — it is a zoom, not a move, and still enters Custom via customEntryPatch like the segmented control. This supersedes the "drag on the photo = coarse move" half of the 2026-12-22 precise-image-controls entry; its Move-fields half stands.
- VERIFIED: check.sh green (the Custom-entry source guard re-pinned from "(seg control, drag, wheel)" to "(seg control, wheel)", plus a new absence guard pinning that no `$("chart")` pointerdown handler exists). Render sweep byte-identical (the change is editor-only; render.js untouched). Playwright on the real page: drag attempts across the Pico photo and the LM358 overlay change nothing (offsets, state, share link identical before/after); the Move X/Y fields still move both images exactly as on the base build.

## Canvas composition: every composed row is a content width (2026-12-24, Mingjie 08:43)
- ASK (verbatim): "Canvas width still has problem in some combinations, check each one and fix." Two iOS screenshots of a 74HC00 as a 1x8 header in the narrow single-band view: the spec line "Quad 2-input NAND / 2-6V / 4 gates" painted OVER the footprint at bottom-left, and the centred title collided with the Pinout Atlas brand mark at top-left. The round-2 Finding 5 fix (spec factor 0.60) had sized the spec itself; what remained broken was the COMPOSITION — canvas width and footer layout were not derived from everything that has to fit (title + brand, chart, footprint, spec, legend) in the narrow combinations.
- CATALOGUE BEFORE FIXING (combination sweep in a real browser: 18 library parts + 4 header states x orientation steps x side selections x footprint/spec/legend/numbers toggles; 3,504 + 4,240 combos, 1,604 + 1,872 distinct renders; every painted element's bbox vs the crop plus the five composed overlaps): 28,213 out-of-canvas elements, all on the three image parts (ESP32 14,507 / Pico 9,394 / Arduino 4,312); 16 brand-title overlaps on CH32V003F4P6 No Remapping; on the header states, brand-title overlaps up to 85x13 (the screenshot states: 78x13 and 85x13), the spec up to 74 past the crop edge and across the footprint, and pin blocks up to 60 past the crop. Five root causes, one per class:
- (A) EDGE-ANCHORED T/B BAND REACH NOT IN contentHalf: a fanned top/bottom band on an image part starts at the body's left edge and runs right for its layout length (Arduino with only Top selected: all 43 pins in one band, length ~4,700 against a 1,726-wide area). The canvas-widening branch that was supposed to cover this shifts the whole canvas symmetrically — the band's origin moves by the same amount as the content edge, so the overage NEVER closes (it fired 88 times across the sweep space, always on image parts, overage up to 2,673, and changed nothing). The reach is now a content width like every other: contentHalf >= len - pkgW/2 (bottom band: len - epSlotB - pkgW/2, and pkgW/2 + epSlotB on the left). Centred (QFN) bands keep the widening branch — symmetry works there.
- (B) ONE-SIDED COLLAPSE SHRANK THE CONTENT BOX: the collapse averaged the populated and empty half-extents into contentHalf, assuming the populated band's blocks move toward the centre with the translation — they do not (the translation is rigid; the blocks' extent from the centre is invariant), so the blocks sat (extentFull - extentEmpty)/2 - 7 past the content edge (1x8 header: 110 past the content edge, 60 past the crop; the Pico {right}-only crop exceptions from round 2 were this class). The collapse no longer touches contentHalf; the cropFlush crop below is what cuts the empty side, and the body still packs flush (the pinned packing test is unchanged and green).
- (C) BRAND FLOOR NOT IN contentHalf: the wordmark shrinks to the width beside the title but never below fs 12, so the content must hold title + 48 gap + brandWidth(12). It now does, in both alignments (centred: titleW/2 + 48 + brandWidth(12); left-aligned title: (titleW + 48 + brandWidth(12))/2). CH32V003F4P6 No Remapping (25-char name, narrow pinout) was the failing case: brandAvail negative, overlap up to 42.
- (D) FLUSH HEADER ROW: in one-sided (cropFlush) layouts the brand's bound sits on the CROP edge and the title centres on the crop, so the brand term takes the flush form — solving brandAvail >= brandWidth(12) for contentHalf per bound (centred, empty side left: titleW + 144 + 2*brandWidth(12) - pkgW/2 - 2*sideMargin; centred, empty side right: titleW + 96 + 2*brandWidth(12) - pkgW/2; left-aligned title with the empty side right: titleW + pkgW/2 - sideMargin + 72 + brandWidth(12); left-aligned with the empty side left keeps the content-edge bound, covered by (C)). The growth lands in the content on the populated side — the body still packs flush against the empty side's crop edge.
- (E) FLUSH FOOTER ROW: a footer row's width is the SUM of its elements + gaps (footprint + 40 + the legend/spec block beside it, plus both side margins), and the packed crop did not guarantee it — in screenshot 1 the beside area was 391 wide for a 756-wide spec, so the spec painted across the footprint and past the crop. In flush layouts the crop now grows on the empty side until the row fits, iterating because the auto footprint width (cropW/6) grows with the crop. Non-flush layouts needed no change: specContentNeed and maxFootW already guarantee the beside width there.
- RULE (the composition law this bundle establishes): canvas width = the widest composed row on the page. Every composed row — pinout bands (L/R via pinoutHalf, T/B via the reach term), header (title + subtitle via titleHalf; title + 48 + floor brand via the brand terms), footer (footprint + spec via specContentNeed; the flush crop growth for the packed layouts) — enters the width computation as a term, never as a post-hoc clamp or a symmetric shift that cannot close the gap it targets.
- VERIFIED: check.sh 129/129 on the shipped tree (new regression test sweeps the representative combinations — both screenshot states, the three image parts x {top, bottom, top+bottom, left, right}, F4P6 No Remapping, turned LM358, STM32 control — asserting title/brand gap, footprint and beside area inside the crop, spec inside its area, L/R chips and T/B number circles inside the crop; it fails on the base tree at the Arduino {top} circle and passes here). Browser sweep after the fix: 0 failure signatures across all 3,476 distinct renders (was 28,213 out-of-canvas + 132 composed overlaps in the same space). Render corpus diff vs base (19,520 renders): 3,512 changed, confined to the broken classes — the three image parts (T/B fanout + one-sided selections), CH32V003F4P6 No Remapping (brand), and one-sided/narrow header states; every other render byte-identical, STM32 default included. Playwright on the real page: both screenshot states render with the brand clear of the title and the spec fully beside the footprint; the STM32 default is unchanged. Observed but NOT fixed here (outside the composed-row classes): at a small footprint size the footprint's own dimension labels crowd each other inside the footprint drawing, and a turned header's silk text is sized from the stored silk rotation rather than the effective angle (it can exceed the turned body, though it stays in-canvas and clears the title) — both pre-existing on the base tree, flagged for Mingjie.
- SECOND PASS (2026-12-24, Mingjie 09:38: "Canvas not completely fixed" — screenshot: LM358 on a 1x8 header, footprint + legend + spec all on, the spec line "Dual operational amplifier / 3-32V / DI…" clipped at the crop's right edge): the screenshot state was reproduced and measured on both builds. On the tree-reverted build (the `5e31627` revert above; live at 09:38) it overflows exactly as shown — beside area 467 wide for the 907-wide spec, the centred spec box [1195, 2103] against a crop ending at 1933 in the renderer's width model (170 past; 83 past in measured Chromium ink). On the restored tree (the P0 union) the same state fits: the (E) growth sizes the beside area to the spec exactly ([976, 1883] inside crop [677, 1933]). No render.js change was needed — the escape was the missing (E) term, not a new path: without it the beside area never inherits the spec's width in ANY footer arrangement, and a centred spec wider than its area crosses the crop. The second pass therefore closes the first sweep's two blind spots instead of patching an arrangement: (1) its header states all carried 74HC00's 34-char spec — no state combined a long spec with the narrow flush body (LM358's spec is 42 chars; the CH32-class long specs sit on wide quads, which is why they never fired); (2) it never varied the footer arrangement — every library file stores legendPos centre / footPos left, so legend-left, legend-right and footprint-right were unexercised. Re-sweep on the restored tree with the arrangements enumerated (browser: the original tiers plus LM358-HDR1x8/HDR2x8 bases, legendPos x footPos x footprint/spec/legend toggles, a user-raised specFs, and every chart theme on the footer-sensitive classes; 5,240 + 632 + 125 combos): 0 failure signatures. The gate regression test now also pins the 09:38 state and its arrangement variants (legend left/right, footprint right, both, no-legend, no-footprint, specFs 90). Observed, not fixed (out of class, pre-existing): the Breadboard theme's +/− rail labels are emitted at y=20 with font-size 24, so the text LINE box reaches y=-2 while the glyph ink stays inside the canvas — a measurement-model artifact of the decor, identical on every part.

## Pinout block layout: label rail on the left, toggles in two columns, full labels (2026-12-24, Mingjie 09:18)
- ASK (verbatim, replying to the pinout-block-layout prototype): "Move pinout label to left, vertically center. Toggles in the toe on right, the labels should be clear, eg show pin band/numbers, keep body ratio." Read here: "toe" = TWO — the toggles sit in two columns on the right. This supersedes the prototype's arrangements (label on top, grid below) and the mirrored-bar placement of the Pin Numbers entry above (Numbers at the left edge, Bands at the right, short caps). Package / Legend / Spec toggles stay in their own sections, untouched — per his 09:07 correction, nothing is gathered into the Pinout block.
- CHANGE (Layout diagram, #pinoutSec only): the block is a flex row — the "Pinout" label is a left rail, vertically centred against the block's rows (align-items:center), and the block's own switches live in a `.pinTogs` grid (two 1fr columns) on the right. The switches leave the absolute bar placement of the other Layout blocks: static flex items in their cells, label on the left, switch at the cell's right edge, so the two switch columns align. Same button.tog construction, same data-show wiring (SHOW_TOGGLES) and sync (syncLayoutChart); only placement and label wording change. Labels are the full forms: "Show Numbers", "Show Pin Bands" (cap spans become .capTxt; the old .cap construction and the pinNums mirror rules are removed — the two Pinout caps were .cap's only consumers). Narrow panels hide the new labels exactly as they hid the old caps; the switches stay.
- KEEP RATIO READINESS: the Keep Ratio toggle had not landed when this shipped, so the grid carries the two shipped toggles in one row and the third cell is structural, not coded: a probe toggle captioned "Keep Body Ratio" drops into row 2, column 1 with its switch aligned to column 1's and no truncation (89/89 px). When the ratio bundle lands it appends its button.tog (capTxt "Keep Body Ratio", per his wording above) as the grid's third child — no layout change needed.
- VERIFIED: check.sh 130/130 on the final union tree (the one-toggle test re-pinned to the new markup, full labels, the grid rules, and the removal of the mirror/.cap rules; the canvas and image-rotation regression tests both pass on the merged render.js). Playwright on the real page, no page errors: block at its real 386 px width measures 26 px tall (the old bar's height); label centre = block centre exactly (Δ 0.00 px); both captions at full width (Show Numbers 83/83, Show Pin Bands 86/86; block scrollWidth = clientWidth); click sequence for all five Layout switches (aria-checked + chart hash, off and on) identical to base and restoring exactly; editor-DOM snapshot identical to base outside #pinoutSec; render sweep 504/504 byte-identical (the change is editor chrome only; render.js untouched).
- PUSH RACE + REPAIR: the bundle was first staged on the stale `2a9ab11`, ported onto the union-repaired `3d25e3c` and pushed as `5e31627` — but the canvas bundle's `ad77876` landed between this bundle's guard fetch and its push, so `5e31627` was parented on `ad77876` while carrying the `3d25e3c` tree, silently reverting the canvas fix (the `a61c741` pattern, caught by the post-push tree verification). The first repair (canvas tree + this bundle's five files) then lost a second race: the image-rotation bundle `f2b94bb` landed during its upload (422). This entry ships in the final union, built on `f2b94bb`: js/render.js three-way merged (canvas composition + bodyBot anchor, clean merge), tests/render.mjs carrying both appended tests, decisions entries in landing order (Canvas, this entry, Image rotation); the gate re-ran green on the union tree and the pushed tree was verified file-for-file against it.

## Image rotation: the bottom band hangs from the one body bottom (2026-12-24, Mingjie 09:05)
- REPORT (verbatim): "Image package rotate, the pins are not rotating as other packages, fix it, also there are duplicate eps after rotation." His screenshot (ESP32-WROOM-32 at orient step 0): the photo had turned, but the bottom band cut across the left band's last row — pin 38's row stuck out mid-left under the band and its number landed inside the EP's (Pin 0's) column, reading as a stray band and a second EP.
- ROOT CAUSE: band membership was never wrong — for all three image boards (ESP32, Pico, Arduino) at every step, the drawn bands equal chartBands' rotated assignment exactly. The geometry disagreed with itself: every package hangs its bottom band from the stack-driven body bottom (pkgBot), but the image path substituted the AREA bottom (pkgTop + imgAreaH) at the three anchor sites — drawBandTB's edge, the pinout-bottom computation, and the EP fallback connector. At a turned pose the rotated side stack runs past the transposed area (measured stack bottom minus area bottom: ESP32 step 0 +406, step 2 +1,419; Pico step 0 +969, step 2 +1,221), so the band anchored at the area bottom crossed the stack's trailing rows, and the crossed row's number glyph landed in the bottom band's first column. The classic pose never showed it: there the area is the taller of the two, so the substituted anchor coincided with the correct one.
- FIX: one shared anchor — `bodyBot()` in render.js: the stack-driven body bottom, extended for image parts to the area bottom when the board runs past the stacks (the max of the two), read live so the band-geometry shifts (top-band reserve, QFN grow) apply as they do to pkgBot. All three anchor sites read it; no image-specific band anchor remains, and the band now sits below BOTH the stacks and the area, exactly like any other package's. The model (chartBands), the codec and the editor are untouched.
- VERIFIED: check.sh 129/129 (new test pins the anchor's source shape, per-step drawn band sequences == chartBands for ESP32/Pico/Arduino, exactly one Pin 0 glyph at every step with the centred fallback suppressed under a populated bottom band, and the bottom band's edge at/below every side stack; the test fails on the pre-fix tree). Byte-identity sweep vs base `3d25e3c` (204 states: 18 parts × steps × shown/hidden — render + package preview + JSON): exactly 10 render diffs, all intended — ESP32 steps 0/2/3 and Pico steps 0/2, shown + hidden (step 3 is the EP fallback connector starting at the shared body bottom); every classic pose and every non-image render byte-identical, previews and JSON identical everywhere; Arduino unchanged at every step (its rotated assignment never produces a T/B band, so no anchor site fires). Playwright on the real page, no page errors (the one console 404 per server is the pre-existing local catalogue.json fallback, identical on base): ESP32 through the Library browser — the classic-pose chart is byte-identical to the pre-fix build, steps 0/2/3 change only on the fixed build, and the step-0 chart shows pin 38 at its own stack's bottom with Pin 0 heading a clean bottom band below the stacks.

## Pin-number value unboxed: plain text, not a pill (2026-12-24, Mingjie 09:34)
- ASK (verbatim): "remove the circle around the PIN number; the user may think it's editable."
- CHANGE (css/style.css only): the Pins editor's number cell (.pinNumVal, a static span since the pin-number customization removal) kept the old input's pill — 1px border, 11px radius, card background. All three are removed (with the inert padding:0); the number is now plain bold mono text. The 34x22 box, inline-flex centring and the 20px line box are unchanged, so the number column's width, every row's height and all block alignment are exactly as before. The chart's circled pin numbers are a different, intended construction and are untouched.
- VERIFIED: check.sh green (the line-height test's rationale re-worded to the unboxed cell; a new assertion pins that the .pinNumVal rule carries no border/background). Playwright on the real page: pin rows show the number as plain text with no pill; number-column x-position, row heights and block alignment measured identical to the pre-fix build; render sweep byte-identical (editor CSS only, render.js untouched).

## Keep Ratio: the true-L×W body is a Layout → Pinout option, default on (2026-12-24, Mingjie 08:56)
- RULING (verbatim): "True-L×W verdict - In layout -> pinout, as an option for keeping the ratio, by default true. For library components not for it, disable the option." This ships the true-body evaluation (mockups/true-body-eval) as that option; the Layout Pinout block itself is NOT redesigned (his separate multi-row question about that block is still open — a screenshot of the block with the new switch accompanies the ship report).
- THE OPTION: a `button.tog` switch in the Layout diagram's Pinout block, appended as the third child of the block's `.pinTogs` grid exactly as the Pinout block layout entry (09:18) prepared for it — capTxt "Keep Body Ratio" (his wording in that ruling: "show pin band/numbers, keep body ratio"), same construction and wiring as its grid siblings (Show Numbers / Show Pin Bands). State field `state.keepRatio`, a display setting like pin numbers: JSON `display.keepRatio` (always emitted by the writer), codec slot 27 (written only when OFF, as 1; absent = the default ON, so legacy links and files without the field load with the ratio applied). Default ON.
- ON = the evaluation's construction, unchanged: one mm scale k = row pitch ÷ pitch mm; body = the true Length × Width rectangle centred on the pin-stack box (the chart grows symmetrically when it is taller); pin anchors = physical slots, the whole pin field centred on each body side, gaps at true size; EP unchanged; diamond poses = the same rectangle rotated (bounding (W + L) × k / √2). OFF = the stack-built body, byte-identical to before this bundle.
- DISABLED WHERE IT CANNOT APPLY — one data-driven verdict, `ratioCapable(pkg, pins)` in js/model.js: false when any pin with n ≠ 0 stacks over multiple rows (the remapping class), false for Image packages (the body is the photo area, already exact). The Layout switch renders disabled from this verdict (Layout sync), canonicalizeState coerces a stored ON to OFF for such a part at load, the renderer's gate reads the same helper, and the codec omits slot 27 for such parts (the OFF is derivable at decode, so their links keep their earlier length). Library verdicts: capable — 74HC00, 74HC595, CH32V003F4P6 No Remapping, CH552/4E, CH552/4G, CH552/4T, CH591F, CH592F, LM358, LM393, NE555, Raspberry Pi GPIO, STM32F103C8T6; incapable — CH32V003F4P6 and CH32V003J4M6 (multi-row pins), Arduino Uno, ESP32-WROOM-32, Raspberry Pi Pico (Image). All 18 library files are re-canonicalized; each gains exactly the `display.keepRatio` line (false for the five incapable parts).
- VERIFIED: check.sh 131/131 on the shipped tree (ported onto main f2b94bb after the canvas-composition, side-capability, pin-number-removal, image-drag, Pinout-block-layout and image-rotation bundles landed; two new tests pin the default, the coercion, the JSON + slot-27 round-trips, the per-part verdicts incl. data-driven flips, and the ON/OFF body geometry — STM32 1140 → 1176, CH592F 666 → 840 square / 1188 diamond bounding, RECT-32 656 square → 1176 × 840, DIP-8 208 × 320 → 210 × 324 — plus F4P6/Pico renders identical with the field on or off at every step; the evaluation's 11 old-geometry tests re-pinned: fanout straights and the Fit-45 reference to the true geometry, the stack-arithmetic fixtures — gap shifts, band-row helpers, the Pin 0 exact-integer chain, one-sided header strip — pinned to the stack body via keepRatio: false, the LM358 wire tolerance to the measured 2.03 refit residual, the .tog count 5 → 6). OFF byte-identity sweep vs f2b94bb: 594/594 (18 parts × 8 steps × shown/hidden × both views + package previews). ON spot-checks vs the evaluation: STM32 classic body 1140 → 1176 with total leader length unchanged, diamond mean leader 414 → 495 and CH592F 290 → 386 class-for-class, corpus leader crossings 2 → 0. Playwright on the real page, no page errors: the switch sits in the Pinout block's toggle grid as its third cell ("Keep Body Ratio") and defaults ON; STM32 flips 1176 → 1140 → 1176; CH32V003F4P6 shows it disabled (attribute + 0.45 opacity) with the chart unchanged by a click; Pico likewise disabled; a legacy link minted with the pre-bundle codec loads with the ratio applied (1176).



## Mobile bundle: ears merge into the popup, keyboard-aware popups, menu overlay top-right + the inert menu button (2026-12-24, Mingjie 09:02 + 09:14/09:15)
- ITEM 1 — EARS (09:02, verbatim: "On mobile view, the func set and func blocks still show action ears, hide them and merge all actions to popup."). The ears are the `.blkZone` overlays from `attachBlockInteraction`: the function-block strip zones (left duplicate, right remove), the badge Mickey ears, the set-chip strip zones, and the newline chip's hand-rolled join ear. On phone (one shared signal, `phoneView()` in the popup shell: the visual viewport is <=600px wide, the app's existing breakpoint) a single CSS rule hides every `.blkZone`, and the positional click zones collapse to "center" in `zoneOf`, so a phone tap anywhere on a block is an edit tap — no invisible duplicate/remove area survives under the hidden ear. Every ear action is reachable from the one popup: block and badge duplicate/remove were already the block popup's Duplicate/Delete; the set popup GAINS the ear's Duplicate on phone only (same "X copy" naming and splice-after as the ear; the desktop set popup is byte-unchanged); the newline ear's Join — the only join path — moves to a tap on the newline chip itself, which opens the popup shell with the one "Join next row" action (desktop chip body stays inert). Dragging is untouched (a drag still starts from any point of the block). Nothing else about the desktop editor changes.
- ITEM 2 — POPUP ABOVE THE KEYBOARD (09:02, verbatim: "The popup on mobile should be vertically in the upper part when the keyboard shows"). `positionPopup` already computes against the VisualViewport; it now also detects the open keyboard as `innerHeight - visualViewport.height > 120` and, while it is open, anchors the popup to the TOP of the visible region (top = offsetTop + 8) instead of centring; the height cap already bounds it to the visible region. The shell listens to `visualViewport` resize + scroll while a popup is open and re-runs `positionPopup`, so the popup rides the keyboard opening/closing live and re-centres when it closes. Keyboard closed and desktop: positioning byte-identical.
- ITEM 3 — MENU OVERLAY (09:02, verbatim: "Show menu overlay on top right below nav bar"; 09:14/09:15 sharpened: "I can't select menu even in your link showing 358" / "Tapping the menu button does nothing"). PLACEMENT: the nav menu was screen-centred on phone by the shell's <=600px centring; `positionPopup` now special-cases the nav menu (`_menuKey === "navMenu"`) inside that branch — top = the live anchor's bottom + its gap (6), left clamped so its right edge meets the button's right edge: top-right, directly below the nav bar. INERT BUTTON, root cause as far as the evidence reaches: on the current main the button is hit-testable at every point of its rect, carries exactly its one click listener, and a touch tap opens the menu in Chromium emulation (full pointer/touch/mouse/click sequence recorded) — no covering element, no wiring error, no JS error. What iOS Safari gates is the tap's synthesized CLICK (its hover / double-tap-zoom tap handling); the button listened to click alone. FIX: the toggle now ALSO fires on touch/pen `pointerup` — pointer events are dispatched straight from the touch, ahead of any click gating — deduped by a 300ms stamp so the click that still follows a touch cannot toggle straight back, and the button carries `touch-action: manipulation` in the <=600px block so its tap is not held for double-tap zoom. Mouse keeps the click path alone; desktop behaviour is unchanged. (WebKit could not be run here to reproduce the iOS failure directly — the fix removes the whole gated-click class rather than one guessed sub-cause, and Mingjie's phone is the confirming test.)
- VERIFIED: check.sh 131/131 (two new tests pin the phone gating, the keyboard anchor, the nav-menu branch and the pointerup toggle at source level; two older pins updated where Mingjie's instructions override them — the `_menuKey` read count and the strict-centring assertion). Render sweep vs the port base: 1,680 lines byte-identical. Playwright desktop editor differential (25 scripted steps): identical, no page errors. Playwright iPhone-class touch suite (27 checks), all passed: base tree shows 26 ear zones on phone, the shipped tree shows 0 of 360 (CH32V003F4P6 Pins) and 0 of 24 (set chips); a touch pointerup alone opens and closes the menu; the menu's rect is top = button bottom + 6, right edges aligned, not centred; tapping Library inside the menu opens the Library popup and a part loads; the set popup hosts Duplicate (phone) + Delete and Duplicate clones the set; a badge tap and a block left-edge tap open the block popup (edge tap does NOT duplicate); with the visual viewport shrunk 374px (keyboard) the open popup moves from centred (top 303) to top 8, fully inside the visible region, and re-centres when the keyboard closes; the newline chip tap opens the Join popup and Join merges the rows (8 -> 7). Desktop spot-checks: strip ears still show on hover; the desktop set popup has NO Duplicate. Ported five times as main moved under parallel bundles (3dd53d3 -> 3d25e3c -> 5e31627 -> f2b94bb -> 2d2eb6e); the final tree changes exactly 8 files vs 2d2eb6e (js/app.js, js/editor/popups.js, js/editor/blockint.js, js/editor/pins.js, js/editor/sets.js, css/style.css, tests/editor.mjs) plus this entry.

## P0 regression repair: stale-tree reverts restored by union; boot face is a loading state (2026-12-24, Mingjie 09:12)
- REPORT (verbatim): "Website show every field blank now" — from his iPhone: every field empty, the package chip reading "SOP-16 · 16 pins", the chart blank, permanently. A same-morning desktop check showed the settled site populating fine (LM358 within seconds) but flashing that same blank face first.
- ROOT CAUSE (proven by reproduction, not inference): the pin-number-removal push `a61c741` was built on a stale `3dd53d3` tree and silently reverted the side-capability fix `325fd16` shipped three minutes earlier — removing the exports `sideCapability` (model.js) and `correctSidesSelection`/`rederiveSides` (format.js) that the previous deploy's modules import. The tree itself stayed self-consistent (check.sh green), but any client holding a MIX of the two deploys' cached modules — exactly what a phone loading through the morning's four-pushes-in-~15-minutes churn would hold — hit a module-graph link error ("The requested module '../format.js' does not provide an export named 'rederiveSides'", and the twin via app.js/model.js: both reproduced in Playwright hybrid trees), after which NO JavaScript runs and the static HTML face (empty fields, placeholder chip, blank chart) persists forever. A coherent cache (desktop) never sees it. The union repair `3d25e3c` restored the capability code alongside the removal.
- SECOND REVERT, SAME MORNING: the Pinout-block push `5e31627` was likewise built on `3d25e3c` and landed three minutes after the canvas-composition fix `ad77876`, silently reverting it (render.js / render.mjs / the canvas decisions entry all back to their `3d25e3c` blobs — verified by blob SHA). The image-rotation push `f2b94bb` then landed on the same reverted base (its own render.js changes intact, canvas still missing). THIS push is the full union, built on `f2b94bb` and carried forward onto `5b05a3e`: the canvas bundle's render.js/render.mjs changes three-way-merged with the image-rotation bundle's (disjoint regions; both regression tests kept), and all decisions entries kept in landing order.
- BOOT FACE: the initial face is now a loading state, not a blank part: index.html boots with `body.booting` and a "Loading…" note over the chart area; CSS hides the panel/chart until the startup `load()` removes the class. A healthy load never presents empty fields + a placeholder part while modules/init are in flight; a dead graph now honestly reads as loading.
- GUARDS: check.sh gains a tripwire test pinning the capability exports' presence and the boot wiring (a silent export removal trips the gate in the common case). The structural guard remains the push-time rule, restated in HANDOVER: fetch + diff the staged tree against fresh main back-to-back with the push, and verify the pushed TREE (blob-level) — a bundle built on a stale tree can be internally green while reverting the previous bundle; this morning it happened twice.
- VERIFIED: check.sh green on the union tree (canvas regression test, Pinout-block tests, side-capability tests and the P0 guard all present). Playwright (22/22 checks): the tree populates under slow-network + 4× CPU throttling (face = Loading… until populated, never blank fields; ~16 s under the heavy throttle) and at an iPhone viewport (Chromium engine — the VM's WebKit minibrowser lacks its system libraries; the behaviour under test is engine-independent ES-module/init semantics), zero page errors; stale-`325fd16`-module mixes against the fixed tree (package.js / app.js / model.js / format.js, one at a time) all populate with zero errors; Pico share link prints 41/42/43 in editor cells and chart; legacy slot-14 NUMTEST link prints true numbers (no "A5"); block popup opens.

## Pico bottom anchors: the debug group carries its leading gap (2026-12-24, Mingjie 09:28)
- ASK (verbatim): "Pico bottom pins are not pointing to the right places." The Pico's bottom side is a centred 3-pad debug group (SWCLK / GND / SWDIO at 7.96 / 10.50 / 13.04 mm from the board's left edge — the datasheet group, centred on the 21 mm edge), but the chart's bottom band anchored the run at the edge's origin, so all three leaders landed ~6.7 mm left of their pads (measured on the rendered chart against the photo: -6.64 / -6.68 / -6.68 mm).
- ROOT CAUSE (data, not renderer): an image side's run is anchored by its first pin's leading gap — the one anchor mechanism every side uses (the ESP32's pins 1 / 15 / 38 carry theirs; its bottom band was aligned to within 0.046 mm by pin 15's gap in c702433). The Pico library file carried NO gap on pin 41: its L/R columns span the full edge and need none, but the bottom debug group starts 6.69 mm in from the corner. layoutBand steps the band at the true pitch from wherever the leading gap puts the first pin — no respacing anywhere; the anchor was simply absent.
- FIX: the Pico library file gains pin 41's leading gap {rows: 2, mm: 1.61} (2 pitches + 1.61 mm = the 6.69 mm group offset), written through the app's own canonicalize -> toJsonV1 pipeline so the file stays byte-canonical (raw diff vs the old file = exactly the gap). No code changes: the gap is consumed by the same effGap/layoutBand path as every other side's anchor, at every orientation step, and shows in the editor as pin 41's gap card, exactly like the ESP32's pin 15.
- VERIFIED: leaders at the default pose land at 7.96 / 10.50 / 13.04 mm against the photo's measured pad centres (190.0 / 252.0 / 312.75 px, gold-arm midpoints) — deviations +0.042 / -0.002 / +0.007 mm (tolerance 0.1 mm; was -6.64 / -6.68 / -6.68). L/R landings re-measured against the photo and unchanged (the Pico diff is only the three bottom entries shifting along their band). Sweep vs base (1,680 lines): changes confined to the Pico (its JSON/link/editor-band dumps + bottom-band geometry at every step); all 17 other parts byte-identical. check.sh 130/130 (new regression test pins pin 41's gap, the ESP32 control, and the rendered leader positions). Playwright on the real page (share link, both trees, no page errors): the 41/42/43 circles and blocks move from the board's left corner to under the three gold debug pads. NOTE: at rotated steps the Pico's bands still follow the pre-unification image assignment — that is the image-rotation coherence bundle in flight (Mingjie 09:05), not this fix; the gap is a per-pin anchor in the unified model and travels with pin 41 into whatever band the unified construction assigns it.

## Side toggles completed: disabled reads disabled, and the click handler enforces the capability decision (2026-12-24, Mingjie 09:32)
- REPORT (verbatim): "Sides-control capability fix - I can still click T and B for a DIP."
- WHAT WAS ACTUALLY TRUE (verified before changing anything): on the shipped tree — and on the live Pages build, byte-compared file by file — a DIP's T/B could NOT be selected. There is exactly one side-toggle surface (the #sideSel pad); its buttons carry a real `disabled` property driven by `sideCapability`; Playwright mouse clicks and touch taps (desktop + phone viewports, LM358 DIP-8 and 74HC00 DIP-14, all four orientations) dispatch no click event at all and change no state; the Custom DIP resolves to the same capability; even the pre-fix `3dd53d3` code the revert-window builds carried disabled a DIP's T/B. The controls still behaved: ESP32's free sides toggle, the HDR-1x8 pick moves, its T/B inert. What WAS broken: the disable was invisible. `.sideEdge` had no `:disabled` styling — every other disabled control in the stylesheet dims to .35–.45 opacity, these stayed at full opacity — and `.sideEdge:hover` painted even disabled buttons accent (measured on the live build: the disabled T lights up rgb(30,155,240) on hover). On touch, where no cursor exists, a disabled-off side was pixel-identical to an enabled-off side: the buttons presented as pressable, which is what the report describes.
- CHANGE: (1) css/style.css — `.sideEdge:disabled{opacity:.4;cursor:not-allowed}` (the stylesheet's own disabled convention) and the hover rule gated to `:not(:disabled)`, so disabled toggles read as disabled and never light up. (2) js/app.js — the pressable decision is one exported helper, `sideToggleEnabled(pkg, state, key)` (pressable ⇔ the capability model says "free" and the family is not diamond — truth-table-identical to the disabled expression it replaces); `syncSidesRow` paints `disabled` from it and the `#sideSel` click handler now refuses by it as well, so the capability decision is enforced where the click is handled, not only where the toggle is painted.
- VERIFIED: check.sh green including one new test that extracts `sideToggleEnabled` verbatim (the syncCtl extraction pattern) and drives it over the matrix: DIP-8/DIP-14 nothing pressable at 0°/180°, the emptied-side quad case pressable on exactly that side, ESP32/Pico all pressable, HDR-1x8 T/B refused with the pick sides pressable, STM32 all locked, STM32 at 45° refused outright; two source pins re-pinned to the helper form. Playwright on the fixed tree: DIP-8/DIP-14 mouse + touch — no click events, no state change, disabled T/B now compute opacity .4 and hover leaves them un-accented; ESP32 T toggles on/off; HDR-1x8 pick moves both ways, T/B inert; chart hashes identical to the pre-fix build in every state (render.js untouched by this bundle — editor chrome + one handler guard only). Ported across six parallel landings before pushing (the guard fetch caught each move; the five touched files were re-based onto each new head and the gate re-run).
- FOLLOW-UP (2026-12-24, Mingjie 10:10 — "I can still click the bottom for a DIP. Is this still a cache?"): not cache, and not selection either — the disabled Bottom toggle still ANSWERED a press. Screenshot (74HC00 at 90°): T visibly dimmed, but B, held down, wore a "Bottom Side" tooltip and the platform tap highlight, so it felt pressable. Three feedback channels had survived the disable: (1) the custom tooltip — armed by the delegated document `mouseover` in js/editor/popups.js, and a touch tap's synthesized mouseover targets even a disabled button, after which no mouseout follows on touch, so the tip shows at 400 ms and lingers; (2) iOS's default `-webkit-tap-highlight-color` grey (and the long-press callout), which no stylesheet rule suppressed; (3) the global `button:hover{background:var(--btnHover)}` — element+pseudo specificity beats `.sideEdge`'s own background, so a disabled side darkened under the cursor (measured: a held DIP Bottom computes #2a3a48), and touch hover sticks after a tap. FIX, gated on the same `sideToggleEnabled` decision: `syncSidesRow` now strips `data-tip` from any toggle it disables and restores "… Side" on pressable ones (the tip's text is derived from the side key at the same site that paints `disabled`); `.sideEdge:disabled` gains `-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none`; and a hover shield in the codebase's `.rowPick` idiom — `.sideEdge:disabled:not(.on):hover{background:var(--card)}` — keeps the global hover off disabled sides (an ON side's accent fill already outranks the global rule, so the shield excludes it; the global rule itself is untouched, so other disabled buttons app-wide still darken on hover — the same leak, outside this report's scope). Deliberately scoped to the side pad: the tooltip system is global, but the set popup's disabled Delete button carries a deliberate "In use" tip — a blanket disabled-suppression in the shared handler would have killed that, so the gating lives where the disable is painted. Enabled toggles keep their tips and feedback untouched. Verified: check.sh green (new source-pin test); Playwright desktop + phone — press-and-hold on a DIP's disabled B/T shows no `#tip`, no computed-style change, state/readout/chart hash unchanged; an enabled side's tip still appears on hover; the 960c487 click matrix re-run green; renders byte-identical (editor-only change).
## Side selection unification: the selection lives in the part frame, one rotation for every kind (2026-12-24, Mingjie 09:46)
- ASK (verbatim): "Every side should rotate with the package, the sides control should also reflect it. It works well in the 4 sides packages, at least the pins. Unify the logic and fix it." Two screenshots (ESP32-WROOM-32 and Raspberry Pi Pico, both at Orientation step 0): the photo had turned, but the bands landed incoherently (Pico: pins 21-40 in a left band, 1-20 hanging in a bottom band, debug pins 41-43 as a small right-side band) and the Orientation cross + readout still showed the unrotated "Left + Bottom + Right".
- ROOT CAUSE: the side ASSIGNMENT already rotated through one path for every kind (chartBands = rotateSides(physicalBands, k)). What did not rotate was the SELECTION: state.sides is stored in the part's frame, but selSidesOf returned it unturned, and chartBands fanned the turned assignment out under that stale chart-frame selection — a pinned part edge landing on a side the stale selection did not name was fanned diagonally into whatever band the selection did name. Known packages masked it (the locked-on union rebuilds the chart-frame selection from the turned assignment itself, so the fanout was the identity there), and quads were already correct (their bands are a pure rotation at every square step and their selection is all four sides). Only image packages — the one kind allowed to deselect a pinned side — took the fanout with a mismatched frame, and the control, which reads selSidesOf, lit the unrotated sides. One cause, both symptoms.
- THE UNIFICATION (model level, one frame contract): state.sides is PART-frame, stated in the code at defaultSidesOf/selSidesOf. selSidesOf now turns the stored-or-default selection by the orientation step (new rotateSideKeys helper) before the existing two-side clamp and locked-on union, so it returns the effective selection in the CHART frame — the control's cross and readout therefore name the sides where they currently sit, for every package kind, the way the reference packages already behaved. The editor's sides toggle turns a chart-frame pick back by -k before storing, so what is stored stays part-frame and turning the part never rewrites the stored selection. chartBands runs its fanout in the PART frame too (new partSelOf: the same effective selection, unturned, union read on the unturned assignment) and turns the finished bands by k once — fanout included, a turned chart is the classic chart turned; running the fanout on the turned assignment put a fanned block at the head of its band where the classic chart turned carries it to the tail. The Pins editor's part-frame groups and the chart-frame sideOrder4 are untouched, as settled.
- FORMAT CONSEQUENCE (js/format.js): a two-side package's correctable offered pair is now the part-frame pair ["left","right"] at every step — it was the step-dependent chart pair, which rewrote a turned selection to the chart pair on load. Legacy files/links carrying a chart-frame list at a turned step now correct to absence instead of the pair; their charts are identical (the pair is locked on either way) and only the stored selection's frame is normalized.
- VERIFIED: check.sh green on the shipped tree, 138/138 (ported onto main eea358f after the mobile, P0-repair, Pico-anchor and side-toggle bundles landed mid-work; the unification test below and its two format re-pins are part of the count) (new unification test: source guards pinning that selSidesOf turns the selection and the editor turns picks back; for EVERY library part, the numbered bands at any non-diamond step equal the classic-pose bands turned by that step's k, and every pinned chart side is in selSidesOf; synthetic deselection states for Pico and ESP32 turn as one piece, fanout included; two format re-pins for the frame change). Render corpus (18 parts x steps x shown/hidden x chart/preview, 336 renders): changes confined to the three image parts at steps 0/2/3 — every classic pose, every quad render at every step, and every other part byte-identical. Playwright on the real page, no page errors: for ESP32, Pico, LM358 and STM32 at every step the page chart equals the model render and the cross + readout agree with selSidesOf; on the pre-fix build the same script shows the image parts' readout stuck at "Left + Bottom + Right" at every step (the defect) with classic-pose hashes identical to the fixed build. Before/after screenshots of his two states (Pico step 0: 21-40 left + 41-43 right + 1-20 bottom becomes 40-21 top + 43-41 right + 1-20 bottom; ESP32 step 0 likewise one turned piece).
- INTERACTION NOTE: this bundle changes band MEMBERSHIP context for image parts at turned steps only; band GEOMETRY anchors (bodyBot and the Pico debug pins' landing positions) are untouched — the parallel Pico bottom-pins bundle works on the same turned bands' geometry and composes on top.
## Version-stamped module loading: one index.html names one build (2026-12-24, Mingjie 09:36)
- ASK (verbatim): "Add version-stamped module loading so version mixes can't happen." Background: the morning's blank-fields + dead-menu outage was root-caused to cross-version ES-module tearing — `a61c741` deployed from a stale base, and a client holding mixed-version modules (325fd16's importers + a61c741's format.js/model.js) died at LINK time on the missing export `rederiveSides`, killing the whole module graph before any code ran. The bisection found several neighbouring commit pairs equally tear-fatal.
- MECHANISM: index.html carries an import map (generated, marked block before the entry script) mapping every module URL in the graph — all of js/*.js + js/editor/*.js — to "./<path>?v=<stamp>", and the entry script and stylesheet URLs carry the same stamp. The stamp is a content hash (SHA-256, 16 hex) over every module file plus css/style.css, computed by scripts/stamp.mjs. Matching is on the fully resolved URL, so the relative imports between modules ("./data.js", "../app.js", …) are all rewritten to the one stamp — including the editor modules' imports of app.js itself, which therefore stays a single module instance. One index.html can only name one consistent build: a cache either holds a file under the exact stamped URL this build asks for, or the browser fetches it from the current deploy; stale files sit under stale URLs and are never requested. GitHub Pages' fixed cache headers are irrelevant to the guarantee — that is the point of putting the version in the URL.
- SCOPE: library JSON (catalogue.json / library/index.json / part files) is deliberately NOT stamped. JSON tearing cannot kill the page: data loads through fetch + the format's own versioning (JSON v1 canonicalize/migrate, liberal loaders), never through module linking, and a stale part file is a data question, not a graph failure. Images likewise. A browser too old for import maps (pre-2023) ignores the map and loads unstamped exactly as before — the page works, the guarantee just doesn't apply there.
- GATE: `node scripts/stamp.mjs` regenerates (one command, after any js/ or css/style.css change; documented in README's Develop section and the script header). ./scripts/check.sh runs `node scripts/stamp.mjs --check` FIRST and fails on drift; the check also fails if any static import resolves outside the stamped file set or a dynamic import() appears (the map cannot rewrite a computed specifier, so one appearing is a loud failure, not a silent hole). A suite test pins the same invariants (map keys == the module files, every value + the entry + the stylesheet carry the recomputed stamp).
- VERIFIED: check.sh 130/130 (129 + the stamp test); drift demonstrated — a one-line js change without regen fails check.sh (exit 1, "build stamp is stale"), regen restores green. Playwright: the bisect's Mix A (old loading) re-confirmed dead (blank part, no chart, menu inert, "does not provide an export named 'rederiveSides'"); a cache-model tear harness across the same boundary (V1 cache, importer entries evicted, server flipped to a V2 that renames the export) kills the UNSTAMPED build with the identical link error and leaves the STAMPED build fully alive — after the flip every module is requested under the new stamp, so the poisoned V1 entries are never touched; fields populate, chart renders, menu opens, zero page errors. Full pass on the real page: default load (LM358), library switch to NE555, block popup, share-link round-trip — zero page errors; every module request observed carries the stamp (17/17). Render sweep vs the base: 19,520 renders, 0 changed (no js file is touched by this bundle — index.html, scripts/, check.sh, tests, README, decisions only).
- RESTORE (2026-12-24): the bundle above landed as `a19d541` (17:00:41Z, parent `3efe18b`, 63 files, stamp `1c9b168379f91e8e`) and was lost from the tree ~95 seconds later when the side-toggles push `960c487` — parented correctly on `a19d541` but carrying a staged tree ported over heads only as far as `3efe18b` — overwrote it (tree 63 → 62 files; `scripts/stamp.mjs`, the import map, the gate line, this entry, the README note and the suite test all reverted; verified by tree inspection of both commits). `eea358f` inherited the stamp-less tree. Restored unchanged in design; the first restore push was built on `eea358f` while the side-selection unification `9f43623` landed inside its window, so this entry was re-based onto that tree and the stamp recomputed over the unified js in the follow-up repair. Pushes from here use the fast delta pattern (changed blobs only, `base_tree` on the current head, head asserted immediately before the ref update) recorded in the project handover.
## Footer gap after rotation: the footer reads the live pinout bottom (2026-12-24, Mingjie 10:12)
- REPORT (verbatim): "The gap between pinout and legend is not right after rotating." Screenshot: a 74HC00 (DIP-14) at 270° with the legend row (Power / Input / Output) sitting directly against the pinout's bottom row; in the classic pose that gap is a clear, consistent space.
- MEASURED FIRST (every library part x every orientation step; gap = the footer's top minus the pinout's lowest painted element, browser-measured with CTM-corrected boxes): the classic pose's gap is exactly the footerGap (50) for all 18 parts, and every offender sits at step 3 (270°, the half-turn) — CH552/4E -50.0 (the footer a full footerGap INSIDE the pinout; the library's worst case), 74HC00 -6.3, CH32V003F4P6 No Remapping / CH552/4T / Raspberry Pi GPIO 34.0, Raspberry Pi Pico 39.4, LM358 / LM393 / NE555 45.9. Quad parts are clean at all 8 steps; flat steps 0/1/2 are clean.
- ROOT CAUSE (two stale extents, one symptom): (1) inside the four-band layout, three growth blocks raise pinoutBottom for the true-LxW body (the flat half-turn block, the quad ratio block, the diamond containment), but footY was re-derived from pinoutBottom only behind `if (tbLayout.top || tbLayout.bottom)` — and the poses those blocks serve have their bands back on L/R, no T/B band, so the footer kept the PRE-GROWTH stack bottom while the body painted at the grown one (74HC00: stale 785.0 vs live 841.3, a 56.3 shortfall = the growth delta exactly; the classic pose escapes because its ratio block sits outside the band block and recomputes). (2) The Pico: pinoutBottom knows the image AREA bottom, but the Pico's pad-aligned Custom photo pokes 10.7 past the area top in the part frame, and the half-turn lands that overhang 10.6 BELOW the area — the photo is the pinout's lowest painted element there and no extent knew it.
- FIX (one source each, no second formula): the bands4 recompute is unconditional — `footY = pinoutBottom + SP.footerGap` at the same site, reading the same live bottom every turned construction already feeds (the bottom band itself hangs from bodyBot into pinoutBottom). For image parts, the photo's turned bottom joins pinoutBottom: imageEl's placement math is extracted verbatim into `imagePlacement` (imageEl paints from it; output byte-identical), and the layout turns that one placement about the area centre exactly as the chart wrapper (imgElChart) turns the element — cardinal own-rotates transpose the box, a diagonal rotate takes the rotated box's bounds, flips mirror in place. The classic pose cannot move: at the default step the growth is zero and the library photos sit inside their areas.
- VERIFIED: after the fix the sweep reads gap = 50.0 +/- 0.3 for every part x step (the residual is text-box measurement noise, present before). Render corpus (18 parts x steps, 84 renders): exactly 9 change — all step 3, the offender list — and an element-level diff of 74HC00 at 270° shows only the footer group, legend chips, spec line and canvas height moving (+56.3); every classic pose and every quad render is byte-identical. Playwright on the real page (74HC00, Orientation driven through the app's own control): footY at 90°/270°/0°/180° = 841.3 / 841.3 / 1381 / 1381 on the fixed build against 841.3 / 785.0 / 1381 / 1381 before; the 270° chart shows the legend clear of the pinout; zero page errors. check.sh green including the new regression test.
- REGRESSION (the canvas sweep's next blind spot, named): the canvas-composition sweep asserts crop CONTAINMENT — nothing crossed the canvas edge — but never INTERNAL SPACING: nothing asserted the space between the pinout and the footer, so a footer could sit inside the pinout while every crop check passed. tests/render.mjs gains a sweep that measures the gap independently (data-foot-y of the full render minus the painted bottom of the footer-suppressed render, walked by a test-local SVG geometry walker that shares no code with the renderer) for every library part x step: gap == footerGap, gap == the part's classic gap, and gap > 0 (no pinout element crosses into the footer zone), with the three named reports (74HC00, CH552/4E, Pico at 270°) pinned.

## Band centring: bands extend only for symmetry; the pinout centres when the canvas is wider (2026-12-24, Mingjie 10:41 + 11:17)
- THE RULING (Mingjie 10:41, 74HC00 charted on a 1x8 header — pinout pushed off-centre, its one band stretched to the canvas edge): "Extend bands only for symmetry. If the canvas is wider, always place the pinout chart horizontally center." The one-sided ambiguity was put to him with the prototype and ruled 11:17: a one-sided part keeps NO band on the empty side (the prototyped reading; no phantom strip). Prototype first (mockups/band-centring-prototype/, 16 measured before/after renders), approved, then shipped as prototyped.
- R1 (band length): an L/R strip's NATURAL length is its own side's content (the fn0 anchor span + that side's widest line + the standard 7 end padding — the same terms pinoutHalf is built from). Both sides draw the pair max of the two naturals when both sides are populated, so the extension beyond a side's own content is exactly the pair difference (NE555: L keeps 164 = 468 - 304, R keeps 0); a one-sided part draws its own natural only. The T/B bands already followed this rule (lay.ext is the A2 pair max) and are untouched.
- R2 (placement): when the final canvas (the crop) is wider than the pinout group, the group is translated horizontally so its ink centres in the crop — the pinout assembly is mirror-built about W/2, so W += 2s with the anchors += s translates it rigidly (the one-sided-collapse idiom). The ink extent is estimated from the same anchors the painters use (body, the R1 strip or the bare block edge when bands are hidden, the T/B bands' axis extents, the Pin 0 band, an image part's turned photo box via imagePlacement). The title/brand row and the footer row keep their composition — every quantity they read is snapshotted before the shift — and the canvas size never changes. When the pinout is itself the widest row the shift is 0 and the render is byte-identical.
- SUPERSEDED: the canvas-composition entry's cause (B) one-sided collapse and cause (E) flush crop growth AS PLACEMENT RULES (canvas sizing stands — R2 never changes canvas size; what dies is the pinout being dragged/packed by that growth, incl. the 2026-12-23 four-side rollout's flush-packing of one-sided parts: the body no longer packs against the populated side, the group centres), and drawPin's L/R strip construction ("all pin bands same width: longest extent", strips spanning the full content width) — replaced by per-side natural length with pair-max symmetry, i.e. the A2 T/B rule extended to L/R. The one pre-existing test that pinned the flush packing (HDR-1x8 strip flush at margin 50) is re-pinned to the centred margins (186.3 / 212.3).
- NOTEBOOK EXEMPTION (open question): the notebook theme is exempt from R2 — its crop carries a dedicated 250-wide left page margin by design, and whether it should centre in the full crop or in the page area right of the margin is NOT decided. No behaviour is invented for it; the exemption is pinned by test (Pico {right} under notebook keeps its unshifted ~+11.5 offset while the same state centres under signature).
- RESIDUAL OFFSETS (accepted for this ship): the ink extent is an anchor estimate, so a few renders keep a small residual centre offset instead of exactly 0 — the two multi-row CH32 parts (CH32V003F4P6 / CH32V003J4M6) sit at -4 at their flat steps (a multi-row leader overhang the estimate does not model), the ESP32 at +4 at its half-turns, and his header's rotated silk text sits outside the estimate (browser-measured residual 4.2 at the prototype). The regression test pins these measured offsets with their tolerances rather than pretending they are 0; rebuilding the ink measurement was explicitly out of scope for this ship.
- EP SQUEEZE (ship-time must-fix from the prototype report): the R2 block runs BEFORE the EP-squeeze block in renderSVG, on purpose — the squeeze's overlap test compares the footer against the GND band's x-extent, and the band paints at the shifted position, so the test must read the shifted geometry, not the unshifted anchors. Pinned by a fixture whose footprint clears the band only at its shifted position (footY == GND band top on the shipped code; the unshifted reading falls back to the dedicated rows, +118).
- VERIFIED: render corpus vs the pre-fix tree (288 renders: 18 parts x orient 0..7 x numbers shown/hidden) — 220 byte-identical; 44 change by R1 only (LM358, LM393, NE555, 74HC595, CH552/4G at all steps, CH552/4E at 4); 24 by R2 only (Pico, CH32V003F4P6, CH32V003J4M6 — pure translations, shape multisets identical); his HDR-1x8 state changes by both (steps 1/3), steps 0/2 byte-identical; zero canvas overflows; the shipped tree's corpus is hash-identical to the approved prototype's on all 288. check.sh 142/142 including the new band-centring regression test (corpus centre sweep with the pinned residuals, his-state offsets + one-sided strip facts, NE555/LM358 extension measurements, the notebook exemption, the shifted-geometry squeeze fixture, and source pins for the R2-before-squeeze order).
## Dragging tooltip removed: grips carry no tip, and no tip appears during any drag (2026-12-24, Mingjie 12:14)
- REPORT (verbatim): "the dragging tooltip is very annoying, remove it."
- IDENTIFIED (reproduced in Playwright on the pre-fix page): the pin-row grip (⠿) carried data-tip "Drag to reorder, or move to the other side" and the gap-row grips (normal + trailing) carried "Drag to move this gap within its side" — the only instructional data-tips left in the editor, against the recorded tooltip policy (custom #tip = short labels only; guidance lives in the section info-icon help). Hovering a grip for the 400ms arm delay showed the tip, and starting the HTML5 row drag from the grip left it visible for the whole drag (measured: #tip visible with that text while .pinCard.dragging was active). It also lingered after the mouse moved off the grip onto the row's blocks (arm() returned early on a tip-less target without hiding).
- FIX (two parts, one mechanism): (1) the three grip sites in js/editor/pins.js no longer set dataset.tip — the grips keep their aria-labels, so screen readers keep the drag hint and sighted users get no pop-up. (2) In js/editor/popups.js, the tooltip module itself now suppresses tips during any drag: a capture-phase dragstart sets a dragging flag and hides the tip (clearing any armed timer), dragend/drop clears the flag, arm() refuses while the flag is set or while the pointer block drag's body.blockDragging mark is present, and a MutationObserver on body's class hides the tip the moment blockDragging appears (a tip already showing from hovering a truncated set chip dies when its drag activates). No per-drag-site patches: native pin/gap row drags, set/block pointer drags, and any future drag all pass through this one point.
- UNTOUCHED: ordinary hover tooltips when not dragging — nav icons, side toggles, header switches, truncated labels — keep the same arm/show path and 400ms delay (verified live: the nav New button still shows "Start a New Pinout" on hover, and tips resume after dragend).
- VERIFIED: check.sh 143/143 including a new editor-suite test pinning grip-tip absence, the dragstart/dragend suppression, the blockDragging gate, and the surviving hover path (the test fails on the pre-fix tree: 142 passed / 1 failed). Playwright on the real page 10/10: grip has no data-tip (aria-label kept), hovering it 800ms shows nothing, no tip at any sampled point of a grip row drag and the drop commits (pin order [1..8] -> [2,3,1,4..8] in the saved draft), no tip during a set-chip pointer drag (body.blockDragging true) and its drop commits (set order changes), zero page errors. Suppression teeth, synthetic arm-then-dragstart: on the pre-fix build a tip armed by mouseover still shows after dragstart; on the fixed build it never appears, a mouseover during the drag arms nothing, and after dragend hover tips work again.
## Disabled side on an image part: pins omitted (never fanned out), greyed in the editor, EP hangs from the image bottom (2026-12-24, Mingjie 12:06; approved "Ship it as prototyped" 12:20)
- REPORT (verbatim): "In the ESP32-WROOM-32 pinout, if I disable bottom, the bottom pins will be assigned to another side. This may need some improvement. — If a side is disabled, grey out the side and all pins but allow dragging. — After disabled bottom, the EP was not showing at a correct position, and the space below the bottom is not correctly calculated, seems the bottom is calculated as the bottom of left and right bands not the bottom of image."
- MEASURED (prototype, fresh main 9233059): the fanout had a pose split — at the classic pose a deselected Bottom's pins 15–24 were not drawn at all and fell into an unnamed editor "extra" group; at rotated poses fanoutBands reassigned them (270° → Left band, 0° → Top, 180° → Bottom with the other side's pins). The EP hypothesis was confirmed: with Bottom off, the fallback Pin 0 band anchored from bandBottom (the L/R stack bottom only) — band top 1877.7 vs photo bottom 1899.8 (overlap 22.1), EP band 82.2 too high, footer top pulled up 200.2 into the pinout. The same anchor bug existed, milder, at ESP32 270° with Bottom ON.
- RULE (image packages only; known/quad packages untouched): a deselected side's pins are OMITTED from the chart — chartBands bypasses the fanout claimant walk for image parts (both the physical path and the sideOrder4 branch), the stored assignment is kept as data and never drawn. Every side is treated alike. In the Pins editor the deselected pinned side keeps its group: header + pins greyed (.pinInactive on the cards, .sideOff on the header) with the tag "Side disabled — not on chart · drag a pin out to move it" — that tag is a LABEL only (his 12:19/12:20 clarification): there is NO "Move pins to…" action; moving is by dragging only, grips stay live, and a drag-out commit keeps the remaining pins in sideOrder4 as invisible assignment.
- RE-ENABLE RESTORES EXACTLY: the sides toggle in app.js preserves sideOrder4 on image packages (all other packages keep the blanket clear on toggle — the toggle does not change orientation, so the override's chart frame stays valid). Found by Playwright on the real toggle path during this ship: with the blanket clear, re-enabling Bottom silently dropped a pin dragged out of the greyed group (it snapped back to Bottom); the prototype had verified restore at the state level only.
- EP ANCHOR: the fallback Pin 0 band re-anchors to bodyBot() (for an image part, the image bottom when the board runs past the L/R stacks) and the two-band Pin 0 connector starts at bodyBot(). ESP32 bottom-off, measured on the shipped build: connector starts at the photo bottom (1900 vs 1899.8), band top 1960.0, footer gap 49.9 ≈ footerGap 50, canvas height 2571 → 2771.
- VERIFIED: check.sh 144/144 (new regression test: no-fanout at classic + rotated poses for ESP32 and Pico, the sideOrder4 branch keeping the assignment as data, EP band/connector/footer-gap geometry, the toggle-preservation source pin, and the grip-tip absence re-pin). Render sweep vs base bd8e532 (288 renders, default selections): only ESP32 at steps 3 and 7 (the 270° family, the same EP bug with Bottom on) change; the other 284 are byte-identical. Playwright on the real page 21/21 (ESP32 from the Library: toggle Bottom off → geometry + greyed group + tag; drag pin 16 Bottom→Left commits with the rest kept in sideOrder4; re-enable restores Bottom = 0, 15, 17–24 with 16 staying on Left; Pico at step 0 with Bottom deselected → debug pins kept as data in exactly one greyed group; default ESP32 chart byte-identical to the base build's page; zero page errors; grip data-tip absent — the bd8e532 dragging-tooltip removal is intact in the merged pins.js).
## Simplest drag rule: only the dragged item moves; disabled-side gap greyed; "Show Pin Numbers" (2026-12-24, Mingjie 12:35 + 12:36)
- REPORT (verbatim, on the shipped 6d98768 build, ESP32 with Bottom disabled; screenshots showed the Bottom group's Gap row in full colour above the greyed pin 15): "Drag behavior is still buggy, I dragged pin 15 and the gap above it moved too. — Only the one I dragged move. This is a very simple behavior. There shouldn't be any additional logic here. — The gap in the bottom side should be greyed out too." Broadened the same minute: "For dragging behavior anywhere, just use the simplest dragging behavior, no additional logic."
- SUPERSEDED: the Item B drag bundle (2026-12-23: a pin's gap cards travel with it, ordered for the destination display) is removed entirely. dragBundleFor/moveDragBundle are replaced by one moveDragCard: the dragged card alone moves and alone adopts the drop group (all three call sites: card dragover, empty-group drop zone, folded-header drop). A dragged pin leaves its gap cards behind — the gap stays in its original side at its original sequence position, where the commit reads it as the gap of the pin that now follows it; the moved pin lands with no gap attached. A dragged gap moves alone, as before. The basic mechanics are unchanged (grip, live DOM insertion, drop commits, Esc/cancel).
- COMMIT HAZARD FOUND AND FIXED IN THIS BUNDLE: with the bundle gone, a gap card and its owner pin can sit in different groups at commit time, and both drag commits (commitBandDrag, commitRowDrag) captured a group's gap settings inside the same pass that cleared that group's pins — the dragged pin's NEW group was processed first and deleted the gap before the OLD group's pass read it, so the left-behind gap silently vanished (measured in Playwright: mid-drag DOM perfect, post-commit gap gone). Both commits now capture EVERY group's gap settings before clearing any pin's gap fields. No other commit behaviour changes.
- APP-WIDE AUDIT (every editor drag path): pin rows and gap rows (HTML5, above) — had the bundle rider, removed. Function blocks, badges and comment blocks (the pointer block drag, one moveBlock path) — had a subtler rider: moveBlock re-sorted the whole destination row on drop (badges to the front, comment to the end), which could move other blocks; the re-sort is removed (the now-dead sortRow goes with it) — the placeholder already constrains each block to its valid zone, so the dragged block lands exactly where dropped and nothing else in the row is reordered. Function-set chips — already simple: the drop rebuilds the set order from the DOM with only the dragged chip in the placeholder slot (its selectedSet index follows the selected set object, which is selection identity, not an item move); unchanged. Not drag systems: the chart image (drag removed 2026-12-24, Move fields only), OS file drop-in, the splitter.
- DISABLED-SIDE GAP GREYING: gap rows and the trailing gap in a disabled (deselected pinned) group now carry the same .pinInactive treatment as that group's pin rows (the 6d98768 greying covered pin cards and the header only; the gap card between them stayed full-colour). The gap's grip stays live and its fields behave exactly as a greyed pin row's do — the greying is the same class, not a new interactivity.
- LABEL: Layout -> Pinout toggle "Show Numbers" -> "Show Pin Numbers" (Mingjie 12:36), so both Pinout toggles carry the pin qualifier ("Show Pin Bands" already did). Same data-show="pinNums" wiring; no other label changes.
- TESTS RE-PINNED: the gap-row bundle test's cross-side assertion, the item B test's bundle assertion (its sideOrder model content is unchanged), and the side-group folding test's fold-class string (el -> drag) now pin the single-card move; the one-Layout-toggle test pins the new label. New editor-suite test pins: no bundle anywhere, all three call sites on moveDragCard, capture-before-clear in both commits, moveBlock without the re-sort, the set-drag slot rule, and both gap-greying sites.
- VERIFIED: check.sh 145/145 on the staged tree. Playwright on the real page 24/24 + 1 (ESP32 from the Library, Bottom disabled: gap row greyed with the pins, L control un-greyed; drag pin 15 Bottom->Left — L gains only pin 15, B keeps its gap as its first item, now read as pin 16's leading gap {rows:2, mm:0.08}, pin 15 gapless in the draft; re-enable restores B = 0, gap, 16–24 with 15 staying on Left; drag the gap itself — B pin order unchanged, gap alone relocates to before pin 21 with its value intact; within-side drag of pin 18 — removing pin 18 from the before/after sequences leaves every other item identical; function-block drag and set-chip drag each move only the dragged item; label reads "Show Pin Numbers"; zero page errors. LM358 two-band path: within-side drag of pin 2 moves only pin 2). Editor-only bundle: model/render/format untouched, so chart renders are unchanged by construction.
## Section info icon anchored right: the title carries the auto margin (2026-12-24, Mingjie 12:44)
- REPORT (verbatim): "Sometimes the information icon of package section flows left." Screenshot: the Package header with the (i) icon immediately after the title, the chevron alone at the far right.
- MEASURED (Playwright, icon's right edge measured from the summary's right edge; constant = 21 in every healthy state): the ONLY broken state is Package OPEN with a catalogue (non-Custom) part — icon 321.4 from the right on desktop (241.4 on phone), sitting 7px after the title. Package open with the Auto button shown (Custom), every other section open, and every section collapsed all read 21. Root cause: the rightward push lives on .hdrOpts/.hdrSummary (margin-left:auto), Package's .hdrOpts IS #pkgAutoWrap and package.js hides it (display:none) for non-Custom parts, and the icon's own fallback (open summary:not(:has(.hdrOpts))) cannot fire because the element exists in the DOM even while hidden — so in that one state nothing in the header carries an auto margin and the icon stays in flow after the title.
- FIX (one shared CSS rule, all sections): .stepTitle gains margin-right:auto, so the header's free space always lands between the title and the trailing cluster (chip/controls + info icon + chevron) no matter which cluster elements are rendered; the now-redundant :has fallback for .infoBtn is deleted. Chip and header-controls geometry is unchanged — the free space already lived in that same gap in every healthy state (verified: every previously healthy state's measurements are identical before/after, desktop + phone).
- VERIFIED: check.sh 144/144 including a new static pin in the header test (the stepTitle auto margin present, the :has fallback gone). Playwright on the real page: all 7 sections x open/collapsed x Package Auto shown/hidden x desktop/phone — icon 21 from the right in all 32 measured states, zero page errors.

## 2026-12-24 — Auto/Manual removed everywhere; frozen defaults; lead colour off for image parts

Mingjie: "The per-field Auto/Manual toggles — I feel this is useless.
Give image better defaults than auto/manual" (12:51), then (12:57):
"In package section, remove auto and manual toggles everywhere,
give reasonable defaults."

- **The mechanism is gone.** The five per-field `.autoSw`
  [data-auto-key] switches, the Package header's "Auto" (Reset All
  to Auto, #pkgAutoWrap/#cpResetAuto) button, their handlers, the
  CSS, and the `cpAuto` derivation are all removed. A custom
  package's fields are plain manual values at all times.
- **Defaults are applied once** — at seed and at type switch —
  by `cpDefaults(type, pins)` (js/editor/package.js), which
  freezes exactly what the retired Auto derivation would have
  produced at that moment: the CP_FAMILY pitch/lead/bodyW/span,
  bodyL from the row-length formula ((per−1)·pitch + lead +
  2·margin, 0.1-rounded), the quad square rule (bodyL = bodyW =
  max), and the QFP span rule (span = bodyW + 2). Type-switch
  conversion assigns the same defaults for the new shape.
  HDR keeps its own literal seed (unchanged).
- **Consequence (intended):** changing the pin count still
  resizes the pin rows but no longer resizes any body field —
  there is no derivation left to do it. To change the body,
  edit the fields.
- **The retired `pkgCustom.auto` field is accept-and-drop**
  (the pin-`num` precedent): format.js still validates a stored
  list against CUSTOM_AUTO_KEYS, then drops it from the
  canonical state; the codec's slot 7 (the old bitmask) is
  written 0 and decode-validated then dropped, so old links and
  JSON files load unchanged apart from losing the dead field.
  CUSTOM_AUTO_KEYS stays in format.js as the legacy vocabulary
  (its order is the frozen bitmask order). Four library files
  (Arduino Uno, ESP32-WROOM-32, Raspberry Pi Pico, Raspberry Pi
  GPIO HDR) were re-canonicalized through the app pipeline —
  the only change in each is the removal of its stored
  `"auto": [],` line; no geometry moved.
- **Image defaults** (CP_FAMILY.IMG, the single source both the
  seed and the switch read): 16 pins (the default assignment
  splits them 8 Left / 8 Right), pitch 2.54, bodyL 20.32
  (= 8 × 2.54, fitting the 8 pins on each side), bodyW 12.7
  (= 5 × 2.54), span 12.7 (= bodyW, as pkgOf already forces for
  IMG), lead 0. Three validators that required lead > 0 now
  allow lead == 0 for IMG only: format.js, the JSON schema
  (minimum 0, documented), and the codec's decode check.
- **Lead Color is disabled for image packages** (Custom IMG and
  catalogue image parts alike): syncColorZones gates the
  leadColor zone on `pkgOf(state)?.img` — the same signal as the
  image-editability gate — following the zones' disabled idiom.
  The stored colour is kept; image packages draw no leads, so
  rendering is unchanged.
- Tests: re-pinned — packages.mjs (CP_FAMILY deepEqual; the
  LQFP bundle's auto deepEqual/round-trip and markup pins),
  editor.mjs (IMG literals ×2; the five-switches test and the
  cpResetAuto exception now pin ABSENCE), render.mjs (custom
  fields A; the Image bundle's Auto-button block), format.mjs
  ("auto keys" rewritten: legacy vocabulary, accept-and-drop,
  slot 7 written 0, legacy bitmask 31 dropped on decode),
  codec.mjs (round-trip drops auto), library canonical-bytes
  (the four re-canonicalized files). Added: editor.mjs bundle
  test — cpDefaults source pins (seed + switch + formula), the
  seeded IMG shape canonicalizes verbatim with lead 0, the
  8 Left / 8 Right assignment via physicalBands, lead 0
  rejected for SOIC, and the leadOff source pins. Playwright
  18/18 on the real page: no Auto controls in the DOM; DIP seed
  @8 (from LM358) 2.54/0.5/6.35/7.62/10.5; SOIC seed @8
  1.27/0.45/3.9/6/4.9; pin count 8→16 leaves every body field
  untouched; ICs→Image switch yields 16/2.54/0/12.7/12.7/20.32;
  QFN seed @16 quad 4×4 span 4; Lead Color disabled on ESP32
  and Custom IMG, enabled on LM358 and QFN.

## Package switch cleans up and reloads: kind sub-state belongs to its kind only (2026-12-24, Mingjie 13:17)
- REPORT (verbatim): "Select connector, select 1-row header. Go to SOIC, select custom, it's still in header mode. Always clean up and reload data when changing packages." Screenshots: the SOIC Custom's numeric fields seeded correctly (1.27 / 0.45 / 3.9 × 4.9 / span 6) but the spec table kept the header rows (Head 0.45, Strip 2.54 mm/row, Post 6), the footprint kept a single row of header posts, the Orientation read 90° "Right only" with only R pressable, and the chart rendered single-sided.
- ROOT CAUSE: `state.pkgCustom.header` survived the switch. syncCustomPkg's type conversion flipped pkgCustom.type HDR → SOIC and reseeded the numbers from cpDefaults, but never dropped the old kind's sub-state; the #pkg change handler's non-header path never canonicalizes (only the header branch does), so nothing enforced the "header ⟺ type HDR" rule that canonicalizeState guarantees on load/save. Every reader that keys off the header's presence then kept the new package in header mode: pkgOf (chart bands via headerColumns, footprint preview, package nature), the render() spec table (`header: state.pkgCustom.header || null`), correctSidesSelection (`pkgCustom?.header?.rows === 1` preserved the 1-row pick through rederiveSides — the "Right only"), legacyDefaultOrder, and the share codec's header tuple.
- FIX (one discipline at the one funnel): in syncCustomPkg, immediately after the type conversion settles pkgCustom.type, `if (state.pkgCustom.type !== "HDR") delete state.pkgCustom.header;` — kind-specific sub-state belongs to its kind only, dropped at the same moment the type is reloaded with the new kind's defaults. syncCustomPkg is called by every package-change path (Type switch and Family/Kind switch both dispatch the #pkg change; the #pkg handler calls it directly on both branches; buildEditor/load call it), and the remaining state paths are clean by construction: the header branch rebuilds pkgCustom wholesale + canonicalizes, catalogue/library loads and undo/redo pass through canonicalizeState, which attaches `header` only for type HDR. No reader changed — under the invariant they all read the settled kind.
- AUDIT (Playwright, real page; each switch result compared against a fresh page reaching the same target directly — pkgCustom, spec-row labels, sides readout, capability edges, Pins-editor groups, footprint preview and the full chart SVG all compared): HDR-1x8 → SOIC Custom == fresh SOIC Custom (chart byte-identical); the dormant trap HDR-1x8 → catalogue preset → SOIC Custom == fresh; SOIC Custom → HDR Custom == fresh HDR Custom (header fields shown, standard fields hidden); SOIC → Image Custom == fresh Image (16-pin IMG defaults); Image → SOIC Custom at 16 pins (cpDefaults bodyL 9.9, Left + Right, two groups of 8); catalogue DIP-8 → Custom seed clean; SOIC Custom → SOP-8 → Custom round trip == fresh; socket-kind HDR-1x8 → SOIC Custom == fresh. The 1-row header itself is unchanged (Head/Strip/Post rows, "Right only"). 58/58 checks, zero page errors.
- TESTS: check.sh 147/147. New editor-suite test pins the cleanup line's place in syncCustomPkg (after the cpDefaults conversion, before the isHdr decision) and the canonicalize half of the discipline (stale header dropped from a SOIC custom, pkgOf resolves the SOIC; a real HDR header kept).
## EP (Pin 0): two behaviours — horizontal below when no bottom pins, overlay on a populated bottom band (2026-12-24, Mingjie 12:24 + 12:28; refined 12:47, 13:07, 13:12; approved "Ship the EP prototype as it now stands" 13:17)
- **Rule 1 (no bottom pins):** the EP renders as ONE horizontal
  row below the body, in the unified glyph geometry of a
  leadless L/R pin: the connector line starts at the body
  anchor (`epAnchorY()` — `bodyBot()`, for image parts the
  photo bottom; for a diamond, the polygon's lower boundary
  at the EP's x, so the line TOUCHES the body, gap 0), the
  circled 0 centres exactly 38 below the anchor in the
  standard 76 number slot, and the band row starts at
  anchor + 76, so the circle (r 24) clears body and band by
  14 each. Enforced at ONE late layout point (after every
  gndBandTop assignment/shift, before the R2 estimate and
  the footer squeeze), replacing the per-family stack anchors
  whose slots measured 18–81.6. This supersedes the
  bottom-band prepend's fallback AND the disabled-side
  bundle's image re-anchor as the final word on the fallback
  band's position (that bundle's omission/greying behaviour
  is untouched). Diamond is the stated exception: position
  below, but the circle keeps its stack row's midpoint
  (STM32 202.4 below the vertex; CH592F 27.1).
- **Line ends at the circle's centre** (13:07): the Rule-1
  line terminates at the circled 0's centre; it does not run
  on to the band.
- **Numbers off (13:07 + 13:12):** the slot reclaims 76 → 14
  exactly like the L/R pins (band moves up into it) and NO
  line and NO circle are drawn — the EP matches the L/R
  pins, whose leaders are not drawn when numbers are off.
  This supersedes the 12:47 "Rule 1 always keeps circle +
  line" rule for the numbers-off state.
- **Rule 2 (bottom pins exist):** the EP overlays
  immediately left of the leftmost bottom pin as the bottom
  band's first glyph; it does NOT advance the other pins or
  their gaps (supersedes the shipped `8aa2a85` prepend,
  which shifted numbered pins — STM32 measured +42 before,
  0.0 now). On gap-less parts the overlay overhangs one
  pitch past the body edge (STM32/CH592F; no collision,
  accepted at the prototype).
- Footer gap stays footerGap (50; 49.9 on the ESP32's
  rounded photo bottom) below the EP block in every pose;
  EP-off renders are byte-identical to before.
- Tests re-pinned (render.mjs only): the Pin-0 test's
  diamond block (centre row → Rule 1 below: band present,
  line touches the vertex, ends at the circle centre) and
  its 2-sided geometry (line ends at the circle centre;
  clearances 10 → 14; connector row 68 → 76; squeezed
  height 893 → 901); "pin 0 hidden: connector line stays"
  → no line, no circle (13:12); the CH591F/CH592F diamond
  fanout bounds 275/405 → 300/450 (Pin 0's own 38 straight
  leaves the average and the zone redistributes around the
  empty centre: avg 274.7 → 292.4, max 400 → 442 — a
  diamond Rule-1 consequence; Rule 2 geometry is unchanged
  from the approved prototype, byte-identical renders); the
  band-centring corpus's ESP32 half-turn residual ~+4 →
  centred 0.0 (the R2 estimate's Pin-0 ink term is gone);
  the disabled-side test's two-band line source pin
  (`bodyBot()` form → `epAnchorY()` start, centre end).
  Sweep: merged tree vs the approved prototype tree, 336
  renders (every part × step × EP on/off × numbers
  shown/hidden) — 0 changed; vs the previous main, changes
  confined to EP renders (168/336, all EP-on).

## Pinout block: Show Badges toggle, one-column switches, legend-gap trio pinned to centre (2026-12-24, Mingjie 12:43; reclaim ruling 13:37)

- **Show Badges** joins Layout → Pinout as the fourth switch
  (`state.showBadges`, JSON `display.showBadges`, codec slot 28
  written only when off — the default, on, never grows a link;
  slots before it padded with the slot-27 discipline). Chart
  only: the editor's pin rows keep their badges regardless.
  All 18 library files carry `"showBadges": true` in their
  display block (canonical form).
- **Badges off RECLAIMS the badge column** (Mingjie 13:37:
  "Reclaim space like pin numbers") — supersedes the
  prototype's paint-only badges. The reserve collapses at its
  one definition in render.js (`badgeReserve` → 0, the same
  discipline as hidden pin numbers collapsing `stubW`), so
  every consumer (fn0 on L/R and the rotated steps, the T/B
  extent, the side ink estimate) reflows through the one
  value; pinLines drops the discs themselves. A badges-off
  render is byte-identical to the same part with badge blocks
  removed from the data. Measured reclaim at the default chip
  size: one badge column = BP 64 per side — Pico (1 column)
  canvas 2400 → 2272, ESP32 (2 columns) 4336 → 4080. Badges-on
  renders are byte-identical to before (304-render sweep: every
  part × step × view, 0 changed).
- **One column:** the Pinout block's four switches (Show Pin
  Numbers · Show Pin Bands · Show Badges · Keep Body Ratio)
  sit in a single column on the right, labels beside switches,
  all switches on one x; the "Pinout" left rail stays. Keep
  Ratio's disabled state (ratioCapable) is unchanged.
- **Legend-gap trio pinned:** the #legendGap trio (⇤ · gap
  field · ⇥) no longer slides with the legend alignment —
  `syncLayoutChart` no longer sets the trio container's
  justifyContent from the alignment; the container is centred
  by CSS alone. Measured movement across alignments: 0.0
  (was 130.2px).

## Bands hidden is paint only: layout never reads band visibility (2026-12-24, Mingjie 12:35; corner ruled 13:37)

- "Show Pin Bands" off now changes paint only. Three layout
  sites in render.js read `showPinBands` and are fixed to the
  bands-on values: the R2 centring ink estimate always uses
  the strip extent (was: bare block edge when hidden — ESP32
  shifted +82, CH552/4E +328 on toggle); the Pin 0 ink width
  always carries its +28; the EP-squeeze overlap test always
  uses bandPad 14. Mingjie on the squeeze corner (13:37):
  "Assume the band is still there like the band off symmetry
  case" — no painted-extent exception; the test keeps its pad
  whether or not the strip is drawn.
- Consequence: bands-off render == bands-on render minus the
  strip rects, canvas size unchanged, for every part and pose.
  Verified by sweep: 576 combos (18 parts × 8 steps × numbers
  shown/hidden × EP on/off) — bands-on byte-identical to the
  previous main 576/576, box equivalence 576/576, canvas
  576/576. Playwright: ESP32 and CH552/4E shift 0 on/off
  (fresh build reproduced +75.5 / +328 in browser units);
  CH592F + EP at 45° — pin0 band top, footY, canvas identical.
- One fixture re-pinned (render.mjs): the EP-squeeze fixture
  (LM358 + EP + bands hidden + widened pin 1 + footW 900) —
  the footprint no longer clears the padded band extent, so
  the footer takes the dedicated rows (footY = band top +
  118) with bands hidden, exactly as with bands shown; the
  fixture now also asserts the bands-on twin lands identically.
- Notebook theme keeps its R2 exemption (unchanged).

## EP squeeze unified: one gate for every package family (2026-12-24, Mingjie 13:41; ship approved 13:51)

- The footer-share squeeze around the Rule-1 EP band (EP on,
  no bottom pins) had three different behaviours by code path:
  the gate `if (gndBottom && footerH && !bands4 &&
  !quadDiamond)` squeezed only a two-band part at its classic
  pose; the same part at 180°, every quad diamond and every
  image part took dedicated rows instead — purely because a
  different code path produced the bands, never because the
  footer genuinely overlapped (the overlap fallback never
  fires at library footprints). The gate is now
  `if (gndBottom && footerH)` — one logic for all families;
  the two overlap tests (footprint vs the band extent,
  legend/spec extent vs the band) are the only arbiters, and
  a genuinely overlapping footer still falls back to the
  dedicated rows (the footW-900 fixture passes unchanged).
- Effect: all 25 reachable Rule-1 states squeeze — the footer
  shares the EP band's row, saving exactly 118 (band row 68 +
  footerGap 50) in the states that flipped: the six two-band
  MCUs at 180°, CH591F/CH592F/STM32 at all diamond steps,
  ESP32 at 180° and with Bottom disabled. Gap accounting is
  uniform: at footerGap 150, footY − bandTop == 82 on a
  classic two-band part, a diamond QFN and the ESP32 alike
  (before: 82 only at the classic pose, 218 elsewhere).
- Two test re-pins (render.mjs), both flagged at prototype
  time and covered by the 13:51 approval: the pose-invariant
  gap test now pins Rule-1 states to the squeezed placement
  (footY == bandTop + max(0, footerGap − 68), uniform across
  poses) instead of gap == footerGap; the disabled-side test's
  ESP32 bottom-off footer gap 49.9 → the squeezed −68
  (footY == band top).
- Verified: 672-render sweep vs the previous main — 76
  changed, every one an EP-on Rule-1 state (zero EP-off,
  zero Rule-2, zero classic-pose two-band); the bands-hidden
  invariant holds in the new squeezed states (576/576 canvas
  + box equivalence). Playwright 12/12 on the real page:
  STM32 diamond footY 2231 == band top, H 2902 (prototype
  values); ESP32 bottom-off footY == band top; footerGap-150
  accounting 82 on diamond / ESP32 / classic; CH552/4E
  classic chart identical to the previous main's page.

## Family switch lands on the same pin count (2026-12-24, Mingjie 13:50)

- Mingjie: "when switch from one package to another package,
  try select the package with the same number of pins, such as
  74HC00 from DIP 14 to SOIC 14." The rule sits at the one
  selection point: `fillPkgVariants`' no-keep fallback (the
  Family switch's rebuild; a Type switch landing back on ICs
  passes through the same fill). The rebuilt list keeps the
  current package when it still contains it, else selects the
  new family's package carrying the CURRENT package's pin
  count — the count reads `pkgPinCount`, the same PACKAGES
  `pins` the option labels are built from (one source; no
  parallel count logic). Several packages sharing the count:
  first in the select's list order (SOP-24W -> DIP lands
  DIP-24, not DIP-24N). No match: the historic first-preset
  landing stands (DIP-18 -> QFN lands QFN-16).
- The selection only chooses WHICH package the switch lands
  on; the normal #pkg change path then runs (resizePins,
  syncCustomPkg, rederiveSides — the a6a6878 cleanup + reload
  discipline untouched). An explicit Package-select choice is
  never overridden: the rule fires only inside a rebuild the
  switch itself performs.
- A Custom selection is never hijacked into a preset: the
  Family switch passes it as the keep, it stays Custom, and
  syncCustomPkg converts its shape to the new family at the
  frozen cpDefaults (Custom DIP-14 -> SOIC stays a 14-pin
  SOIC Custom, 1.27/0.45/3.9x8.7/6). The Type switch's own
  selection point (the pkgType handler, which passes no keep)
  is unchanged: landing on ICs from a Header/Image Custom
  still takes the first preset, exactly as before.
- Verified: check.sh 150/150 (new editor-suite test pins the
  fallback, the Custom gate, the Custom keep, and the
  computed picks). Playwright 18/18, zero page errors: 74HC00
  DIP-14 -> SOIC lands SOP-14 (spec = SOP-14's), LM358
  DIP-8 -> SOP-8, round trip SOP-14 -> DIP returns DIP-14,
  plus the fallback, first-of-several and Custom cases above.

## Header chips restored (union repair, 2026-12-24)

- The header-chip bundle `bf751df` (Package chip = Type · Kind ·
  Package; Image Overlay chip = the loaded image's name) was
  silently reverted in the tree by the very next bundle,
  `b39265c` (Auto/Manual removal): that bundle's js/app.js,
  js/editor/image.js, tests/editor.mjs and docs/decisions.md
  blobs were built from a pre-bf751df base, so both chip changes,
  their pinning test and the entry below vanished from the tree
  while the commit ancestry stayed intact. Tests stayed green
  because the test was reverted with the code. Cause, plainly:
  a stale-base tree, not a deliberate change — Mingjie had
  approved the chips and was told they shipped.
- Restored exactly, from the chip bundle's staged tree
  (`~/workspace/pa-chip-simple/`), three-way onto `ee58f0c`:
  (1) #hdrPkgChip is ONE composition at the one sync site
  (render() in js/app.js): the Package row's three selects'
  displayed texts joined with " · " — Type (#pkgType) · Kind
  (#hdrKindSel, segment dropped when hidden — the Image branch)
  · Package (#pkg, "(N pins)" suffix and trailing "…" stripped).
  No classifyPkg/taxonomy output feeds the chip; the old
  derivation `${state.pkg} · ${pkgPinCount(state)} pins` is gone.
  A library Image board reads "Image · Custom": its Package
  select itself offers only "Custom…", and the board name lives
  in the Part field, not in any select. (2) #hdrImgChip at its
  existing sync site in syncImageCfg (js/editor/image.js) shows
  state.image.name — the same stored name the section's #imgName
  field displays; no image → "No Image"; a loaded image with an
  empty stored name keeps the "Image Area"/"Overlay" fallback.
  The editor-suite test pinning both compositions (and the old
  derivation's absence) is restored with them.
- Everything main gained in those files since bf751df is
  preserved: the Auto removal (cpAuto import + syncImgFields
  autoParent block gone), the leadOff gate in syncColorZones,
  the package-switch cleanup and the same-count family switch
  were re-verified on the merged tree.
## Header presets: the full 24-size list, sorted by rows then pins (2026-12-24, Mingjie 13:53; approved 14:02)
- The Pin Header / Pin Socket Package select now offers 24
  named sizes instead of 5: 1-row 2,3,4,5,6,8,10,12,16,20,40
  and 2-row 2,3,4,5,6,7,8,10,13,17,20,25,40 positions, in
  that order — sorted by ROWS first, then PINS (positions) —
  with Custom… last, all seeded 2.54 mm as before.
- List-only change: `HDR_VARIANTS` in js/editor/package.js
  is the one array both the select options and
  `HDR_VARIANT_KEYS` derive from, so the edit is the array
  plus its order. Every size fits the existing header model
  (rows <= 2, positions <= 40) — no renderer, format or
  codec change. A stored header size that now matches a
  named variant loads in fixed (named) mode instead of
  Custom mode, the same treatment the previous five sizes
  always had.
- Verified: check.sh 152/152 on the merged tree (this bundle
  was based on ee58f0c and three-way merged onto the
  chip-repair head 6732d46 before pushing; new editor-suite
  test pins the list contents, the sort order and the
  single-source derivation). Playwright: both Pin Header
  and Pin Socket
  list all 24 in the exact order; spot-checks HDR-1x4
  (4 pins, single band), HDR-2x5 (10 pins, two bands),
  HDR-2x25 (50 pins) render with correct counts and header
  spec rows; the same-count family switch is unaffected.
## USB connectors: Library Image parts + the Connector USB branch removed (2026-12-24, Mingjie 14:13–14:20)
- USB is EXCLUDED from the drawn Connector packages: the
  Connectors → USB "Not designed yet" placeholder branch is
  removed (Kind select offers Pin Header / Pin Socket only;
  `usbActive()` and every reader deleted from
  js/editor/package.js; the taxonomy comment in
  js/editor/theme-picker.js updated). The branch never wrote
  state (pkgBranch/connKind are session-only), so no codec or
  saved-state compatibility is affected.
- The common USB connectors live in the Library as Image parts
  under the NEW category `connector` (this entry is the
  category-freeze exception library/README.md requires):
  library/connector/usb/ holds 8 parts — USB-A (USB 2.0 / 3.0),
  USB-B (USB 2.0 / 3.0), Mini-B, Micro-B (USB 2.0 / 3.0) and
  the Full-Featured USB-C — bringing the library to 26 parts.
- Artwork: Matthew Wynn's plain (unnumbered) to-scale
  front-view drawings, CC BY-SA 4.0 via Wikimedia Commons
  (credit line in each part's spec; meta.license uses the
  existing "CC BY-SA 4.0 (photo)" vocabulary). Rasterized at
  1440 px wide, trimmed to the artwork's alpha bounds, kept
  TRANSPARENT (lossless WebP) so each image frame is exactly
  its connector; body W/L carry the drawing's own scale and
  aspect, and per-pin mm gaps place every band anchor on its
  drawn contact (verified ≤ 0.5 pt on all 66 contacts).
- Bands follow the mating face: A 2.0 = one bottom band;
  A 3.0 = SuperSpeed row on Top [9,8,7,6,5], legacy on Bottom;
  B 2.0 = the 2x2 grid by columns (Left [2,3], Right [1,4]);
  B 3.0 = SuperSpeed Top [5,6,7,8,9] + the same two columns;
  Mini-B / Micro-B 2.0 = one bottom band (Micro-B in drawn
  order 5,4,3,2,1); Micro-B 3.0 = ONE bottom band with a gap
  row between the SuperSpeed section (10..6) and the legacy
  section (5..1); USB-C = Top A1–A12 (pins 1–12), Bottom
  B12–B1 (pins 13–24), the A/B designator riding as each
  pin's comment (pinLabel renders n only). A 3.0 TX/RX are
  named from the host perspective per the USB 3.1 legacy
  connector spec (StdA_SSTX on 8/9, StdA_SSRX on 5/6), as
  drawn by Wynn.
- Every part also carries the unnumbered SHELL entry through
  the existing Pin 0 mechanism (ep: true + a pin-0 entry whose
  block reads SHELL, category Ground — the band reads the
  entry's own blocks; GND is only the empty-entry fallback):
  overlay at the head of the bottom band where one is
  populated, the centred Rule-1 row where it is not (USB-B).
  Stated pin counts are unchanged (USB-C stays 24, USB-A 4).
- Function sets use the existing vocabulary: VBUS → Power,
  GND / GND_DRAIN / SHELL → Ground, signals → USB.

## Audit Batch A #1: font names cannot inject script into the SVG (2026-12-24)
- The code/UI audit's item #1, confirmed on main `19fbf3c`
  before fixing: a stored font name such as
  `x"/><script>alert(1)</script>` was accepted by
  canonicalizeState and emitted raw by fontFamily() into the
  double-quoted `font-family="…"` attribute, breaking out of the
  attribute and injecting a literal script element into the SVG
  the page sets via innerHTML — via a share link, an imported
  JSON file, or an exported SVG alike.
- Two lines of defence, one place each. (1) Whitelist:
  canonicalizeState now validates every stored font name against
  `FONT_NAME_RE` in js/format.js — a single family name of at most
  100 characters, starting with a letter or digit, then only
  letters/digits (any script), space, dot, hyphen, underscore, +,
  &, parentheses and apostrophes. A double quote, angle bracket,
  semicolon, slash, backslash or `=` is a human-readable load
  error, the same treatment as other unrecoverable bad fields.
  Every editor preset (Arial Narrow, Avenir Next Condensed,
  JetBrains Mono, …) and representative local-font shapes
  (Noto Sans JP, M PLUS 1, 0xProto) pass unchanged; no library
  part's stored fonts change. (2) Escape: fontFamily() in
  js/render.js returns esc() of its whole result, so a name that
  reaches the renderer without canonicalizing (a live editor
  edit) lands in the attribute only as entity-escaped text; the
  entities decode before the CSS font parser runs, so legitimate
  names render exactly as before.
- Same sink, editor side: buildFontRows in js/editor/layout.js
  no longer builds its font `<option>`s as an innerHTML string —
  options are DOM nodes (textContent + style.fontFamily), so a
  stored, preset or OS-supplied name is text there too.
- Verified: check.sh 153/153 on the staged tree (new render-suite
  regression test pins the rejection of the crafted name in all
  five font slots, the other break-out characters, the legitimate
  names kept, the uncanonicalized render carrying the payload
  only entity-escaped, and the three source sites; the same test
  fails on the pre-fix tree). Playwright on the real page 17/17:
  normal load renders with zero page errors; a hand-crafted share
  link carrying the payload in its tuple (the codec itself now
  refuses to encode it) executes nothing and creates no script
  element; importing a JSON file with the crafted name is rejected
  with the whitelist message and leaves the previous chart
  untouched; selecting Georgia in the Fonts row renders the chart
  in Georgia (the attribute decodes to 'Georgia',sans-serif). The
  same harness on the pre-fix tree fails 3 checks — the evil JSON
  is accepted, a script element lands in the chart DOM, and the
  chart is replaced.

## Audit Batch A #2: a differing share link wins in a used tab; hashchange loads it (2026-12-24)

- The startup draft rule dated from 2026-12-21 (refresh must keep
  the current design): a sessionStorage `pinoutTab` flag marked the
  tab as used, and on a same-tab load the saved draft beat ANY hash
  (`sameTab || !hashFrag || hashFrag === draft.frag`). Side effect
  the audit caught: a genuinely different share link opened in that
  tab was silently ignored — the draft loaded instead, and render's
  link refresh then overwrote the URL with the draft's own frag.
  Pasting a new link into the address bar also did nothing: nothing
  listened for `hashchange`.
- The rule now: the draft wins only when the URL names the draft
  itself — no hash, or `hashFrag === draft.frag`. That is exactly
  the refresh case (the app's own link refresh keeps the hash and
  draft.frag in step via replaceState), so a refresh still restores
  the current work, while any differing hash falls through to the
  link decode and loads, in a used tab exactly as in a fresh one.
  The `sameTab`/`pinoutTab` mechanism is deleted.
- A `hashchange` listener covers in-tab navigation (paste into the
  address bar, back/forward): the app's own refresh uses
  replaceState, which never fires `hashchange`, so a firing means
  the user navigated. The listener defers to startup until the
  first load resolves, ignores an empty/short hash and the frag the
  current draft was saved under, decodes and loads a differing
  frag (sequence + still-current guards against rapid successive
  navigations), and on a damaged link reports the error and keeps
  the current chart instead of replacing it.
- Known interaction, deliberately out of scope: load() still
  persists the loaded link over the saved draft (render saves on
  load), so following a link still costs the old draft — that is
  audit #3, the next bundle.
- Verified: check.sh 154/154 on the staged tree (new editor-suite
  regression test pins the startup condition, the removal of the
  sameTab rule, and the listener's guards; the same test fails on
  the pre-fix tree, 153/1). Playwright on the real page: seed a
  draft by editing (DRAFTAAA), build a different valid link in a
  clean tab (LINKBBB) — same-tab hash navigation loads LINKBBB,
  a same-tab full load of the link beats the draft and the URL is
  not overwritten, a refresh after another edit (REFRESHCC)
  restores that work, a no-hash visit restores the draft, a fresh
  visit lands on LM358, zero page errors. The same harness on the
  pre-fix tree fails the two link checks (the part stays DRAFTAAA).

## Library: CD4000, 74HC, analog classics and classic MCUs — 35 new DIP parts (2026-12-24, Mingjie 14:28)
- The Library gains 35 curated DIP parts, all built through
  the state -> JSON canonical pipeline from the 74HC00 file
  shape (DIP defaults, silkRot 0): CD4000 x14 (CD4001,
  CD4011, CD4013, CD4017, CD4027, CD4040, CD4049, CD4051,
  CD4066, CD4069, CD4071, CD4081, CD4093, CD40106), 74HC x12
  (74HC04, 74HC08, 74HC14, 74HC32, 74HC74, 74HC86, 74HC138,
  74HC164, 74HC165, 74HC245, 74HC273, 74HC393), analog x5
  (LM324, LM339, LM741, TL072, LM386) and classic MCUs x4
  (ATmega328P DIP-28, ATtiny85 DIP-8, PIC16F84A DIP-18,
  AT89S52 DIP-40). New folders: logic/cd4000, analog/audio,
  mcu/atmega, mcu/attiny, mcu/pic16, mcu/8051. Library count
  18 -> 53 (the curated-count test follows).
- Pin data comes from the manufacturers' datasheets only:
  TI for every CD4000 / 74HC / LM / TL part (the scanned
  Harris-era CD4000 functional diagrams were read pin by
  pin; the CD4000 quad-gate arrangement — outputs at pins
  3, 4, 10, 11 — is NOT the 7400 arrangement and is pinned
  per part from its own diagram), Microchip for the four
  MCUs (DS40002061B pinout figure for ATmega328P, the
  ATtiny25/45/85 datasheet figure, PIC16F84A Table 1-1,
  AT89S52 doc1919 PDIP figure). MCU alternate functions ride
  as extra function blocks in the STM32/CH32 style (GPIO
  block first with the IO badge, then ADC / USART / SPI /
  I2C / Timer / XTAL blocks in the established palette);
  ATmega328P omits the PCINT labels for readability.
- Marking direction (Mingjie 14:31): the DIP notch is drawn
  by the package renderer, not per part — at orientation
  k = 0 the notch arc sits on the body's top edge, the end
  between pin 1 (top of the left band) and pin N (top of
  the right band), and format.js defaults DIP marking text
  horizontal (silkRot 0). Verified for all 35 new parts and
  the existing 74HC00 / LM358 as controls: rendered-SVG
  check (notch arc on the top edge; pin 1 top-left, pin N
  top-right) 37/37, plus Playwright screenshots.
- Verified: check.sh 152/152; Playwright loaded all 35 new
  parts (plus the 74HC00 control) through the real Library
  UI — part name and pin-row count correct, zero page
  errors; power-pin spot checks against the datasheets
  (CD4011 VDD 14 / VSS 7, 74HC04 VCC 14 / GND 7, LM324
  V+ 4 / V- 11, LM741 V+ 7, ATmega328P VCC 7 / AVCC 20 /
  GND 8+22, ATtiny85 VCC 8 / GND 4, PIC16F84A VDD 14 /
  VSS 5, AT89S52 VCC 40 / GND 20) all pass.

## Audit Batch A #3: opening a link no longer replaces the draft — save only after the first edit (2026-12-24)

- The second work-loss hole the audit caught: render() saved on
  every load, so merely opening someone's share link persisted the
  loaded state over the saved draft — and files.js's
  updateShareLink (fired by render's link timer) wrote it a second
  time under the fresh frag. With #2 making link loads actually
  happen in used tabs (startup and hashchange alike), following a
  link cost the old draft even if the visitor never touched the
  chart. A fresh visit wrote a draft too (the default LM358 load).
- The rule now: the draft is written only after the first user
  edit. app.js carries one flag, `draftEdited`: load() clears it,
  and both draft write sites (render's saveDraft, files.js's
  updateShareLink) check it alongside startupResolved. Opening,
  importing or picking a state therefore leaves the stored draft
  untouched; a later no-hash visit still restores the pre-link
  work.
- The edit signal is the history snapshot, not a DOM event: every
  editor mutation funnels through render() -> snapshot(), so the
  first snapshot recorded past the load's baseline (the first
  snapshot after a load, taken on empty history, IS the loaded
  state) is exactly "the user changed something". Caret moves and
  unchanged renders record no snapshot and do not arm. Two user
  actions snapshot() cannot see are armed explicitly: undo/redo
  (restore() runs under the restoring flag) and the Remap view
  toggle (which goes through load()). One programmatic render is
  explicitly suspended from arming: the image-dims backfill —
  its iw/ih now ride into the draft with the first real edit
  instead of being persisted on load.
- Deliberately unchanged: after the first edit the loaded chart
  becomes the draft as before (refresh protects the new work);
  #2's startup/hashchange rules are untouched; the duplicated
  draft-saving code in app.js/files.js is NOT merged here (that
  dedup is Batch D) — both sites simply take the same gate.
- Verified: check.sh 155/155 on the staged tree (new editor-suite
  regression test pins the flag, both gated write sites, the
  snapshot arming, the restore arming and the backfill suspend;
  it fails on the pre-fix tree). Playwright on the real page
  15/15, zero page errors: seed DRAFTAAA by editing, load link
  LINKBBB (full load and hashchange) with no edit — the chart
  shows LINKBBB but draftV3 still holds DRAFTAAA and a no-hash
  visit restores it; open the link again and edit (EDITEDDD) —
  the draft saves and refresh/no-hash restore the edited work;
  a fresh visit lands on LM358 and writes no draft until its
  first edit. The same harness on the pre-fix tree passes 10/15:
  both link paths overwrite the draft and the fresh visit writes
  one uninvited. Extra checks on the fixed tree: undo and redo
  each re-save the draft with the restored state, and the Remap
  view toggle on a part with remapping (CH32V003J4M6) persists
  its view into the draft and across a no-hash revisit.

## Audit Batch A #4: a read-only link applies for one visit; only toggles persist it (2026-12-24)

- The Read-Only apply() wrote localStorage on every call —
  including the startup call that applies the URL parameter — so
  opening one ?view=readonly link stored readOnly=1 and every
  later plain visit opened read-only too, until the visitor
  happened to leave via the Edit button.
- The rule now (the audit's): apply(ro, persist) writes the
  stored preference only when persist is set, and only the
  deliberate toggles pass it — the Read-Only button, the Edit
  button, Ctrl/⌘+\ and Escape. Startup calls apply() without
  persist: the URL parameter and the stored preference both take
  effect for that visit only, and neither (re)writes storage.
  The pre-paint script in index.html only ever read storage, so
  it needed no change.
- Exiting a URL read-only visit via Edit is a button toggle, so
  it persists edit mode ("0") and strips ?view as before; a
  stored read-only preference set by an earlier button toggle
  still wins on plain visits until toggled off. The legacy
  panelHidden preference is still read as a startup fallback and
  is now cleared at the moment a toggle persists the readOnly
  value that replaces it, instead of at startup.
- Verified: check.sh 156/156 on the staged tree (new editor-suite
  regression test pins the persist flag, the single gated write
  site, the non-persisting startup call and all four persisting
  toggles; it fails on the pre-fix tree, 155 passed / 1 failed).
  Playwright on the real page 25/25, zero page errors: a fresh
  visit stores nothing; a read-only link opens read-only with
  its nav (Edit / copy-link / download) intact, stores nothing,
  and the next plain visit is edit mode; the Read-Only button
  and Ctrl+\ each persist (plain revisit stays read-only) and
  the Edit button and Escape each persist the exit; Edit from a
  URL read-only visit persists edit mode and strips ?view. The
  same harness on the pre-fix tree passes 23/25 — the URL visit
  writes "1" and the following plain visit stays read-only.

## Audit Batch A #5: Library pick, Import and drag-and-drop ask before replacing work (2026-12-24)

- Only "+ New" confirmed a replace; a Library pick, an Import or a
  dropped file went straight through load(), which resets the Undo
  history — the replaced design could not be brought back.
- The rule now: one `confirmReplace()` in app.js guards every
  entry point that swaps the current chart through load() —
  Library pick, Import, drag-and-drop and "+ New" itself. It
  holds "+ New"'s original loss test verbatim: the untouched blank
  state and any library part loaded untouched (libraryJsons) count
  as "nothing to lose" and proceed at once; anything else — the
  user's edits, a restored draft, an opened file they have since
  changed — asks through the one showConfirm modal, with the
  incoming part or file named. Cancelling leaves the chart, the
  draft and the Undo history completely untouched (the fetched /
  parsed replacement is simply dropped). draftEdited is
  deliberately not the test: it gates draft writes, and load()
  itself clears it, so it cannot see a restored draft's work.
- Both file paths prepare before asking, so failures never nag:
  the Library pick fetches first (a failed fetch reports its error
  as before) and openJsonFile — the one function behind both the
  Import button and drag-and-drop — parses first (a bad file
  errors without a question). "+ New" keeps its exact wording and
  label, now via the shared guard; its private confirm is gone.
  Share-link and hashchange loads are navigation (audit #2/#3)
  and do not ask.
- Verified: check.sh 157/157 on the staged tree (new editor-suite
  regression test pins confirmReplace, its loss test, both
  package.js call sites, the files.js call site and the removal
  of the direct loads; it fails on the pre-fix tree).
  Playwright on the real page 27/27, zero page errors: the blank
  state and an untouched library state (NE555, 74HC00) pick with
  no question; after an edit a Library pick asks — Cancel keeps
  chart, draft and Undo history (undo/redo still replay the
  edit), Accept loads; Import via the file input and a real
  drag-and-drop each ask, Cancel keeps the work, Accept loads;
  "+ New" still shows "Start a new pinout?" / "Start New" and
  behaves as before. The same harness on the pre-fix tree passes
  19/27 — the Library pick, Import and drop each replace the
  edited chart with no prompt, and Undo does not restore it.
- Preserved quirk, deliberately not fixed here: on the untouched
  LM358 landing part, "+ New" already asked before this bundle —
  the share-link image copy writes state.image.link after the
  library JSON is recorded, so the current JSON no longer matches
  libraryJsons. Sharing the predicate keeps every entry point
  asking exactly when "+ New" asked; changing that is a separate
  decision.

## Audit Batch A #6: Copy Link starts inside the tap and never fails silently (2026-12-24)

- Both copy handlers awaited the slow link build first
  (updateShareLink: image copy + deflate) and only then called
  clipboard.writeText, with no catch. Safari drops the tap's
  user activation across those awaits and refuses the write;
  the refusal was an unhandled rejection — no copy, no message.
- The rule now: one copyShareLink() in js/editor/files.js serves
  Copy Editor Link, Copy Read-Only Link and the Read-Only nav
  copy icon (Copy Markdown no longer exists). The handler builds
  the link promise and hands THAT promise to ClipboardItem
  synchronously, so the write is registered within the tap and
  settles when the link is ready; where ClipboardItem is
  unavailable, writeText runs on the awaited text. Success
  messages and link contents are unchanged.
- Any refusal is caught and lands in showCopyFallback: the full
  link in a selected read-only field inside the one showConfirm
  dialog ("Copy the link manually" / "Done"), plus a status
  saying the copy was refused. The nav icon flashes its Copied
  check only when the copy really happened.
- Verified: check.sh 158/158 on the staged tree (new editor-suite
  regression test pins the ClipboardItem-promise write, the
  writeText fallback, the shared helper, the caught refusal and
  the fallback dialog; it fails on the pre-fix tree, as does the
  re-pinned one-builder invariant — showConfirm now has three
  thin call sites: cleanup, confirmReplace, copy fallback).
  Playwright on the real page 19/19, zero page errors: a normal
  copy lands the exact link on the clipboard with the usual
  status; with the clipboard stubbed to refuse, the editor and
  read-only copies each open the fallback with the full link
  selected (the read-only one carrying ?view=readonly), and the
  read-only nav icon shows the fallback instead of a false
  Copied check, while its unstubbed copy still checks. The same
  harness on the pre-fix tree passes 9/12 — every refusal case
  is silent, surfacing only as an unhandled rejection.

## Audit Batch A #7: blocked storage cannot strand the page on "Loading…" (2026-12-24)

- The splitter's panelW read, the Read-Only startup read and
  the theme picker's first apply touched localStorage unguarded
  at module/startup time. Where storage access throws (blocked
  cookies, some private modes, sandboxed embeds) the module
  graph died before first render and the page sat on
  "Loading…" forever.
- The rule now: js/storage.js is the ONLY place that touches
  Web Storage. storeGet reads as null and storeSet/storeRemove
  are silent no-ops when blocked, so the site loads and works
  in-session; persistence simply does not happen. Every former
  call site routes through it (app.js: panelW, readOnly +
  panelHidden, draftV3 save/restore/migration, hashchange draft
  read, openSection; files.js: linkImgChoice + the draftV3
  write; package.js: libGroupBy; pins.js: pinSort,
  pinFoldedSides, density cleanup; theme-picker.js: uiTheme).
  The #3 draftEdited gate and the #4 persist gate are unchanged
  — only the storage calls under them moved. The pre-paint boot
  script in index.html cannot import modules and keeps its own
  single try/catch.
- Verified: check.sh 159/159 on the staged tree (new
  editor-suite regression test pins the helper, the absence of
  direct storage calls in every other module, and the key
  call-site routings; it fails on the pre-fix tree, as do the
  seven older assertions re-pinned to the store* spellings).
  Playwright on the real page 11/11, zero page errors: with
  Storage.prototype's methods stubbed to throw, the page loads,
  the chart renders, an edit holds, the splitter drags and a
  Library part loads; with storage normal, draft restore,
  Read-Only persist both ways and panel-width persistence all
  still work. The same harness on the pre-fix tree passes only
  the normal-storage cases — every blocked case fails with the
  page stuck on "Loading…". This completes audit Batch A.

## Audit Batch B #1: the Remap toggle is a view switch, not a load (2026-12-24)

- The #noRemapView handler routed through load(), which resets
  the Undo history to empty and clears the highlight search —
  the user lost their place in their own work for what is only
  a change of view. The handler now flips the view and
  re-renders, nothing more: history, caretHistory, caret,
  highlight and editor state survive exactly as they do across
  any other render(). It is the only view-toggle path in the
  codebase (no keyboard shortcut toggles the view).
- state.view stays in sync with the module view (the invariant
  load() used to re-establish; every serializer already prefers
  the module view), the button's aria-pressed/.on reflection is
  set in the handler (buildEditor's lines, which the load path
  used to run), and the render runs under `restoring` so
  snapshot() records no history step for a non-edit — the
  toggle itself is not undoable, exactly as before.
- Audit #3 is preserved: the handler still arms draftEdited
  directly, so render's saveDraft and files.js's link refresh
  persist the new view into draftV3, and a no-hash revisit
  restores it. Verified in Playwright against the #3 harness
  behaviour plus the new one: toggle → draft view recorded →
  revisit restores it.
- Verified: check.sh on the staged tree (new editor-suite
  regression test pins the in-place flip, the state.view sync,
  the restoring-guarded render and the single handler; it
  fails on the pre-fix tree). Playwright on the real page:
  J4M6 draft, edit, highlight "PD5", toggle — chart switches,
  highlight stays, Undo reverts the pre-toggle edit, Redo
  reapplies it, toggle back, draft view follows both ways;
  the same harness on the pre-fix tree fails the history and
  highlight checks (Undo dead, query cleared).

## Audit Batch B #2: caretHistory truncates and resets with history (2026-12-24)

- snapshot()'s new-branch path sliced `history` to
  `historyIdx + 1` but only pushed `caretHistory`, and load()
  reset `history` without touching `caretHistory`. The arrays
  diverged in length — startup itself ran 1 vs 2, because it
  loads twice, shifting every caret one slot — so restore()
  could read a caret belonging to a discarded redo branch or
  to the previous design (measured: after edits A B C, undo
  twice, new edit D, redo restored pin 2's caret onto D's
  state; the arrays stood at 3 vs 6).
- The invariant now: `caretHistory` aligns 1:1 with `history`
  on the live branch at every mutation site. snapshot()
  truncates it at the same index in the same operation; the
  typing-coalesce rewrite, the 100-step cap shift and the
  pins.js arrow-key in-place writes already moved both arrays
  together and are unchanged; load() resets both.
- Verified: check.sh 161/161 on the staged tree (new
  editor-suite regression test pins the truncation, the load
  reset, the cap and the coalesce pairing; it fails on the
  pre-fix tree). Playwright on the real page 15/15, zero page
  errors: A B C with carets on pins 2/5/7, undo twice (A's
  caret restored), edit D (pin 3) — lengths equal, D's entry
  carries D's caret, undo/redo round-trips land each state
  with its own caret; an in-page load() re-aligns both arrays
  and the ordinary caret round-trip stays exact. The same
  harness on the pre-fix tree passes 8/15.

## Audit Batch B #3: errors surface — one showError helper opens the Share section (2026-12-24)

- #status lives inside the Share section, which is usually
  closed. Some error reports already opened that section by
  hand before writing the message (damaged link at startup and
  on hashchange, JSON open, library fetch), but others wrote
  #status and nothing else — "Image upload failed" (the audit's
  example), a JSON-download failure and a share-link encode
  failure were invisible: the user saw nothing happen at all.
- The surfacing now lives in one helper, `showError(msg)` in
  app.js: it opens the Share section, sets skipStatusOnce so
  the next routine "Share link ready" refresh cannot overwrite
  the error before it is read, and writes the message. Every
  error call site routes through it — the three app.js sites,
  JSON open and download and the encode catch in files.js,
  the image-upload catch in image.js, and both library error
  sites in package.js (which also gain the skip protection
  they lacked: a library load error can no longer be
  overwritten by the load's own link refresh).
- Success and info messages are untouched: they keep writing
  #status directly, in the Share section, with the same text
  and timing (Mingjie 2026-12-22: Share status in the Share
  section, the header stays clean — no status moves to the
  header, and no new popup or toast was added). The audit #6
  copy-fallback note still writes #status directly: its
  message is already surfaced by the modal dialog that
  accompanies it. The opaque-image advisory in image.js is
  info, not an error, and also keeps its plain write.
- An error is dismissed in the panel's existing idiom: the
  next status write replaces it, and the section closes by
  hand like any other. Nothing steals focus.
- Verified: check.sh 162/162 on the staged tree (new
  editor-suite regression test pins the helper and every
  routed site, and that no error site still hand-rolls the
  open + write pair; it fails on the pre-fix tree).
  Playwright on the real page 13/13, zero page errors: with
  the Share section closed, a malformed JSON import shows
  its error with the chart untouched, a corrupt image
  upload shows "Image upload failed" without opening
  anything, a damaged link pasted into the address bar shows
  its error and keeps the chart, Copy Link's success
  message behaves exactly as before and replaces the error,
  and a later routine status leaves no error text behind.
  The same harness on the pre-fix tree fails exactly the
  image-upload visibility check (12/13) — the JSON path
  already surfaced pre-fix via its hand-rolled pair, which
  is why the helper follows that existing idiom.

## Library Tier 1: logic, drivers, interface, power, memory/sensing — 32 new parts (2026-12-24, Mingjie 15:54)

- The Library gains 32 curated parts (61 -> 93), all built through
  the state -> JSON canonical pipeline: Logic x14 (CD4511, CD4021,
  CD4094, CD4046, CD4060, CD4070 in logic/cd4000; 74HC85, 74HC157,
  74HC161, 74HC373, 74HC374, 74HC125, 74HC02, 74HC27 in
  logic/74xx), Drivers x4 (ULN2003A, L293D, MAX7219, PC817),
  Interface x6 (CH340G, CH340C, MAX232, MAX485, PCF8574, CP2102),
  Power x4 (7805, LM317, AMS1117, TL431), Memory/sensing x4
  (AT24C256, DS3231, ADS1115, INA219).
- Four new library categories (the category-freeze exception
  library/README.md requires): `driver` (darlington / motor /
  display / optocoupler families), `interface` (usb-uart / rs232 /
  rs485 / i2c), `power` (regulator / reference) and `memory`
  (eeprom). DS3231 / ADS1115 / INA219 stay in the existing `analog`
  category (rtc / adc / sense families). tests/packages.mjs frozen
  category list and library/README.md follow.
- Five pure catalogue additions in js/data.js, following the
  existing package patterns (no renderer/editor logic changes):
  DIP-4 (PC817), SOP-16W (DS3231's 300-mil SOIC-16), SOT-23-8
  (INA219 DDF), TO-220-3 and TO-92-3 (SOT-style two-band forms
  mirroring SOT-23-3: pins 1-2 on one band, pin 3 on the other, so
  the datasheet front view reads pin 1 at the left of the pin
  row). Package count 70 -> 75.
- Package forms follow the manufacturer datasheets where they
  differ from the original brief: MAX7219 ships as DIP-24N (ADI:
  24-lead narrow plastic DIP), DS3231 as SOP-16W (ADI: 16-lead SO,
  300-mil), and PCF8574 as DIP-16 (TI SCPS068K DW-or-N pin table:
  pins 1-16 with no NC pins; the 20-pin forms are TSSOP/SSOP/QFN
  variants with NC pins).
- Pin data comes from the manufacturers' datasheets only: TI for
  the CD4000 / 74HC logic (74HC85 from the Nexperia datasheet),
  ULN2003A, L293D, PCF8574, MAX232, TL431, LM317, ADS1115, INA219
  and the ua7805; ADI for MAX7219, DS3231 and MAX485; WCH CH340DS1
  for CH340G/C; Silicon Labs for CP2102 (QFN-28, exposed pad =
  GND Pin 0); Sharp for PC817; Microchip doc0670 for AT24C256
  (pin 3 is NC — the 256K part has only A0/A1); Advanced
  Monolithic Systems for AMS1117 (SOT-223 tab = VOUT, pin 4).
- Marking direction: DIP parts verified by rendered-SVG check
  (notch arc on the body top edge, pin 1 top-left, pin N
  top-right) 18/18; the other two-band forms (SOP-16, SOP-16W,
  MSOP-10, SOT-223, SOT-23-8, TO-220-3, TO-92-3) verified by the
  same pin-position check on the rendered chart (pin 1 top of the
  left band, pin N top of the right band — the renderer's
  construction from the datasheet top/front view, where pin 1
  sits at the left of the pin row); CP2102's QFN pin 1 follows
  the catalogue QFN construction with the GND exposed pad as
  Pin 0. Power/ground pins spot-checked against every datasheet
  (all 32 parts, see the ship report).

## Audit Batch B #4: SVG upload preserves what validates, warns about the rest (2026-12-24)

- The upload sanitizer (js/editor/image.js) used to strip
  `style`, `<defs>` and gradients silently, so many Inkscape or
  Figma files rendered flat or wrong with no message. The
  whitelist posture is unchanged — nothing raw ever passes: no
  `<style>` element, no style attribute, no external
  url()/href, no script reaches the stored SVG. What changed
  is that constructs which can be rebuilt from validated
  pieces are preserved, and the rest is reported.
- Preserved: linear/radial gradients whose stops are plain
  colours (hex / rgb() / colour keyword, stop-opacity 0–1),
  referenced by internal `fill="url(#id)"` paints. Gradient
  `href` inheritance is resolved at sanitize time (stops and
  attributes are copied from the referenced gradient), so the
  output carries no href at all. `<style>` rules with simple
  class selectors and style attributes are preserved when
  every declaration converts to a whitelisted presentation
  attribute with a validated value (colours, lengths,
  opacities, dash lists, font names through the audit #1 font
  whitelist); the CSS text is parsed, never copied, and one
  unconvertible declaration drops the whole block's styles.
  fill-opacity / stroke-opacity / fill-rule / clip-rule and a
  few more plain-value attributes join the attribute whitelist.
- Dropped, with a warning: clips, masks, filters, patterns,
  markers, `<use>`/`<image>`/foreignObject, animations, paint
  references to anything but a surviving gradient, and any
  declaration or gradient part that does not validate. The
  warning is one sentence in the Image section's own note line
  (the section the user is in when they upload; it rides with
  the "Image loaded" note until the image is replaced or
  removed): "Some parts of this SVG could not be kept (…)
  and were removed, so it may look different from the
  original file." Uploads with nothing dropped show no
  warning, and a plain-shape SVG stores byte-identically to
  the old sanitizer's output. Raster uploads are untouched.
- canonicalizeState's stored-SVG check (js/format.js) now
  exempts same-document `url(#id)` paint references so a
  preserved gradient round-trips through drafts and JSON;
  every other url(), any href, handlers and scripts stay
  rejected there exactly as before. A fragment reference is
  same-document only and cannot load or run anything.
- Verified: check.sh 163/163 on the staged tree (new
  editor-suite regression test: sanitizer/warning source pins
  plus format-gate behaviour — gradient SVG round-trips,
  external url() and href still throw; it fails on the
  pre-fix tree). Playwright on the real page 26/26, zero page
  errors: an Inkscape-style file (class-styled rect, gradient
  circle, style-attribute path) renders with the exact
  colours — pixel-sampled green rect, gradient circle,
  #ffcc00 path — with no warning, and the gradient survives a
  draft save + reload; a clip+filter file warns visibly in
  the Image section and keeps its plain fills; a hostile file
  (script, onclick, javascript: fill, external image,
  foreignObject) is fully sanitized and never executes; a
  PNG upload is unchanged. The same harness on the pre-fix
  tree shows the silent strip: gradient gone, rect rendering
  default black, no message anywhere.

## Audit Batch B #5: the Library panel reports a failed load and repaints when loading finishes (2026-12-24)

- The library index load (js/editor/package.js) used to be one
  bare promise chain whose final catch resolved []: a total
  failure (network error, 404, invalid JSON on both
  catalogue.json and library/index.json) was indistinguishable
  from "not yet loaded", so an open Library panel sat on
  "Library is still loading…" forever, with no error and no way
  back short of reloading the page. And when a load did finish,
  nothing repainted a panel that had been opened mid-flight —
  the parts appeared only after some unrelated interaction
  re-rendered it.
- The load is now a small state machine: `libraryState`
  (loading / ready / failed) plus the kept index error, behind a
  single-flight `loadLibraryIndex()` (one fetch in flight at a
  time, however often the panel opens; the slot frees when the
  fetch settles). `libraryReady` still resolves with the entries
  either way ([] on failure), so the first-load LM358 landing is
  unchanged. The index branch now checks `r.ok`, so the failure
  carries its reason (e.g. "the index request failed
  (HTTP 404)"); the catalogue.json miss stays an internal
  fallback step, not the reported error (its 404 in the
  repo-served setup is audit B6's item, untouched here).
- Panel: the failed state paints in the panel itself — "Library
  could not be loaded — <reason>. Check your connection and try
  again." with a Retry button (a plain panel row, .libRetry)
  that re-runs the fetch and repaints to the loading state,
  then to the parts on success. "Still loading…" is gated on
  the loading state, not on an empty list, so a ready-but-empty
  index reads "No matches." instead.
- Repaint: the open panel registers its `paint` as
  `libraryPaint`; when a load settles, the completion step calls
  it while the Library panel is the open popup, so parts (or the
  failure) appear with no further interaction. Closing the
  panel unregisters it.
- Verified: check.sh 164/164 on the staged tree (new
  editor-suite regression test pinning the state machine, the
  single-flight slot, the failure paint + Retry wiring and the
  repaint registration; it fails on the pre-fix tree).
  Playwright on the real page 12/12, zero page errors: with both
  index fetches failing the panel shows the failure message and
  Retry, and Retry (fetch restored) loads the parts into the
  same panel; with the index delayed 4s and the panel opened
  mid-flight via a share link, the parts appear on completion
  with no further interaction; normal load + NE555 pick (audit
  #5 confirm flow) unchanged. The same harness on the pre-fix
  tree shows both defects: stuck on "still loading…" after
  failure, and still on "still loading…" after the delayed
  fetch lands.

## Audit Batch B #6: the library index loads first; catalogue.json no longer 404s in the repo-served setup (2026-12-24)

- The library load (js/editor/package.js) asked for catalogue.json
  first and fell back to the committed library/index.json.
  catalogue.json exists only in the GitHub-Actions dist build
  (the PAT has no Workflows permission, so Pages serves the plain
  branch build), so every load in the repo-served setup — branch
  Pages and local dev — fired a guaranteed-404 request first:
  console noise, a wasted round trip, a misleading error in dev
  tools. A network 404 cannot be silenced from JS, so the fix
  removes the request, not the symptom.
- The order is reversed: library/index.json first, catalogue.json
  only as the fallback when the index fetch fails. This is sound
  because the two files are one generation, not two data sources:
  scripts/build-library.mjs writes dist/catalogue.json as
  JSON.stringify(collectEntries()) in exactly the format
  scripts/gen-library-index.mjs commits as library/index.json
  (verified byte-identical, 93 entries), and the dist build
  copies library/ into dist — so the index exists in the Actions
  setup too, with identical content, and that setup's behaviour
  is unchanged. No generated file is newly committed, so the
  Library chat's parts workflow (gen-library-index.mjs + the
  existing index freshness test) is untouched and no new drift
  surface is created.
- B5 semantics preserved: the state machine, single-flight and
  repaint are untouched; when both fetches fail, the error that
  surfaces in the panel is still the index request's (the
  catalogue miss rethrows it), and Retry re-runs the same chain —
  a setup where the index is missing but catalogue.json exists
  still loads through the catalogue fallback.
- Verified: check.sh on the staged tree (new editor-suite
  regression test pinning the fetch order, the index-error
  rethrow, and the one-generation fact; it fails on the pre-fix
  tree). Playwright on the real page: pre-fix, the catalogue.json
  404 fires before the index fallback; fixed, the repo-served
  load issues no catalogue.json request and no 404 at all, the
  Library lists all parts and a pick (audit #5 confirm flow)
  works; with a catalogue.json served (Actions simulation) the
  parts load with no 404; with the index blocked and
  catalogue.json present the parts load via the fallback; with
  both failing the panel shows the B5 failure + Retry and Retry
  recovers.

## Library naming corrections (2026-12-24, Mingjie 17:01)

- Display labels are pinned in the maps in js/editor/package.js
  rather than left to the Title-Case fallback, which mangled
  acronyms and family names. Families now read: 7400 Series
  (74xx), CD4000 Series (cd4000), USB, USB UART, RS-232, RS-485,
  I²C, ADC, RTC, EEPROM, ATmega, ATtiny, PIC16, Voltage Regulator
  (regulator), Voltage Reference (reference) and Power Monitor
  (sense — INA219 measures voltage, current and power; TI's own
  category name). Vendors: silabs reads Silicon Labs, microchip
  pinned as Microchip. The five categories that were correct only
  by fallback accident (Connector, Driver, Interface, Power,
  Memory) are pinned explicitly — same strings, no visible change.
- USB connector parts are named in the Type- form (Mingjie's
  preference): USB Type-A / Type-B / Type-C Receptacle, with
  Mini-B and Micro-B under the same USB-prefixed pattern (USB
  Mini-B Receptacle (USB 2.0), USB Micro-B Receptacle
  (USB 2.0 / 3.0)); USB Type-C carries its qualifier in the name,
  USB Type-C Receptacle (Full-Featured). The 8 USB parts' vendor
  is generic (was blank — they grouped under an empty label in
  the By-vendor view).
- PC817 moves from Driver to Interface (an optocoupler is an
  interface device; it drives nothing). DS3231 stays in
  analog/rtc; 7805 stays bare "7805"; the 8051 family label
  stays "8051" (no "Series" for architecture families).
- Part renames: Raspberry Pi GPIO Pinout -> Raspberry Pi GPIO
  (its 6-line note block moves from spec to the part's notes;
  the spec is now the house one-liner "40-pin header (J8) / BCM
  numbering / 3.3V logic"); CH32V003F4P6 No Remapping ->
  CH32V003F4P6 (No Remapping). Subtitle/spec casing follows the
  settled forms: OpAmp (not Op-Amp / OPAMP) and I²C (not I2C) in
  the enumerated subtitles and specs; CD4093's truncated
  subtitle completed as "Quad Schmitt NAND". Renamed parts'
  page slugs change with their names — pre-publish, no
  compatibility shim.

## Audit Batch C #1: narrow-width overflows — panel floor at 320px, popup foot wrap, Orientation label (2026-12-24)
- Verified against current main first (the audit predates several
  ships); three items still reproduced, two did not:
- (1) 320px sideways scroll — FIXED. Measured pre-fix:
  document scrollWidth 355 at a 320 viewport (the #panel
  min-width:350px floor plus 2x5px main padding); 360/390 were
  already clean. New rule `@media(max-width:359px)`:
  #panel{min-width:0} — below 360px the floor itself is wider
  than the screen, so the panel takes the screen width (310px
  at 320). The 350px floor is untouched where it fits: at 360
  the panel still measures exactly 350, at 390 it is 380.
- (2) Block popup foot row — FIXED, and wider than the audit's
  390px framing: the popup is a fixed 330px at every width, and
  the edit-mode foot (Remapping (dashed) switch + Duplicate +
  Delete + Done = 384px of items) overflowed at 1440 too —
  nowrap shrank the Remapping label to 73px (its text is 131px)
  and pushed the row past the popup's left edge (at 320 the
  label started at x=-27, off-screen). `.popFoot` now wraps:
  every item keeps its whole size at 320/390/1440, the add-mode
  foot (which fits) is unchanged.
- (3) "Orientation" label clipped at 390px — FIXED. The label
  measures 65px at 12px; the <=520px segRow label column was
  48px, so the last characters slid under the select (screenshot:
  "Orientatio"). The narrow segRow label column is now 68px
  (the desktop rhythm: 60px column + 8px gap) in both <=520px
  rules, and .ctlIndent follows at 76px; fontRow keeps 48px
  (its widest label, "Subtitle", fits). Desktop is untouched:
  at 1440 the label column is still 60px and the text ends
  before the control, as before.
- (4) VERIFY ONLY — the section info (i) button: already fixed
  by 1c6a105. Measured on current main at 320/360/390/1440,
  every section open and closed: the button sits 21px from the
  summary's right edge in all 28 combinations. No change.
- (5) VERIFY ONLY — Display/Pinout switches at 390px: already
  fixed by the 594d6a4 Pinout block restructure. Measured: no
  switch spills past the Pinout block at 320/360/390/1440
  (labels hide at <=360px under the existing narrow rule; at
  390 all four switches sit inside the block). No change.
- Editor chrome only (css/style.css + tests + this entry +
  stamp): no js changed, chart rendering untouched. New
  editor-suite regression test pins all three fixes; it fails
  on the pre-fix tree. Playwright on the real page at
  320/360/390/1440: no horizontal scrollbar at any width,
  popup foot whole in add and edit modes, Orientation fully
  visible, library load + edit smoke, zero page errors.

## UART predefined set: appended to DEFAULT_SETS, deep violet — the app half (2026-12-24)

- Mingjie approved (2026-12-24, Library chat): "Approve — UART in
  deep violet, ship both halves", following the USART/UART audit
  (10 library parts file plain UART peripherals under USART, 3
  already embed a custom UART set in USART's own magenta, so the
  two are visually indistinguishable). This bundle is the APP
  half; the Library chat ships the part half (10 switches, 3
  recolours, the ATtiny85 unused-set removal) in parallel. The
  halves are independent — either order is safe — and the one
  coordination point is the colour value, agreed once:
  bg #5e35b1 / fg #ffffff.
- js/data.js only: { name:"UART", bg:"#5e35b1", fg:"#ffffff" }
  APPENDED at the end of DEFAULT_SETS (index 20, after ANT).
  Append-only is mandatory: DEFAULT_SETS are frozen wire
  vocabulary, encoded by index/mask in #p3. share links. No
  existing entry was reordered, renamed or recoloured, and
  existing links decode identically — verified with a CH592F
  link minted on the pre-change tree (its sets exercise the top
  mask bit, ANT at index 19): the fixed tree decodes it to the
  identical canonical state and byte-identical chart, and
  re-encodes it to the identical fragment.
- Nothing else in code: the Predefined Sets popup, the
  canonicalize auto-add and blank-part seeding all iterate
  DEFAULT_SETS generically. UART now appears in the popup, last,
  in deep violet; a part whose pin names UART without embedding
  the set auto-adds the violet clone on load instead of the grey
  fallback (#78909c); library parts embedding the agreed UART
  colours encode as the predefined set, not a custom triple.
- New format-suite test pins DEFAULT_SETS at 21 entries, UART
  last with the exact colours, and the first 20 entries (names,
  order, colours) unchanged, plus the all-21 codec round-trip
  and the auto-add clone. Playwright on the real page: the
  popup offers UART last in deep violet (USART still magenta);
  crafted JSON fixtures — one relying on auto-add, one embedding
  the set — both load with UART at #5e35b1/white and render the
  TXD block in violet; the pre-change CH592F link renders
  byte-identical; zero page errors.

## Multi-row spec: the spec wraps instead of shrinking / widening (2026-12-24)
**REVERTED the same day (2026-12-24) at Mingjie's order — see
the revert entry at the end of this file. The renderer wrap
and credit split below never became the settled design; the
multi-row spec is library data (author line breaks in the
spec field), not renderer logic.**
Mingjie, reviewing the USB rotation + spec prototype in the
Library chat: "Multiple row of spec looks generally better than
one long row." The prototyped rule ships AS-IS — no wrap-floor
variant was requested, and none is added (USB-A 3.0 wrapping to
10 lines at its narrow pinout width is the accepted consequence).
Renderer only (js/render.js); part data and the share-link state
format are untouched — an old link decodes to the identical state
and simply renders the new layout.
- The spec wraps so a line never exceeds the wider of the pinout
  width and the legend width (estimated from the same band/line
  data the layout consumes); lines are centred and packed
  balanced — the line count comes from the target width and lines
  aim at total/count each, so the last line is not a stub. The
  spec font NO LONGER shrinks to fit: specFs is the user's size,
  full stop (the old shrink put USB-A 3.0's 294-char line at
  17pt; it now renders at 36pt on 10 lines).
- Break priority: the author's existing line breaks first
  (author lines are never merged), then " / " separators (a
  break at a separator consumes it, the usual typographic rule),
  then spaces inside an over-long group.
- A trailing "Drawing: ..." credit in a spec leaves the body and
  renders as its own smaller (0.62x), muted line(s) under the
  spec — split in the renderer; the part data is untouched.
- Downloads/exports use the same render function, so SVG/PNG
  carry the wrapped layout (verified: USB-C PNG is exactly 2x
  the new 2132-wide canvas).
- Regression sweep over all 93 library parts, pre- vs
  post-change renderers: 67 byte-identical; the 26 that change
  are exactly the parts whose one-line spec was widening the
  canvas (the prototype's set, recomputed on current data —
  identical). Raspberry Pi GPIO byte-identical (its author line
  renders whole at its own 30pt); CH592F stays on one line (its
  spec is narrower than its pinout); USB-C wraps to 3 lines + 1
  credit line, canvas 3828 -> 2132; USB-A 3.0 to 10 lines + 2
  credit lines, 3746 -> 2102. Every part's full spec text
  survives in order (words checked against the rendered page).
  Parts whose data is unchanged since the prototype render
  byte-identical to the prototype's own output (59/59).
- One existing test re-pinned, with the reason recorded here:
  the alignment-geometry centre assertion now also accepts the
  EP-squeeze push position (block top == Pin 0 band bottom +
  25). The wrapped USB-B 3.0 block is taller and its footer
  shorter, so the settled squeeze rule fires for it in all six
  alignments — a matrix scan (552 states) shows those 6 are the
  ONLY non-centred states, each exactly at band bottom + 25,
  i.e. the designed push, not a centring regression. Without
  the push the block would genuinely overlap the GND band.
- The 2026-12-24 09:38 stacked-footer screenshot state (LM358
  on a 1x8 header, spec clipped at the crop's right edge) is
  fixed by the wrap: the 42-char spec now takes 3 lines inside
  the crop, canvas 1256 -> 620 wide.
- New render-suite test pins the rule (wrap width via beside-area
  containment over the whole corpus, full-size font, author
  breaks, " / " preference + balance on ULN2003A, the USB-A 3.0
  and USB-C line/credit counts, the credit split incl. a
  mid-line credit, specFs honoured, footer combinations); it
  fails on the pre-change tree (old shrink renders a footer spec
  at 25pt). Playwright on the real page 15/15: library loads of
  USB-C / USB-A 3.0 / RPi GPIO / CH592F with before/after canvas
  widths, a pre-change CH592F link byte-identical, a pre-change
  USB-C link rendering the new layout, a spec edit round-trip,
  SVG + PNG downloads carrying the wrapped layout, zero page
  errors. check.sh 168/168.

## Audit Batch C #2: touch + phone editing ergonomics — 16px touch controls, sticky chart, landscape columns, side-toggle hit area (2026-12-24)
- Verified against current main first (the audit predates the
  mobile bundle and C1); all four items still reproduced,
  measured on the pre-fix tree: (1) all 37 visible text controls
  in the panel compute at 12-14px at phone widths — every one
  below the 16px iOS focus-zoom threshold; (2) at 390px portrait
  the chart is static and scrolls away (at 320x568 it ends fully
  above the viewport, bottom at -131, once the last section is
  scrolled into view); (3) landscape phones stack by width
  alone — 844x390 gives the chart 164px of height (the audit's
  figure exactly), 932x430 gives 184px; (4) the side toggles'
  measured hit box is the 20x20px chip itself.
- (1) FIXED: `@media(hover:none)` — on touch-primary devices
  every input/select/textarea takes a 16px floor
  (`font-size:16px!important`). The !important is the mechanism:
  the floor is an OS-behaviour rule that must beat every
  per-control compact size (segCtl selects, pinHead inputs,
  popup editors, the nav search) without restating each one.
  Only the text size changes, no box geometry, so the narrow
  layouts keep their fit — measured post-fix at 320/360/390:
  all 37 controls at 16px, none clipped (scrollWidth <=
  clientWidth), no horizontal scroll. Hover-capable rendering
  is untouched: at 1440 the same controls still compute at
  12-14px.
- (2) FIXED: at <=600px portrait, main becomes a plain block
  (`flex:none;display:block`) and #chartWrap is
  `position:sticky;top:6px` with the page background and a 56vh
  cap. The block main is load-bearing, not incidental: in the
  stacked grid the panel overflows main's flex height, so a
  sticky chart's containing block ended long before the last
  section; a block main grows with its content, so the sticky
  range is the whole page. The background matters because the
  wrap's compact chrome is transparent — editor cards scrolling
  under it would show through the chart's margins. The cap
  never bites the default parts (208-254px measured at
  320-390px widths); it only guards tall charts. Measured
  post-fix: after scrolling the last section into view at
  320/360/390 the chart sits at top:6, fully visible. The panel
  keeps the grid's 4px rhythm as a top margin. Read-Only is
  guarded out (`html:not([data-read-only="1"])
  body:not(.readOnly)`) and verified unchanged — there is no
  editor to scroll past in Read-Only.
- (3) FIXED: a new media condition,
  `@media(max-width:1020px) and (max-height:500px) and
  (orientation:landscape)` — a short landscape viewport is a
  landscape phone (desktop widths are >1020 and out of reach
  anyway; the height condition is what separates a landscape
  phone from a short portrait tablet, and it is justified by
  exactly that). Inside it, main returns to two columns
  (chart + minmax(350px,44%) editor, one minmax(0,1fr) row),
  the panel scrolls internally, and the chart svg takes full
  height; the splitter stays hidden and its track goes with
  it. Measured post-fix: 844x390 side by side, chart 331px
  tall (was 164 stacked), panel scrollHeight 728 inside a
  331px client height, document no longer scrolls; 932x430
  the same at 371px. Portrait phones keep stacking, no
  horizontal scroll at any measured size.
- (4) FIXED: the side toggle chip is unchanged (20x20 box,
  same cross, same colours); an invisible ::after apron
  (`inset:-10px`) extends the pressable area to ~40px. The
  apron's overlaps land in the cross's empty corner cells and
  over the non-pressable core, never on a neighbouring chip's
  centre, and a press through the apron targets the toggle
  itself, so the handler and the tooltip logic see the same
  element as a direct tap. Measured post-fix by elementFromPoint
  sampling: hit box 38-40px wide/tall (2px sampling grid)
  around a 20px chip; a real mouse click 15px above the chip
  (outside the box, inside the apron) toggles the side, and a
  centre click still toggles.
- Desktop is untouched: at 1440x900 the grid columns
  (944/8/460), chart height (841) and control sizes are
  byte-for-byte the pre-fix measurements; the only desktop
  delta is the invisible toggle apron. Editor chrome only
  (css/style.css + tests + this entry + stamp): no js changed,
  chart rendering untouched. New editor-suite regression test
  pins all four fixes; it fails on the pre-fix tree (168 pass /
  1 fail). Playwright on the real page at 320x568, 360x740,
  390x844, 844x390, 932x430, 1440x900: per-item before/after
  measurements above, library load (ESP32 via search, A5
  confirm accepted) + rename smokes in landscape and portrait,
  read-only guard check, zero page errors.

## Package catalogue fixes F1–F5: DIP-28N added, DIP-40 / wide-DIP widths / TO-220-3 corrected (2026-12-24)

Mingjie asked for an audit of the package data ("at one of the
DIP-14 and DIP-16 dimensions is not correct"); the audit
(~/workspace/pa-package-audit/PACKAGE_AUDIT.md) cleared DIP-14 /
DIP-16 but found four real errors elsewhere, and Mingjie approved
its fix list verbatim ("You are right about the package, ship
the fix you found in audit"). Catalogue data only (js/data.js
PACKAGES, 75 -> 76 entries); no library part files touched —
parts carry only a `pkg` name reference, so the corrections flow
through. The five fixes:

- F1: NEW entry DIP-28N — body 7.3 × 34.7 mm, span 7.62 mm rows,
  pitch 2.54, lead 0.5, modelled on DIP-24N's field shape and
  placed beside DIP-28. Basis: Atmel 28P3 (the ATmega328P's real
  package, a 300-mil skinny DIP: D 34.544–34.798, E1 7.112–7.493).
  The ATmega328P part still references DIP-28; reassigning it to
  DIP-28N is the Library desk's half, gated on this entry
  existing. Geometry: 14 pins/side span 33.02 mm inside the
  34.7 mm body (0.84 mm/end); span 7.62 > body width 7.3
  (shoulders wider than the moulded body, as drawn).
- F2: DIP-40 body 15.24 × 50.8 -> 13.7 × 52.3. The stored length
  was below its only user's minimum (AT89S52, Atmel 40P6:
  52.070–52.578) — it equalled pins/side × pitch, i.e. computed,
  not measured; the width was the shoulder value (see F3).
- F3: DIP-24 and DIP-28 (wide) body width 15.24 -> 13.8 (lengths
  unchanged: 30.5 / 35.6). 15.24 is E (shoulder-to-shoulder /
  row spacing), not the moulded width E1 (Microchip C04-079:
  12.83 / 13.84 / 14.22); the narrow entries already store E1
  (6.35), so the wide entries now follow the table's own
  convention. Span stays "15.24 mm rows".
- F4: TO-220-3 body 4.5 × 10.2 -> 10.2 × 15.0. The stored pair
  was (thickness, width) — the real ≈15.0 length appeared
  nowhere (TI nominal body 10.16 × 14.986). Span 8.0 is LEFT
  UNCHANGED, per the audit's explicit recommendation: no JEDEC
  TO-220 dimension matches it, and span drives lead placement
  in the TO/SOT layout path, so it stays until that path is
  reviewed. Observed consequence: with the body now wider than
  the span, the footprint no longer draws a separate span
  dimension (the renderer's standing rule — a span that does
  not exceed the body gets no dimension of its own, as with
  QFN); lead positions are span-driven and unchanged (7805 /
  LM317 leads sit exactly as before, on a correctly
  proportioned body).
- F5: DIP-14 and DIP-16 body length 19 -> 19.05, the MS-001 /
  TI nominal both packages genuinely share (TI drawing 4040049
  gives one 18.92–19.69 row for 14 and 16 pins alike — the
  identical length that prompted the audit is real).

Not changed (audit A-items, within a major vendor's range as
stored): DIP-20 / DIP-8 / DIP-18 lengths, DIP lead 0.5,
TQFP-144 (no standard variant found; no library user; Mingjie's
call, left in place).

Render sweep over all 93 library parts, pre vs post: 48 change,
45 byte-identical. The changed set is exactly the DIP-14 users
(24) + DIP-16 users (20) — the 0.05 mm F5 lengthening — plus
AT89S52 (F2+F3), 7805 and LM317 (F4), and ATmega328P. The
ATmega328P delta is F3 and only F3: its footprint dimensions
read 35.6 / 13.8 / 15.24 (length and row spacing untouched,
body width corrected); it does not become the skinny part
until the Library desk reassigns it to DIP-28N. DIP-24 has no
library user (verified), so F3's DIP-24 half is catalogue-only.
Share links are unaffected by construction (the codec stores
the package id string, never a table index) and by test:
pre-change AT89S52 / LM317 / ATmega328P links decode to
identical state and re-encode to identical fragments on the
new tree. The packages-suite test pins all five values,
DIP-28N's presence/shape and the count (76).

## Audit Batch C3 — all-sizes UI: top-bar undo/redo + share/download, image field/note agreement, one link length, keyboard splitter, shorter Share messages (2026-12-24)

The code/UI review's all-sizes table, verified item by item
against current main first (Playwright, 1440x900, LM358 landing);
every item still reproduced. The ⓘ-button item from the same
table was already fixed by 1c6a105 (verified in Batch C1) and is
not part of this bundle.

- (1) Undo/Redo moved to the top bar. They act on the global
  history but lived only in the Pins section header. The pair
  moves (not copies) into the nav as ordinary .navBtn icon
  buttons after Highlight — same ids, so syncUndoButtons, the
  click bindings and Ctrl/⌘+Z / Shift+Z / Ctrl+Y are untouched;
  disabled state tracks history position in the new home, and
  Read-Only hides them with the rest of the nav. This supersedes
  the 2026-12-22 section-header entry's placement of undo/redo
  in the Pins title bar (the audit's explicit prescription);
  the Pins header keeps sort / Remap / EP.
- (2) Share + Download in the edit-mode top bar. The read-only
  link copy icon and the Download menu existed in the nav but
  were display:none outside Read-Only. Only #editBtn (the
  exit-read-only button) stays mode-gated now; the copy icon
  and the SVG/PNG download menu show in edit mode too. The
  Share section's settled 3+3 grid is not duplicated into the
  nav, and the Share status still lives in the Share section.
- (3) Image field/note agreement. Root cause: the field showed
  state.image.name only, and a loaded image with no file name —
  LM358's embedded SVG (name ""), any link copy (names never
  travel in links) — left the field empty, so its placeholder
  read "No image" while the note said "Image loaded". The
  field now falls back to "Embedded image" whenever an image
  is loaded under no name; empty field ⇔ no image, on the
  landing part and across upload / remove / replace.
- (4) One link length. There were three numbers: #status
  counted the fragment alone (6,629), #linkLen counted base +
  fragment but missed the "#" (6,662), and the copied link is
  6,663. Both readouts now count the full link as copied:
  #linkLen's totals include the "#" (urlBase + 1, so the
  16,000 budget comparison is honest too) and #status reports
  linkFor(false).length.
- (5) Keyboard splitter. The drag handle is now a focusable
  role="separator" (tabindex 0, aria-orientation vertical,
  aria-valuemin/max = the 350/1000 clamp, aria-valuenow =
  current width). ArrowLeft/Right step 10px (Shift: 50px;
  Left widens the panel), Home/End hit the clamps; keys and
  drag land on the same --panelW + stored panelW pair, so a
  keyboard-set width persists across reload exactly like a
  dragged one. Drag behaviour and clamp expressions unchanged.
- (6) Shorter Share messages (routine success/status only;
  error and warning copy untouched, errors still full via
  showError): "Share link ready (N chars) — nothing is stored
  on a server." -> "Share link ready (N chars)." (the panel
  footer already carries the nothing-stored line); "Editor
  link copied — it opens this exact pinout, editable." ->
  "Editor link copied."; "Read-only link copied — it opens
  this pinout distraction-free, with Edit to change it." ->
  "Read-only link copied."; "JSON v1 downloaded — reopen it
  any time with Import in the nav bar." -> "JSON downloaded.";
  the image-included boxes and the #linkLen readout drop
  their trailing explanatory sentences ("Anyone opening it
  sees the full chart, image included." etc.) and say
  "chars" for "characters".

Gate: check.sh 170/170 on the staged tree (new audit C3 test;
the nav button-base count pin moves 10 -> 12 and the B3 /
section-header / image-field pins follow the moves above;
the C3 pins fail on the pre-fix tree, 165 pass / 5 fail).
Playwright 27/27 on the real page: nav Undo/Redo undo/redo a
part-name edit and Ctrl+Z still works; copy icon + download
menu visible and functional in edit mode, hidden/shown
correctly in Read-Only; LM358 field reads "Embedded image"
against the "Image loaded" note, upload shows the file name,
remove returns to "No Image"; status number == linkLen number
== location.href length (6,663); splitter arrows resize
460 -> 470 -> 450 with aria-valuenow + storage following, and
the width persists across reload; no horizontal scroll at
320/390 portrait or 844 landscape; zero page errors.

## REVERTED: multi-row spec renderer wrap (5683c32) — the multi-row spec is data, not renderer logic (2026-12-24)
Mingjie, in the Library chat (2026-12-24 18:40 MST): "No! You
need to revert the multiple row commit. What I asked was break
the spec into multiple rows in the spec strip field, it's a
multiple row control. No feature change, just update library
to make it. Also, we should not hard code logic to make
certain content smaller, that's not fair for user."
- Commit 5683c32 is reverted in full: js/render.js returns to
  the pre-bundle spec rendering (single-line spec, font shrinks
  to fit, no wrap algorithm, no "Drawing: ..." credit split —
  no content-specific sizing anywhere in the renderer). The
  reverted render.js is byte-identical to 55a0d9f's; the diff
  against current main was exactly the bundle's five spec
  hunks, nothing else.
- tests/render.mjs: the bundle's wrap test is removed and the
  alignment test's EP-squeeze alternative (added by the bundle
  for the wrapped USB-B 3.0) is restored to its pre-bundle
  pin. The C3 image-field pin in the same file is untouched.
- Everything that landed after 5683c32 is preserved unchanged:
  Batch C #2 (41b7c3a), package fixes F1-F5 (ca87a60), the
  Library ATmega328P -> DIP-28N reassignment (cea2743), and
  Batch C3 (2d4a8f3). No library file is touched.
- Verification sweep (identical current part states fed to
  each renderer): renderer isolation — the current tree with
  ONLY js/render.js swapped to 55a0d9f's renders all 93 parts
  byte-identical to this reverted tree, so the revert is
  exact and nothing else in the renderer moved. Against
  current main (2d4a8f3) exactly 26 parts' renders change:
  the bundle's 26, minus 7805, plus ATmega328P. 7805 no
  longer differs because F4 (ca87a60) widened the TO-220-3
  body, so its 44-char spec fits at full size under both
  renderers (canvas 1288 wide either way). ATmega328P newly
  differs because cea2743 moved it to the skinny DIP-28N,
  whose narrower pinout made the wrap fire (1620 wide
  wrapped; 2222 with the restored single line). The other 67
  parts render byte-identical to current main. (Renders from
  the full 55a0d9f tree differ on 8 more parts — traced to
  the F4/F5 package dimensions in data.js, not the spec
  code.) check.sh green on the staged and pushed trees;
  Playwright on the real page: USB Type-C's spec is one
  shrunken line again (canvas back to 3828 wide), zero page
  errors.
- The multi-row spec itself now belongs to the Library desk
  as DATA: author line breaks in the parts' spec fields (the
  spec strip is a multiple-row control), which the restored
  single-line-per-author-line renderer already honours.

## One-sided content box: data-content-* describe the cropped canvas (2026-12-24)
Mingjie approved this one app-code fix in the Library chat
("Ship the Micro-B", 2026-12-24) as the prerequisite to the
Library desk's baked-rotation Micro-B push: a bug correction
that moves no rendered geometry, inside his "library change
only, no feature change" limit.
- THE BUG (bisected by the Library desk, reproduced here):
  a one-sided L/R band trips the alignment test's
  data-foot-w == round(data-content-w/6) — the staged Micro-B
  (band moved to the left column) failed check.sh 168/169 on
  exactly that assertion (footW 619 vs round(3657/6) = 610).
  Root cause: js/render.js wrote data-content-w from the
  PRE-crop symmetric canvas (contentW = W - 2*contentX), but
  in a one-sided (cropFlush) layout the crop cuts that canvas
  down to the body + margins, and the flush footer derives
  footW from the CROP width (cropW/6). The emitted box's far
  edge sat past the crop (right inset 7, not 50, on the
  staged part). Any one-sided band triggers it; the corpus
  had none whose numbers broke the coincidence, so it stayed
  latent (28 of 947 swept renders carried a wrong box,
  incl. the shipping USB connectors at turned orientations
  and ESP32/Pico at 90/180/270).
- THE FIX (emit site only, js/render.js): in a cropFlush
  render, data-content-x = cropLeft + sideMargin and
  data-content-w = cropW - 2*sideMargin — the post-crop
  content box, one side margin inside the crop on both
  sides, so the attributes mean the same thing in every
  layout (the title-centre identity cx + cw/2 = titleCx
  now holds for flush parts too). Symmetric layouts never
  enter cropFlush and the formulas reduce to exactly
  contentX/contentW there; the Notebook theme never enters
  cropFlush either. No painted geometry reads these
  attributes — their only consumers are the test suites.
  The alignment test's footW assertion states the flush
  basis explicitly for one-sided states (auto footW =
  round((cw + 2*side)/6) = cropW/6, the renderer's own
  flush rule), and a new regression test pins the post-crop
  box on synthetic one-sided fixtures in both directions
  (fails on the pre-fix tree at the right-inset assertion).
- VERIFIED: sweep of 3,781 renders (all 93 library parts +
  the generic example x views x footPos/legendPos combos x
  all 25 themes x orientations, plus one-sided/two-sided/
  quad/image/header fixtures and the staged Micro-B) —
  ZERO renders differ beyond the data-content-x/w values;
  post-fix, all 947 invariant-checked renders sit exactly
  one margin inside the crop on both sides (28 violated
  before). The Library desk's exact gate — the staged
  Micro-B part + regenerated index on this tree — passes
  check.sh in full (the part has since landed as 0ac9293,
  byte-identical to the staged file and to the gate regen).
  Playwright on the real page (base vs fixed code, staged
  part loaded from the Library): chart markup identical
  apart from the two attributes, chart screenshot
  byte-identical (32,996 bytes), insets 50/50, zero page
  errors. Staged Micro-B after the fix: content-x 58
  (unchanged), content-w 3657 -> 3614, footW 619
  (unchanged), viewBox 8 0 3714 1728 (unchanged).

## Audit Batch D #1: dead-code removal + README seven steps (2026-12-24)

NO BEHAVIOUR CHANGE — deletion of provably-dead code and a docs
correction only; no feature, geometry or visible change of any
kind. Every candidate was verified individually against current
main (the audit's counts were taken at 6d98768 and are stale);
anything load-bearing, dynamic or behaviour-adjacent was KEPT.

- Unused imports: 307 named imports scanned across js/ and
  js/editor/; 12 candidates, 9 were `$` false positives (the
  helper IS used — e.g. blockint.js calls $("panel")). Removed
  exactly 3: `selectedSet` from app.js (sets.js's own binding,
  unused in app.js; `setSelectedSet` kept), `CUSTOM_AUTO_KEYS`
  from codec.js (format.js uses its own), `lastSnapAt` from
  editor/sets.js (only the setter is used there).
- Unused CSS classes: 312 classes defined, 29 candidates.
  Removed 27 (63 lines): addFn, badgeGhost, badgeInput,
  badgePrev, blockDimRow, blockInput, blockSizeRow, chipEditor,
  cpGrid, customBtn, dashIcon, imgAlign, imgBtnRow, imgChecks,
  leadTag, markingRow, padRow, paletteWrap, popBadgeColor,
  popGrid, popPreview, popSetCount, popTitle, remapToggle,
  setEditRow, setRow, sizeLabel — each with zero references in
  HTML, JS (incl. classList and template strings), tests,
  scripts, docs and library data. KEPT: fmtB / fmtI — built
  dynamically in editor/layout.js ("fmt" + glyph, glyph B/I),
  exactly the trap the audit flagged.
- Unused symbols: `pinFns` (js/data.js) and `SIDE_BITS`
  (js/model.js) removed — zero references anywhere in the repo
  (code, tests, docs). `effectiveRightOrder` KEPT: it is used
  by tests/format.mjs for live model behaviour, per the audit
  note (test-only, flagged, not forced).
- Identical-branches ternary in render.js: branches verified
  byte-identical (`sgn < 0 ? chipX(lastCol + 1) :
  chipX(lastCol + 1)`), collapsed to `chipX(lastCol + 1)`.
- render.js comment trim: the file's comments are overwhelmingly
  current-behaviour "why" documentation with history woven in;
  per the conservative rule (mixed = keep) only pure-history
  fragments were touched — 1 line removed (a dated parenthetical
  whose rule is fully stated by the lines above it) and 3 dated
  clauses trimmed ("(prototype v6)", "36 since 2026-12-23",
  "(the e262ce8 fix, kept)"); one dated sentence reworded to its
  current-behaviour half (legacy Underline stripping).
- README: "Five steps" corrected to the UI's actual seven —
  Part → Package → Image Overlay → Function Sets → Pins →
  Display → Share (mirrors index.html step titles 1–7).

VERIFIED: full-corpus sweep (all 93 library parts + generic
example × views × footPos/legendPos × all 25 themes ×
orientations + synthetic one-sided/quad/image/header fixtures;
3,781 renders) — every render BYTE-IDENTICAL pre/post, no
exceptions. Playwright on the real page, base vs work: landing,
library load + 74HC00 replace, part-name edit + nav undo/redo,
Copy Link fallback dialog, image upload (note text identical),
splitter keyboard (aria-valuenow identical), phone 390 (no
h-scroll) — all identical, editor screenshot byte-identical,
zero page errors on both. check.sh 170/170 (count unchanged;
no test was dead code).

## Audit Batch D #2: duplication unification (2026-12-24)

NO BEHAVIOUR CHANGE — internal refactoring only: the same
logic, written once instead of twice. Each audit item was
verified against current main first; an item whose copies
differ in ANY observable way was NOT unified and is recorded
below as a flagged divergence for Mingjie's decision. This
bundle contains no feature, geometry or visible change of
any kind.

UNIFIED (copies proven semantically identical first):

- Draft saving (app.js / editor/files.js): the two draftV3
  writes carried the identical payload
  ({ version: 3, frag, state, view } via storeSet) under the
  identical gate (render's early return on
  !startupResolved || !draftEdited is the De Morgan twin of
  updateShareLink's if (startupResolved && draftEdited)); they
  differed only in where the frag came from. app.js's
  saveDraft(frag) is now the one exported write; render passes
  the current hash frag, updateShareLink passes the frag it
  just encoded. files.js's now-unused draftEdited /
  startupResolved imports are gone. (The startup
  legacy-migration draftV3 write is a separate one-time
  rescue with a different payload — untouched.)
- Side lists: the literal ["top", "left", "right", "bottom"]
  was retyped at 10 sites — format.js x6 (sidesToStore's
  default, rederiveSides, the sidePins4 and sideOrder4 key
  sets, the sides validation + filter), codec.js x3
  (sidePins4 / sideOrder4 tuple writers, the slot-24 sides
  decode) and editor/pins.js x1 (the drag-commit default
  comparison). Every site only reads the list (filter / map /
  every / includes / join comparison); all now use the
  imported SIDE_KEYS from model.js, and format.js's
  SIDE_DIR_KEYS export is SIDE_KEYS itself under that
  vocabulary's name (its consumers — codec.js's sideDir bit
  weights among them — read the same order, all read-only).
  NOT unified, by design: ["left", "bottom", "right", "top"]
  in app.js and render.js and model.js's WALK (the editor
  display / band-walk order — a different order, not the
  canonical list), model.js's SIDE_CYCLE (a rotation cycle),
  the ["left", "right"] / ["top", "bottom"] pairs and the
  ["left"] pick (different membership), SPACING_KEYS (a
  different vocabulary), and the side names inside
  error-message prose (text, not code lists).
- Comment chip (render.js): the L/R band path and the turned
  T/B band path each drew the comment chip inline. The two
  copies were evaluated verbatim over a 576-case fixture
  matrix (themes x redact on/off x pin parity x comment
  lengths x lastCol x side): identical output given the same
  x — the bodies differ only in whitespace and in how x is
  computed (the L/R copy's + CHIP_W - w term is 0, since
  w = CHIP_W). One commentChip(x, cy, pin, comment) beside
  chip/badge now draws it; each path passes its own x
  (fnX(lastCol + 1) / chipX(lastCol + 1)).
- Remap button state (app.js): the aria-pressed + .on pair
  for #noRemapView was written at three sites — load,
  buildEditor and the B1 click handler — as the identical
  two statements reading the module view. One syncRemapView
  helper now holds the pair (the pinned write lines verbatim,
  same order); all three sites call it. The button's other
  facet (disabled + tip) was already single-sited in
  syncRemapControl and is untouched. Traced flows: initial
  load (load's call, then buildEditor's — same value twice,
  as before), library replace / import / + New (all through
  load), undo/redo (restore -> buildEditor), the Remap toggle
  (flip, then the sync, then the restoring render — order
  unchanged).

SKIPPED — DIVERGENT (flagged for Mingjie; both copies kept):

- currentEp (app.js) vs epAvailable (format.js): NOT the
  same predicate. Over a harness matrix (every catalogue
  package, an unknown id, and Custom x every pkgCustom
  shape) they agree on 85 combinations and diverge on
  exactly one region: a Custom state with NO type —
  pkgCustom null / absent / {} / type "" / type undefined.
  There currentEp deliberately treats the missing type as
  SOIC-like (its || !type clause) and returns the EP
  descriptor { varies: true } (truthy: the editor shows the
  EP option); epAvailable returns false (canonicalize would
  clear a stale ep flag). They also differ in kind:
  currentEp returns the descriptor object its callers read
  (.size / .inherent for the Package size rows), epAvailable
  is the boolean projection. Unifying either way flips one
  side's answer for typeless Custom states — a behaviour
  change, so it waits for a ruling: should a Custom package
  with no type yet count as EP-varies (editor's current
  answer) or as no-EP (canonicalize's current answer)?
- SVG safety rules (editor/image.js upload vs format.js
  import): NOT unified — neither rule set is a subset of
  the other, and the difference is security-relevant.
  Upload is a DOM whitelist REBUILD: only the SVG_TAGS
  elements survive (plus gradients rebuilt from validated
  stops/attrs, href inheritance resolved internally), only
  whitelisted attributes with per-value validators, style
  CSS parsed and converted to validated presentation
  attributes (never copied), and clips / masks / filters /
  patterns / <use> / <image> / foreignObject / animations
  dropped WITH a visible warning. Import is a byte-level
  REGEX GATE on the stored data URI: after exempting
  same-document url(#id) paint refs, it REJECTS the whole
  file if the bytes match <script, <metadata, on*=, href=,
  any other url(, or javascript: — and passes everything
  else through byte-for-byte. Observable divergences:
  (1) an SVG carrying <metadata>, an on* handler or an
  href: upload cleans it and loads (warning if parts
  dropped); import refuses the file outright. (2) An SVG
  carrying constructs outside the whitelist with no
  href/handler/url — <animate>, <foreignObject>, <switch>,
  a <style> element's raw CSS, non-whitelisted elements or
  attributes: import accepts and stores them verbatim;
  upload drops them (with warning) and stores different
  bytes. Unifying toward the sanitizer would make import
  silently rewrite/accept files it rejects today (and
  canonicalize is environment-pure — no DOM); unifying
  toward the regex would make upload reject files it
  cleans today and stop preserving gradients. Ruling
  needed before either direction.

Tests: two audit-#3/storage assertions re-pinned to the
unified shape (files.js routes through saveDraft); one
added test pins the unifications (single draft payload
write, single remap pair with three call sites, no
retyped side list in format/codec/pins, SIDE_DIR_KEYS ===
SIDE_KEYS, one commentChip definition with two calls).

VERIFIED: full-corpus sweep (all library parts + generic
example x views x footPos/legendPos x all 25 themes x
orientations + synthetic one-sided/quad/image/header
fixtures + comment-bearing fixtures on L/R pins and on
all four bands of quad parts, Redacted included): 3,664
renders, every one BYTE-IDENTICAL pre/post, no
exceptions; canonical JSON text and encoded share links
byte-identical for all 94 parts, cross-decode identical.
Playwright on the real page, base vs work — every
measured value identical, zero page errors on both:
draft save/restore across reload (edit -> reload
restores; a differing link visit shows the linked part
and leaves the draft intact), remap toggle + button
state after load / library replace / undo / redo,
CP2102 (EP) render + editor state, comment chips in the
chart and Pins editor, SVG upload (gradient kept;
script-bearing file cleaned — no script reaches the
chart, same note text), phone 390 no horizontal scroll.
check.sh 171/171 on the staged tree (170 + the one added
pin). HEAD MOVED during this bundle (5ff9d38 -> 35beb93,
Library desk: 14 new parts + the spec-rows data updates +
a packages-test update — no app-code file touched), so
the bundle was ported onto the new head and the FULL
gate re-run on the union tree: sweep 4,168 renders over
the current 108 parts, 0 diffs; JSON / link / cross-
decode 0 diffs; the Playwright matrix identical again;
check.sh 170 passed / 1 failed, where the one failure
is the pre-existing Micro-B alignment pin (USB Micro-B
Receptacle (USB 2.0), legend+spec footer centring) —
verified failing IDENTICALLY on the unmodified head
35beb93 (169/1 there): it is the Library desk's waived
Micro-B item from the baked-rotation ship, outside this
bundle's scope; this bundle neither causes nor fixes
it, and changes no test's status.

## Claude-review package fixes: QFN-28-5x5 appended, DIP-24N / DIP-4 corrected, CH32V203 + DAC family labels (2026-12-24)

From Claude's package-dimension review
(user/files/Muse_Package_Dimension_Changes.md), each item
independently verified against a primary source before
applying (verification in pa-claude-pkg-review/REVIEW.md);
where the review and the verification differ, the
verification's value is stored.

- C1: QFN-28-5x5 appended LAST in PACKAGES (append-only;
  package ids are share-link vocabulary). The CP2102 is a
  28-pin QFN 5x5 mm, 0.5 mm pitch (Silicon Labs CP2102
  datasheet), but the catalogue's only QFN-28 was the WCH
  4x4 / 0.4 entry it shared with CH591F/CH592F. The new
  entry carries no note (the existing entry's "45° diamond
  layout" note is a CH59x trait). QFN-28 itself is
  unchanged, byte for byte. The CP2102 part moves to the
  new package in a separate Library-desk change (C2),
  sequenced after this one; until then CP2102 renders
  exactly as before.
- C3: DIP-24N body length 30.5 -> 31.75 mm. The review's
  31.8 was an estimate from a distributor maximum; the
  Analog Devices drawing N-24-1 (24-lead narrow PDIP,
  JEDEC MS-001) gives 31.24 / 31.75 / 32.51, and the
  catalogue stores exact nominals, so 31.75 is stored.
  The old 30.5 was below the drawing minimum. Width stays
  6.35 (the drawing nominal). Only user: MAX7219, whose
  footprint lengthens accordingly.
- C4: DIP-4 body 6.35 x 5.1 -> 6.5 x 4.6 mm (Sharp
  PC817X datasheet, Sheet No. D2-A03101EN: 6.5 ± 0.5
  across the rows, 4.58 ± 0.5 along them). Only user:
  PC817.
- Label maps: LIB_FAM_LABELS gains ch32v203: "CH32V203"
  and dac: "DAC" (the Library desk's Tier 2 families;
  the tree previously showed the Title-Case fallback
  "Ch32v203" / "Dac").

Tests: packages count pin 76 -> 77; value pins for
QFN-28-5x5 (plus a guard that QFN-28 is unchanged),
DIP-24N 31.75 and DIP-4 6.5 x 4.6; an editor-suite pin
that both family labels resolve via the map.

VERIFIED: render sweep over the full corpus (all library
parts + generic example, default + no-remap views +
orientations) — the ONLY changed renders are MAX7219
(C3) and PC817 (C4); CP2102 and the QFN-28 users
CH591F/CH592F are byte-identical. Playwright on the real
page: the package picker lists QFN-28-5x5 at 5x5 / 0.5,
a blank QFN-28-5x5 state renders 28 pins + EP, the
Library tree shows "CH32V203" and "DAC", MAX7219 and
PC817 footprints show the new body sizes, zero page
errors. Test-status disclosure: against the base this
bundle was built on (380ac49), the only failing test
was the PRE-EXISTING Micro-B alignment pin (USB Micro-B
Receptacle (USB 2.0), legend+spec footer centring — the
Library desk's waived item from the baked-rotation
ship), failing identically with and without this bundle;
this bundle neither caused nor fixed it. HEAD MOVED
before the push (380ac49 -> ad9bfd0, Library desk:
spec-rows data updates, library files only), and that
ship itself resolved the Micro-B pin — the bundle was
ported onto ad9bfd0 and the full gate re-run there:
check.sh fully green, no test changes status.

## QFN-28-4x4-045: the ATmega328P 28M1 VQFN package, appended (2026-12-24)

Urgent single-entry catalogue addition, on Mingjie's direct
instruction ("ask the function thread to build as urgent
delivery"), for the Library desk's approved ATmega328P QFN
part. Source: Microchip DS40002061A, package 28M1 — VQFN-28,
body 4.0 × 4.0 mm, pitch 0.45 mm, exposed pad 2.4 × 2.4 mm,
28 pins, 4 sides.

The existing QFN-28 (4×4, 0.4 mm pitch, serves CH591F /
CH592F) is NOT changed by one byte — package ids are frozen
wire vocabulary, so the new package is a separate entry
APPENDED at the end of PACKAGES, after QFN-28-5x5 (the
Claude-review bundle landed while this bundle was in
flight, so the count goes 77 -> 78, and that bundle's
"appended LAST" test pin now reads second-to-last):

  { id:"QFN-28-4x4-045", ep:"inherent", type:"QFN",
    aliases:["QFN-28 · 4×4 · 0.45"], pins:28, sides:4,
    body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.45 mm",
    lead:"0.22 mm" }

ID choice: "QFN-28-4x4-045" follows the size-suffixed
variant pattern (QFN-28-5x5, TQFP-32-5x5, LQFP-64-10x10)
and adds the pitch, because the body alone does not
disambiguate from QFN-28 — the 0.45 pitch is the defining
difference, and the alias carries it too ("QFN-28 · 4×4 ·
0.45"). Field conventions follow the existing QFN entries:
type "QFN", ep "inherent" (QFN EPs are inherent in this
catalogue), span == body (QFN semantics, cf. QFN-32 /
QFN-28). Lead: the QFN rows use lead = pitch / 2 (0.4 ->
0.2, 0.5 -> 0.25); 0.45 / 2 = 0.225 rounds to the
catalogue's standard 0.22 mm step (the value the 0.5-pitch
LQFP-48 / TQFP-48 / MSOP-10 rows already use).

EP SIZE NOTE for the Library desk: catalogue QFN entries
record EP as "inherent" with NO size — the ep field only
carries a size string for the optional-EP leaded families.
The 28M1's 2.4 × 2.4 mm pad therefore cannot live in this
catalogue entry; the Library part data must carry the EP
size (2.4 × 2.4) itself.

Verification: packages.mjs count pin 77 -> 78 plus pins on
the new entry's id/body/pitch/lead, a pin that it sits
LAST, and the QFN-28 guards from the Claude bundle intact.
Render sweep over the full library corpus: no existing
part's render changes (the new entry has no users yet).
Playwright: the picker lists QFN-28-4x4-045 at 4×4 / 0.45
and a blank 28-pin state on it renders a clean QFN
(28 pins + EP, no NaN).

Test-status disclosure for this bundle: HEAD MOVED while
the bundle was in flight (ad9bfd0 -> 3297080, Library
desk: USB spec-rows data, library files + the
Claude-review bundle). The bundle was ported onto 3297080
and the full gate re-run there. On the pristine 3297080
tree, check.sh reads 171 passed / 1 failed — the failure
is "alignment geometry ... USB Mini-B Receptacle
(USB 2.0) left/left right margin = spacing", which
arrived with that Library data push and is outside this
bundle's scope. With this bundle applied the suite reads
identically (171/1, same single failure); every packages
assertion passes, and this bundle changes no test's
status. On the previous head (ad9bfd0), where the bundle
was first staged, check.sh was fully green (171/171).

## Tier 2 famous-MCU package blockers: QFN-56, QFN-60, QFN-48-6x6 appended; PLCC-52 opens the PLCC family (2026-12-24)

Package additions requested by the Library desk on
Mingjie's instruction ("Ask the function thread to add the
Tier 2 required package first"). All entries APPEND-only at
the end of PACKAGES (ids are frozen wire vocabulary); no
existing entry changes by one byte. Count 78 -> 82.

QFN-56 — Raspberry Pi RP2040 (bare chip). Source: RP2040
Datasheet §5.1 (QFN-56 package): body 7.0 × 7.0 mm BSC,
pitch 0.400 mm BSC, 56 pins, exposed pad D2/E2 3.1 × 3.1 mm.

  { id:"QFN-56", ep:"inherent", type:"QFN", aliases:[],
    pins:56, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm",
    pitch:"0.4 mm", lead:"0.2 mm" }

QFN-60 — Raspberry Pi RP2350 (RP2350A/RP2354A). Source:
RP2350 Datasheet §14.1 (QFN-60 package): body 7 BSC ×
7 BSC, pitch e 0.400 BSC, 60 pins, exposed pad D2/E2
3.350 / 3.400 / 3.450 (3.4 nominal).

  { id:"QFN-60", ep:"inherent", type:"QFN", aliases:[],
    pins:60, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm",
    pitch:"0.4 mm", lead:"0.2 mm" }

QFN-48-6x6 — Nordic nRF52832. Source: nRF52832 Product
Specification, QFN48 mechanical drawing: body 6.00 ×
6.00 mm, pitch 0.40 mm, 48 pins, exposed pad D2/E2
4.6 × 4.6 mm. (Distributor pages saying 0.50 mm pitch
are wrong; the product specification's drawing says
0.40.) The catalogue's QFN-48 is 7 × 7 mm at 0.5 mm
pitch — the nRF52832 differs in body AND pitch, so it
gets its own entry, id and alias following the
QFN-28-5x5 size-suffix pattern; QFN-48 itself is
untouched (guarded by a test pin).

  { id:"QFN-48-6x6", ep:"inherent", type:"QFN",
    aliases:["QFN-48 · 6×6"], pins:48, sides:4,
    body:"6.0 × 6.0 mm", span:"6.0 mm", pitch:"0.4 mm",
    lead:"0.2 mm" }

Lead convention: all three use the catalogue's 0.4-pitch
QFN lead 0.2 mm (the QFN-20 / QFN-28 / QFN-40 pattern;
the RP datasheets' terminal width b nominal is 0.18 —
the catalogue pattern governs, as with QFN-28-4x4-045's
0.22). EP sizes are recorded here only: catalogue QFN
entries carry ep "inherent" with no size (see the
QFN-28-4x4-045 entry), so if a Library part needs its
exact pad (RP2040 3.1, RP2350 3.4, nRF52832 4.6), the
part data must carry it.

PLCC-52 — Motorola 68HC11 / MC68HC805B6. Mingjie's
ruling, verbatim: "PLCC requires a separate family."
PLCC is therefore a NEW catalogue family (type "PLCC"),
never modelled as QFN or any existing family. Source:
JEDEC MS-018 square PLCC (Amkor DS293 PLCC data sheet,
drawing 00060): body 0.752" = 19.1 × 19.1 mm, pitch
1.27 mm, lead width 0.43 mm; span 20.07 mm is the
overall width across the J-lead outer faces, so span
keeps the catalogue's leaded-package semantics
(tip-to-tip, cf. LQFP). NOTE: the research request
cited "JEDEC MS-016" — MS-016 is the RECTANGULAR
32-lead PLCC outline; the square 52-lead outline is
MS-018. The values above are MS-018's. No EP (the ep
field is omitted, as on DIP).

  { id:"PLCC-52", type:"PLCC", aliases:["PLCC52"],
    pins:52, sides:4, body:"19.1 × 19.1 mm",
    span:"20.07 mm", pitch:"1.27 mm", lead:"0.43 mm" }

PLCC plumbing — purely additive, proven by the render
sweep (every existing part byte-identical):
- Picker family: PKG_FAMILIES is derived from PACKAGES
  types, so the PLCC family appears in the editor's
  Family select with no editor change. The taxonomy
  test pin goes from ten families to eleven.
- Chart: the standard four-sided arrangement (sides
  drives it, as for QFP); pin 1 takes the standard
  corner dot every non-diamond quad package uses.
- Footprint: J-leads curl under the body, so the top
  view shows only the true protrusion past the body
  edge — (span − body) / 2 = 0.485 mm per side. The two
  stub computations (footprintBox, footprintGroup) gain
  a PLCC-keyed branch using exactly leadLen, without
  the QFP max(leadLen, 14) visibility floor; no other
  family's branch is touched, and no existing entry has
  type "PLCC", so no existing render can change.
- CUSTOM_PKG_TYPES is untouched (frozen wire
  vocabulary): like DFN, PLCC is a catalogue family
  with no custom type of its own.

Verification: packages.mjs count pin 78 -> 82 plus
value pins on all four entries, a QFN-48 guard, the
earlier append pins re-indexed, and PLCC-52 geometry
pins (pin span fits the body; J-lead protrusion under
0.5 mm per side). Render sweep over the full library
corpus: no existing part's render changes (the new
entries have no users yet). Playwright: the picker
lists all four entries with correct readouts; blank
states on each render cleanly (correct pin counts,
Pin 0/EP on the QFNs, no NaN); a blank PLCC-52 state
is screenshotted (full chart + footprint close-up) for
Mingjie's judgement of the new family's drawing.

## ch32fun typicals package blockers: seven QFN entries appended, QSOP-24/-28 ride the SSOP type; ch32 family labels completed (2026-12-24)

Package additions requested by the Library desk under
Mingjie's standing "missing packages = urgent delivery"
instruction, for the approved ch32fun typicals build. All
entries APPEND-only at the end of PACKAGES (ids are frozen
wire vocabulary); no existing entry changes by one byte.
Count 82 -> 91. Every value verified against the WCH
datasheet package chapter named per entry; where the
request's research numbers differed from the datasheet,
the datasheet won (QFN-12 pitch, below).

QFN-32-4x4 — CH32V006K8U6, CH32L103K8U6, CH573X,
CH32V007. Source: CH32V006DS0 V1.8 Ch.4 packages table
(QFN32 4*4mm, 0.4mm; corroborated by CH32V203DS0 V3.0
Ch.5, QFN32 for K8U7). The plain QFN-32 is the 5x5/0.5
form, so this body takes the suffixed id (QFN-28-5x5
pattern); QFN-32 itself is untouched (guarded).

  { id:"QFN-32-4x4", ep:"inherent", type:"QFN",
    aliases:["QFN-32 · 4×4"], pins:32, sides:4,
    body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.4 mm",
    lead:"0.2 mm" }

QFN-48-5x5 — CH582M, CH583M. Source: CH583DS1 V1.8
Ch.21 packages table (QFN48 5*5mm, 0.35mm) — the same
QFN48X5 form CH32V208DS0 lists at 5x5/0.35. The plain
QFN-48 (7x7, 0.5) is untouched (guarded by the existing
pins). Lead 0.18 follows the catalogue's fine-pitch
step for 0.35 pitch.

  { id:"QFN-48-5x5", ep:"inherent", type:"QFN",
    aliases:["QFN-48 · 5×5"], pins:48, sides:4,
    body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.35 mm",
    lead:"0.18 mm" }

QFN-12 — CH32V002D4U6, CH32X035D8U6, CH32V005 D-suffix.
Source: CH32V006DS0 V1.8 Ch.4 (QFN12 2*2mm, 0.4mm).
CORRECTION to the request: the pitch is 0.4 mm, not the
estimated 0.5 — 12 pins at 0.5 would not fit the 2x2
body's pin rows; the datasheet table is explicit.

  { id:"QFN-12", ep:"inherent", type:"QFN", aliases:[],
    pins:12, sides:4, body:"2.0 × 2.0 mm", span:"2.0 mm",
    pitch:"0.4 mm", lead:"0.2 mm" }

QFN-68 / QFN-88 / QFN-128 / QFN-60-6x6 — Source for all
four: CH32H417DS0 V1.9 Ch.4 packages table (p.139).
QFN-68 (CH32V307WCU6, CH32V208WBU6, CH32H417WEU6):
8x8mm, 0.4mm. QFN-88 (CH32H417MEU6): 10x10mm, 0.4mm.
QFN-128 (CH32H417QEU6): 12.3 x 12.3 mm, 0.35mm — the
12.3 body is as printed in V1.9, NOT a typo, and is
recorded verbatim. QFN60x6 (CH32H416RDU6,
CH32H415REU6): 6x6mm, 0.35mm.

QFN-60 disambiguation: two 60-pin bodies now exist.
The RP2350 entry holds the plain id QFN-60 (7x7, 0.4);
the H41x 6x6/0.35 entry is QFN-60-6x6 with alias
"QFN-60 · 6×6". Library parts must wire by id:
RP2350 -> QFN-60; CH32H416RDU6 / CH32H415REU6 ->
QFN-60-6x6.

  { id:"QFN-68", ep:"inherent", type:"QFN", aliases:[],
    pins:68, sides:4, body:"8.0 × 8.0 mm", span:"8.0 mm",
    pitch:"0.4 mm", lead:"0.2 mm" }
  { id:"QFN-60-6x6", ep:"inherent", type:"QFN",
    aliases:["QFN-60 · 6×6"], pins:60, sides:4,
    body:"6.0 × 6.0 mm", span:"6.0 mm", pitch:"0.35 mm",
    lead:"0.18 mm" }
  { id:"QFN-88", ep:"inherent", type:"QFN", aliases:[],
    pins:88, sides:4, body:"10.0 × 10.0 mm",
    span:"10.0 mm", pitch:"0.4 mm", lead:"0.2 mm" }
  { id:"QFN-128", ep:"inherent", type:"QFN", aliases:[],
    pins:128, sides:4, body:"12.3 × 12.3 mm",
    span:"12.3 mm", pitch:"0.35 mm", lead:"0.18 mm" }

QSOP-24 / QSOP-28 — CH32V006E8R6 + CH32V007 QSOP +
CH32V005E6R6 (24); CH32V203G8R6, CH32X035G8R6,
CH32L103G8R6 (28). Sources: CH32V006DS0 V1.8 Ch.4
(QSOP24 3.9*8.7mm, 0.635mm) and CH32V203DS0 V3.0 Ch.5
(QSOP28 3.9*9.9mm, 0.635mm). Span 6.0 mm is the JEDEC
MO-137 tip-to-tip nominal for the 3.9 body (the WCH
tables print body + pitch only). Lead 0.3 matches the
SSOP siblings. TYPE OUTCOME: QSOP rides the existing
SSOP type — QSOP is the same gull-wing shape as SSOP,
so no renderer/editor plumbing is needed at all; the
ids carry the QSOP name and the body/span/pitch fields
carry the true QSOP dimensions (3.9 body width, 0.635
pitch — both unlike the SSOP entries). No new family
was added, so the taxonomy family-list pin is
unchanged; if Mingjie wants QSOP as its own picker
family (the PLCC precedent), the type split is a
follow-up decision, not a requirement of these parts.

  { id:"QSOP-24", type:"SSOP", aliases:[], pins:24,
    sides:2, body:"3.9 × 8.7 mm", span:"6.0 mm",
    pitch:"0.635 mm", lead:"0.3 mm" }
  { id:"QSOP-28", type:"SSOP", aliases:[], pins:28,
    sides:2, body:"3.9 × 9.9 mm", span:"6.0 mm",
    pitch:"0.635 mm", lead:"0.3 mm" }

LIB_FAM_LABELS (js/editor/package.js): the ch32fun
ship (library 119) introduced family slugs with no
label, which fell back to Title-Case (Ch32v002, ...).
Added, in the map's established style, read from the
shipped tree's library/index.json family values:
ch32l103 "CH32L103", ch32v002 "CH32V002", ch32v004
"CH32V004", ch32v005 "CH32V005", ch32v006 "CH32V006",
ch32v103 "CH32V103", ch32v208 "CH32V208", ch32v307
"CH32V307" (the shipped slug is ch32v307, not the
ch32v30x the request expected), ch32x033 "CH32X033",
ch32x035 "CH32X035", ch57x "CH57x", ch58x "CH58x",
ch641 "CH641". After this change ZERO ch32 slugs in
the shipped tree fall back to Title-Case (verified by
listing every family in library/index.json against
the map).

Verification: packages.mjs count pin 82 -> 91 plus
value pins on all nine entries, guards that QFN-32,
QFN-48 and QFN-60 are unchanged, and the PLCC-52 /
append-order pins re-indexed; editor.mjs label pin
extended with all thirteen slug->label pairs. Test
status: the suite reads 171 passed / 1 failed with
this bundle — the one failure is the pre-existing
USB Mini-B alignment pin (fractional canvas width,
Library USB rollout data), verified failing
identically on the pristine base without this bundle;
this bundle changes no test's status. Render
sweep over the full library corpus: no existing part's
render changes (the new entries have no users yet).
Playwright: the picker lists each new entry with the
correct readout; blank states render cleanly (pin
counts, Pin 0 on the QFNs, no NaN); the Library tree
shows the new CH32 labels with no Title-Case fallbacks.

Addendum (naming audit #2, folded into this same
prepared tree before the push so one push carries
everything): the thirteen ch32 pairs above were
re-verified against the audit verbatim — all match.
Label-map additions from the audit, all in
js/editor/package.js, additions only (no existing
entry changes value): LIB_CAT_LABELS gains cpu
"CPU" (the famous-MCU build's new category);
LIB_VENDOR_LABELS gains ti "TI", nxp "NXP",
mos-technology "MOS Technology"; LIB_FAM_LABELS
gains the famous-MCU pre-clearance — esp8266
"ESP8266", mcs48 "MCS-48", msp430 "MSP430", stm8
"STM8", lpc1100 "LPC1100", tms1000 "TMS1000", pic12
"PIC12", pic18 "PIC18", pic24 "PIC24", psoc1
"PSoC 1", efm8 "EFM8", rl78 "RL78" — plus the held
Tier 2 slugs pre-cleared so they land right: 68hc11
"68HC11", 68hc805 "68HC805", rp2040 "RP2040",
rp2350 "RP2350", nrf52 "nRF52" (Nordic's styling),
dspic33 "dsPIC33" (Microchip's styling). Hygiene
pins (these slugs already displayed correctly via
the libLabel fallback; pinning them freezes the
settled labels against a future slug rename — the
resolved label for each is byte-identical before
and after, verified by resolving both trees' maps):
LIB_FAM_LABELS 8051 "8051", audio "Audio",
darlington "Darlington", display "Display", flash
"Flash", motor "Motor", optocoupler "Optocoupler";
LIB_VENDOR_LABELS winbond "Winbond". The editor.mjs
label pin is extended to cover every new pair.

## EP always centred: clearance is the layout margin, footer grows (2026-12-24)

Mingjie's ruling (2026-12-24, verbatim): "If the ground pin
reaches the top of the legend, the minimum space kept should
be the margin defined in the layout. The IC preview and
legend+spec should always vertically centered." Restated the
same evening: "Squeeze as close as possible. The minimum
margin should be the value defined in layout."

- The margin is SP.footerGap (default 50): it is the layout's
  margin for exactly this boundary — everywhere else the
  footer top already sits at pinoutBottom + SP.footerGap, and
  the squeeze's own candidate row derives from it. The other
  candidate, legendSpecGap (25), is the gap INSIDE the block
  (legend chips to spec), a different boundary.
- render.js: the EP squeeze no longer pushes the legend+spec
  block off-centre to pinoutBottom + 25. When the block's
  extent reaches the Pin 0 (GND/SHELL) band and its centred
  top would sit closer than footerGap under the pinout
  bottom, the footer GROWS by twice the deficit; the block
  and the footprint then centre in the grown footer by the
  normal formulas (the footprint via an inner offset group,
  so its group translate stays at footY). The grown height
  is the minimum: any smaller growth leaves the centred
  block top below the clearance line. footY, the squeeze's
  space saving, the dedicated-rows fallback for a footprint
  that hits the band, and the footerGap control (1:1 past
  LINE_H) are unchanged.
- Case matrix before shipping (1,288 measured states: full
  corpus grid, the held Library forms — Type-C 5-row,
  Micro-B 2.0 / 3.0 rowed, Type-A 3.0 fuller split — spec
  row counts 1-8, EP-on user states, wide-footprint states
  incl. the dedicated-rows fallback, footerGap 0/25/50/100/
  150, legend/spec/footprint toggles, orientations, all 25
  themes): block centre == footer centre in every state;
  binding clearance == footerGap exactly at every gap
  value; every changed render is a clearance-engaged state
  and every clearance-engaged state changed; dedicated-rows
  states byte-identical. Full sweep (18,480 renders, corpus
  x combos x themes + orientations): 764 changed, all in
  the 8 USB connector parts (fallback SHELL band), each
  verified growth-only with clearance exactly 50.
- Height cost: engaged states grow by twice the deficit —
  the held forms and the full-push states gain 143 units of
  canvas height; partial-clearance states gain 1-45. States
  whose centred clearance already exceeds footerGap (e.g.
  CH32V003F4P6 EP-on, 98.1) do not change at all.
- The one test pinning the superseded behaviour is
  re-pinned: legend top = GND bottom + 25 -> + footerGap
  (50), squeezed height 901 -> 1020. The alignment test
  passes UNMODIFIED (its centring assertion failed 42
  states before, 0 after, held forms included). The
  pre-existing Mini-B fractional-margin failure (integer
  viewBox regex vs fractional width, a separate queued
  item) fails identically on the pristine head and here.
- NOT in this bundle: the 17 no-Pin-0 parts whose footprint
  sits up to ~6.9 units above the footer centre (top-aligned
  when the block is slightly taller). Mingjie has not ruled
  on those; their renders are byte-identical here.

## TO family: TO-220-3 / TO-92-3 leave SOT; true one-sided leads; TO-220 thermal pad is pin 4 (2026-12-24)

Mingjie's rulings (2026-12-24, verbatim, Function chat): "TO
package shouldn't be part of SOT family... It should be in a
different family and the part shape is very different. That's
why I feel the 7805 regulator feels wrong." — "we need longer
pins as in the reality" — the pinout must "keep the real
component ratio on pin position" — "The TO-220-3 also have a
thermal pad which is usually GND" — "We should add the thermal
pad for TO-220-3 and it's a pin too." Thermal-pad form settled
by his pick: "Tab as its own pin 4, SOT-223 style". His
constraint for the reinforcement: "with the current function
of the side without developing new feature or code to
accommodate it" — the data-only revision (v2) met it but cost
a false 42.6 mm drawn height and the tab; he rejected those
costs ("Why TO-220-3 is as tall as 42.6mm? and the hole is
with pad is lost too?"), approved the v3 previews, and this
ship carries the one small generic renderer exception that
remained (below).

- Catalogue (js/data.js, the only data change): TO-220-3 and
  TO-92-3 move from type "SOT" to their own family, type
  "TO" (catalogue-only, the PLCC/DFN precedent;
  CUSTOM_PKG_TYPES untouched). Both drop the inherited
  SOT-23-3 arrangement (lr [2,1], sidePins [[1,2],[3]],
  pkgGap — the gap rows broke the true pin spacing) for a
  single band of three leads, so the existing Keep Ratio
  construction centres the pin field on the true-size body:
  the chart pin centres are the real centres.
  TO-220-3: lr [3,1], leadPos [[0,1,2],[1]], sidePins
  [[1,2,3],[4]] — the thermal pad is PIN 4 on the opposite
  side, SOT-223 style; pins: 4 (the id keeps "-3": it names
  the 3-lead form, Library parts reference it, and pin 4 is
  the tab, not a fourth lead); body "15.0 × 10.2 mm" (the
  model's convention [protrusion axis × row axis]; JEDEC
  TO-220AB, Microchip C04-00034 Rev D: 15.0 overall = 9.0
  plastic + 6.0 exposed tab, × 10.2); span "28.8 mm" (the
  true tab-to-tip: 15.0 + the 13.8 one-sided lead
  protrusion); pitch 2.54, lead 0.8; tabW 7.9 (E1 nom),
  tabL 6.0, tabHole 3.7 (P), tabHoleQ 2.79 (Q nom).
  TO-92-3: lr [3,0], leadPos [[0,1,2],[]], sidePins
  [[1,2,3],[]]; pins: 3; body "5.2 × 4.5 mm"; span
  "19.3 mm" (5.2 + the 14.1 one-sided protrusion, Microchip
  DS00049W L nom); pitch 1.27, lead 0.4. This supersedes
  the F4 pins (body "10.2 × 15.0", span "8.0 mm" left
  unchanged by the package audit) — re-pinned in
  tests/packages.mjs with the full field sets.
- Renderer (js/render.js, the generic exception): no
  condition reads pkg.type; everything is driven by the
  existing side data (lr counts) and tab-data presence.
  footprintBox and footprintGroup (mirrored, one geometry
  source) now compute per-side stubs: a side with no pins
  gets stub 0, and a side whose single pin is a tab (tabW +
  tabL in the data) also gets stub 0 — its pin IS the tab —
  while the populated side carries the whole protrusion
  (span − body) instead of the symmetric half. The tab side
  draws the tab inside the body extent (the body rect stops
  tabL short; the tab, tabW wide and centred, lead metal,
  fills the end) and the mounting hole as a body-colour
  disc at tabHoleQ from the tab's outer edge (no true
  cutout against themed backgrounds — the honest limit).
  SOT-223's tab carries tabW but no tabL, so it keeps its
  existing wide-stub path byte-identically (verified in the
  sweep: AMS1117 and blank SOT-223 renders unchanged); the
  chart needed no change at all — SOT-223's sidePins seating
  carries pin 4 as-is. Two-sided packages with pins on both
  sides and all 4-sided packages compute stubT === stubB
  === stub exactly as before.
- Measured finals (from the shipped renders): TO-220-3
  footprint extent 28.8 mm dimensioned, leads 13.80 mm on
  one side only, chart/footprint pin centres 2.56 / 5.10 /
  7.64 mm; tab 7.9 × 6.0 with the Ø 3.7 hole at Q 2.79.
  TO-92-3 extent 19.3 mm, leads 14.10 mm one-sided, pin
  centres 0.98 / 2.25 / 3.52 mm. Full-corpus sweep (10,836
  renders vs the pristine head): only 7805 / LM317 / TL431
  (chart + preview, all states) and the blank TO-220-3 /
  TO-92-3 states change; everything else byte-identical.
  (The blank TO-220-3 canonical state itself differs:
  blankPart now synthesizes pin 4.)
- Pin-4 part-data follow-up (Library desk): the catalogue
  now seats pin 4, but the Library parts 7805 and LM317
  define pins 1–3 only, so pin 4 renders NOWHERE in their
  charts yet — no block, no number, no error (chartSides
  resolves sidePins against the part's pins and the missing
  pin is filtered). A blank/new TO-220-3 state does show
  pin 4: an empty, unlabelled block with pin number 4 on
  the tab side. The tab's function is Library part data
  (7805: GND; LM317: OUTPUT — both parts already note
  "Tab = ..." in their spec strips); when the Library desk
  adds pin-4 rows to those parts, the blocks appear with no
  app change.
- Tests: re-pinned only the owned pins — the taxonomy
  family list (eleven -> twelve, TO membership added) and
  the F4 TO-220-3 pins (replaced by full TO-220-3 /
  TO-92-3 field-set pins in tests/packages.mjs). The
  footprint-box width pin passes unmodified (the TO pose
  needed no carve-out). The alignment suite now also names
  7805 (left/left, "right margin = spacing"): its margins
  measure exactly 50 / 50.0 in real numbers (content-x 958,
  viewBox 908 + 1022.8); the failure is the test's
  integer-only viewBox regex truncating the fractional
  width 1022.8 -> 1022 — the same pre-existing fractional-
  canvas class as the Mini-B failure, a separate queued
  item, not fixed here. Suite: 171 passed / 1 failed — the
  alignment test, which fails fast at the first failing
  part: on the pristine head it stops at Mini-B; here it
  stops at 7805, in front of it. The Mini-B render is
  byte-identical to the pristine head (sweep above), so
  its case stands unchanged behind 7805's.
- Still flagged, not fixed (from the prototypes): the
  footprint pitch/lead-width label overlap on the short
  3-lead row (42 units TO-220-3, 17 TO-92-3 — better than
  the pre-family 105 / 46). The cure is a generic
  text-width collision test, a separate decision.

## TO completion: transparent hole, body-ratio body, body-centre placement, seated pins render, unified shaded-dimple pin-1 dot, standardized notch (2026-12-25)

Mingjie's rulings across the v4–v6 prototypes (2026-12-24/25,
Function chat): the mounting hole a true cutout — "Yes,
perfect." The tab plate — "The tab is perfect." The chart
body — "the body ratio is not right, looks like its body +
tab x 2" (fixed in v5, below). Placement — "It is centered
at the middle of the tab + body combined area, I need it
centered at the center of the body, the black part", then
sharpened: "Why not just put it on the red cross?" The pin-1
dot — the shaded dimple from the body-details prototype:
"With pin 1 dot as shaded dimple, right?" Ship order: "Ship
TO V6", released in final form as "Ship the TO package, the
pin 1 dot, and notch improvements." — the final clause adds
the body-details notch rule (approved with his "Perfect!")
to the same ship. All of it is renderer work in
js/render.js; no data or catalogue change.

- Transparent hole: the TO-220 tab + mounting hole are one
  path with fill-rule="evenodd" — nothing is painted inside
  the hole, the background shows through (pixel-verified).
  The hole stays at its JEDEC position (Ø 3.7 mm, centre
  2.79 mm from the tab's outer edge); the body-centre hole
  variant was rejected.
- Chart body ratio: a tab package's catalogue body length
  includes the tab (TO-220-3: 15.0 = 9.0 plastic + 6.0 tab).
  The chart's black body is shrunk by tabL on the tab side,
  so it measures the true 9.0 x 10.2 mm and body + tab plate
  total exactly 15.0 mm — the tab counted once. The pin-side
  edge never moves (pins 1–3 untouched); the plate (drawn at
  the chart's mm scale gapK) re-attaches at the new edge.
- Placement — the body centre goes on the mark: the
  footprint area in the chart has ONE centre. The footprint
  group shifts by exactly the vector from the body rect's
  centre to that centre. The body rect is footprintBox's new
  `bd` return (the rect footprintGroup itself draws, tab
  strip excluded); no package-type check, no outline centre
  anywhere in the definition. Measured on the shipped 7805
  chart: body centre vs area centre Δx = Δy = 0.0 (before:
  50.7 units above the mark; the drawing sits 3.9 mm lower
  at the footprint's own scale). A sweep of all 148 library
  parts shows 54 movers, in three groups: (A) body off-centre
  in its box vertically — the TO family (7805 +46.3,
  LM317 +49.9 chart units) and TL431 (TO-92-3) +214.6, its
  small body riding on 14.8 mm of leads; (B) body off-centre
  horizontally — QFN parts (dimension reserve asymmetry,
  +18.6…+42.0) and image/board parts (+25.5…+53.8); (C) body
  centred in its box but the box not centred in the footer —
  mostly DIPs/SOPs whose legend + spec block is taller than
  the footprint (+1.4…+53.7). 91 parts do not move; 3 header
  parts store showFootprint: false and have no footprint to
  place. contentBottom accounts for the shift, so the canvas
  grows by exactly the downward move and nothing is clipped.
- Package-seated pins render: a pin the package seats via
  sidePins / sidePins4 but the part does not define now
  renders — numbered, with NO function (functions are part
  data; nothing is invented). This supersedes the "Pin-4
  part-data follow-up" note in the TO family entry above:
  the 7805 / LM317 charts now show pin 4 as the tab plate,
  numbered, its function block BLANK, until the Library desk
  adds pin-4 rows to those part files (7805: GND; LM317:
  OUTPUT), at which point the labels appear with no app
  change. Render-time only — canonical state, share links
  and JSON are untouched (verified: the 7805 canonical state
  still carries pins 1–3 only); the editor's side resolution
  is unaffected.
- Pin-1 dot, unified + shaded dimple: one rule
  for every package and both views (chart + footprint),
  replacing the fixed pixel dots (chart r14 / footprint r7
  at unrelated scales — AMS1117 showed 0.77 mm in its chart
  vs 0.17 mm in its footprint). Diameter = 13.3% of the
  body's shorter side, clamped [0.5, 1.5] mm; centre 2.4
  radii in from pin 1's corner edges; one helper
  (pin1DotDiaMm) feeds both renderers, so both views show
  the identical physical dot (AMS1117 now 0.50 mm in both).
  Fill is the radial-shaded dimple from the carve demo
  (focal point low in the bowl, rim shadowed — it reads as
  a moulded depression, a carve, not a hole): gradient
  dimpleG in the shared GRAD defs, stops #f2f2f2 / #b5b5b5 /
  #7d7d7d / #5c5c5c, thin #595959 rim. DIPs gain the dot
  beside the notch (they had none). Headers keep their
  triangle marker; the 45° diamond pose keeps its
  corner-walk position with the size following the rule.
- DIP notch, standardized size (added by the final ship
  order): one rule for both views, replacing the fixed pixel
  caps — the chart's min(34, W/5) sat at its cap on every
  real DIP (a constant 1.03 mm, 16.2% of body width on
  DIP-8/14 but 7.5% on DIP-40) and the footprint's
  min(26, H/4) swung 0.49 mm (NE555) to 2.61 mm (6502),
  7.7–23.8% of body width. Radius = 10% of the body's
  across-pins width, clamped [0.45, 0.9] mm; one helper
  (dipNotchRMm) feeds both renderers (0.64 mm on DIP-8/14,
  0.73 mm on DIP-28N, 0.90 at the cap on DIP-40). The carve
  construction is unchanged — the notch remains an arc of
  the body outline itself, never a filled overlay (the
  carve-vs-cut-through demonstration on the body-details
  prototype page pixel-verified the bite shows the page
  background in both views); only the size rule changes.
  Only DIP packages draw a notch; nothing else gains or
  loses one.
- Marking on the body centre (added at Mingjie's word while
  the ship was held for his placement image, 2026-12-25:
  "Move the marking to the red cross for me, pls."): the
  footprint's package-name marking was centred on the
  footprint's OUTLINE box; for a tab package the box includes
  the tab strip, so the name sat half a tab (3.0 mm) above
  the black body's centre. The marking now centres on the
  body rect the footprint itself draws — the same rect the
  placement rule uses. The marking code is one generic path
  for every package (no per-package positions); the body
  rect equals the outline box for every non-tab package, so
  the only markings that move are the TO-220-3 parts'
  (7805, LM317, and blank TO-220-3 states). TO-92-3 (TL431)
  and SOT-223 (AMS1117) markings are byte-identical to
  before, as are all other 145 parts (verified by a 300-render
  before/after sweep: exactly 6 renders change, all of them
  the TO-220-3 footprint carriers, and in each only the
  marking text's y).
- Layout family for seated-pin parts — fork (i) (Mingjie's
  ruling, 2026-12-25: "(i) Accept the two-sided layout —
  re-pin the tests"): once the seated tab pin renders, the
  7805 / LM317 stop being one-sided inside renderSVG — the
  layout takes the standard two-sided family (content width
  922.8 -> 1118, chart 1218 wide, footprint sized by the
  standard content/6 formula), NOT the flush-packed family.
  The alternative (ii) — keep the flush family and grow the
  crop for the plate — was rejected. Two test-side mirrors
  follow the renderer, as rulings in their own right:
  (1) the alignment test's one-sided condition now resolves
  sides from the renderer's own render-time pin list (the
  part's pins PLUS package-seated pins) through
  chartBands || twoBandSides — the editor's grouping never
  sees seated pins, so the old editor-based mirror called
  the 7805 one-sided while the renderer laid it out
  two-sided; the mirror derives the family from the same
  seated-pin rule, never a per-part special case.
  (2) The R2 band-centring ink estimate gains the tab-side
  term: a lone tab pin's strip + blocks sit (tabLenU - dx)
  short of the strip extreme (drawPin's pinDx — the plate
  occupies the space the body gave up), and the estimate now
  models that shortfall on the tab side instead of assuming
  the symmetric extreme. The 7805 / LM317 residuals at the
  odd quarter turns go from -38.0 / +38.0 (numbers shown)
  and -7.0 / +7.0 (hidden) to exactly 0.0 — modelled, not
  pinned. The band-centring walker's footer classification
  follows the placement change too: the footprint group is
  recognised by its translate+scale form, since
  body-centring moved its origin off data-foot-y (a
  dimension text straddling the footer line was the one
  element the old translate test misread as pinout ink).
  Disclosed baseline: the suite stands 171 passed / 1 failed
  before and after this ship; the one failure is the
  alignment test's fractional-viewBox class (its integer
  viewBox regex truncates fractional crop widths whose true
  margins are exactly 50/50). This ship REMOVES the class's
  7805 and LM317 instances — two-sided layouts have integer
  viewBoxes (1218) — and the test now trips first at TL431,
  whose fractional render is byte-identical to before (the
  class's remaining members are TL431 and the one-sided USB
  parts, all pre-existing; a full-corpus scan shows zero
  true-margin failures on either side of the ship).

## Keep Ratio body-size assertions rounded (2026-12-25)
- Test-only: the four STM32F103C8T6 / CH592F body-size assertions in tests/render.mjs ("Keep Ratio — true body geometry") now compare `.map(Math.round)` values, the same rounding the block's diamond and DIP-8 branches already use — a subtitle-length change left the raw floats ~2.3e-13 short of the integer and failed the exact deepEqual. Fix note sent by the Library desk with Mingjie's explicit verbal approval ("I approve you sending that exact fix note to Function"); the two held subtitles themselves ship from the Library desk, not here. No renderer change; gate unchanged at baseline with and without the subtitles applied.

## TO / PLCC Custom… guard — interim (2026-12-25)
- The Package picker no longer offers Custom… under the TO and PLCC families (`NO_CUSTOM_FAMILIES` in js/editor/package.js, consulted at the one IC-branch add in `fillPkgVariants`). Mingjie's pick, verbatim: "(c) Guard first — drop Custom from TO/PLCC — then do (a)". Reason: neither type is in `CUSTOM_PKG_TYPES` and the `syncCustomPkg` shape map has no key for either, so a Custom picked under TO or PLCC silently seeded a SOIC (plain two-band chart, footprint body labelled SOIC) — the picker offered what the custom pipeline cannot express.
- Scope, deliberately narrow: catalogue presets in both families (TO-220-3, TO-92-3, PLCC-52) are untouched; every other family keeps Custom… exactly as before (DFN included — its customs take the QFN shape deliberately); the Image and Connector branches keep their unconditional Custom…; the codec and canonical form are NOT touched (CUSTOM_PKG_TYPES stays append-only, indices unmoved). A state saved before the guard encodes its "TO/PLCC custom" as a SOIC custom (the only encodable form), so old links/JSON load and render exactly as before, filed under the SOIC family. A Custom selection switched into TO or PLCC lands on the family's first preset instead of converting to a fake SOIC.
- This is an interim guard, not the fix: phase (a) — admitting TO/PLCC as real custom types, with the TO-126 / TO-252 (DPAK) / TO-263 (D2PAK) catalogue entries — follows as its own bundle and removes this guard.

## Pin-1 dot orientation fix (2026-12-25)
- The chart pin-1 dot (the shaded dimple, one rule both views: dia = 13.3% of the body's shorter side, clamp [0.5, 1.5] mm, centre 2.4 radii in from pin 1's corner) misapplied its own rule under rotation, in js/render.js only; the footprint dot was already correct and is untouched. Two defects, both confirmed by measurement against the drawn body: (1) flat (2-side) parts at 0°/180° — the radius scale was read as `pkgW / _bw`, but at the transposed quarter turns pkgW carries the LENGTH dimension, so the radius and inset inflated by exactly _bl/_bw (DIP-14: 3.00×, r 41.9 px vs the rule's 14.0); every flat package with _bl ≠ _bw was affected. (2) Square quads at diamond steps (45°/135°/225°/315°) — the centre was placed from legacy fixed pixel insets (26 px, pkgW/28) instead of the 2.4-radii rule, landing ~0.5 radii from one edge at pin 1's vertex so the dimple spilled off the body. A third instance of the same class, found while measuring and approved by Mingjie to ship with this fix ("Ship the prototype fix as-is, including the TO-220 dot correction"): TO-220 at 90° — pkgW there is the tab-shrunk black body (9.0 of 15.0 mm), so the dot under-scaled to 9/15 (7805/LM317 r 13.5 vs the rule's 22.4).
- The fix derives both placements from the body the renderer actually draws, no per-package cases and no pixel constants: the diamond centre sits on the bisector from pin 1's own vertex (the renderer's `diaCorners`, cycle [L, T, R, B][k]) at `PIN1_DOT_INSET · r · √2` from the vertex, making its perpendicular distance to both edges exactly 2.4 radii; the radius scale is read from the axis that carries _bl, on that axis itself — `flatOdd ? pkgW / _bl : useRatio ? (pkgBot − pkgTop) / _bl : pkgW / _bw` (with Keep Ratio off, the historic convention stands at the untransposed steps, so stack-built multi-row parts are byte-unchanged at their classic poses).
- A new test pins the geometry ("pin-1 dot: rule size + 2.4-radii corner at every orientation" in tests/render.mjs): expectations are derived from the rule and the drawn body for a DIP-14 at all four steps and an LQFP-48 at all eight — it fails on the pre-fix tree (74HC00 at 0°: r 41.9, want 14.0) and passes here. That no test pinned dot geometry is how the defects shipped. Full-corpus sweep vs the base head (174 parts × every orientation, 828 renders): 387 renders change, every one confined to the chart dimple circle (stripping that element makes each byte-identical) — exactly the expected classes: 2-side parts at 0°/180°, square quads at diamond steps, and the TO-220 parts (7805/LM317 and the transistor batch) at 0°/90°/180°.

## TO-220 chart body at every orientation + footer drawing-box centring (2026-12-25)
- Chart body (js/render.js): a tab package's catalogue body length INCLUDES the tab (TO-220-3 "15.0 x 10.2" = 9.0 plastic + 6.0 tab — the footprint splits it exactly that way), but the tab-shrink that produced the 9.0 black body only ran on the classic 90° path. Measured on all five TO-220-3 library parts (7805, LM317, TIP41C, IRF540N, IRLZ44N), identical in every row: 270° drew black 15.0 + plate 6.0 = 21.0 total (the tab counted twice — Mingjie: the 7805 body "is only correct at 90 degrees, on other orientation, the body is significantly longer"); 0°/180° drew no plate and no hole at all (pin 4 a plain band pin, the tab silently absorbed into the black rect). The fix is ONE construction (`applyTabBody`): the black body is the catalogue length minus the tab length on whichever side the tab pin (`n === pkg.pins`) sits alone — `pkgW` shrunk on the L/R poses (classic path directly, bands4 path with the band anchors rebased), `pkgTop`/`pkgBot` shrunk on the transposed T/B poses — and `drawBandTB` gains the `tabTB` branch so the plate (true hole cutout, number on the solid strip between body edge and hole) draws on T/B bands exactly as `drawPin`'s tabPlate does on L/R bands. The old `tabSideLR` block is deleted. Guard: `useRatio && !isImg && !quadDiamond && tabW && tabL && tabHole`; stack mode (Keep Ratio off) unchanged. Verified on the ship tree: all 5 parts × 4 poses black 9.00 × 10.20, plate 6.00, total 15.00, hole present at every pose; the pin-1 dot is byte-identical with and without the fix (r 22.4, same centres at all four poses — the two fixes are orthogonal); SOT-223/SOT-89 (wide-stub path, no plate) untouched; package previews byte-unchanged across the whole library. A new test pins the pose geometry ("TO-220 chart body: black 9.0 + plate 6.0 = 15.0 at every orientation") — it fails on the pre-fix tree (7805 at 0°: no plate drawn) and passes here.
- Footer placement — REVERSAL (Mingjie, 2026-12-25): the footer now centres the footprint DRAWING BOX vertically in the footer area instead of the black body, reversing the body-centred placement shipped with the TO completion (60270c2) earlier the same day. Mingjie's instruction, verbatim: "Ship the TO-220 body fix AND switch the footer to drawing-box-centred". In code the rule is general — no package-type check: for every part without a Pin 0 bottom band, `footBodyDy = (footerH - footH) / 2 - footOffY` (the plain box centring); parts WITH a Pin 0 band keep the body-centred dy, their position governed by the EP clearance machinery (`footOffY`); the horizontal body shift (`footBodyDx`) is unchanged (the body rect is already horizontally centred in the box for the library's footprints — measured 0.00). Measured on the TO-220 pair: drawing-box centre +50.71 → +0.01, body centre −0.04 → −50.74, legend+spec 0.00 throughout. The offset is a fixed fact of the silhouette (leads protrude 13.8 mm, the tab 6.0 mm; half the difference is 3.90 mm) — no placement centres both, and the box is now the one on the mark. Full-corpus sweep (177 parts × every orientation step, 852 chart renders + 852 previews): pinout-area changes are exactly the 15 TO-220 renders above (5 parts × steps {0, 2, 3}; 90° byte-identical); footer-only changes are the TO-220 five at 90° plus the four TO-92-3 parts at every step — 2N3904/2N3906 (box +176.60 → −0.00, body −0.03 → −176.63), 2N7000 (box +136.40 → +0.00, body +0.02 → −136.38), TL431 (box +214.59 → −0.01, body −0.04 → −214.64) — whose lead-dominated footprint boxes have the same body/box centre split; every other part's box and body centres already coincide vertically, so nothing else moves, and previews change nowhere. A new test pins the TO-220 footer numbers as intended behaviour ("footer placement: drawing box centred; TO-220 body off the mark by the tab geometry") — it fails on the pre-fix tree (7805 box centre +50.71) and passes here. Suite: 175 passed / 1 failed, the one failure the pre-existing fractional-viewBox alignment entry (now first-reported at 2N7000), unchanged from the 173/1 baseline apart from the two new tests.

## Dimension-label placement solver (2026-12-25)
- Mingjie: footprint dimension labels overlap (first flagged on TO-220: pitch "2.54 mm" / lead "0.8 mm"), and "we actually got this problem in several places, such as headers — could you find a fix?" A measured survey (real font metrics in Chromium, tight ink boxes) over the whole footprint corpus — every library part at every orientation, every catalogue package on a blank part, synthetic headers/sockets at 3 pitches, tight customs; 409 cases on the ship base — found 130 text-text collisions in 128 cases, all on the footprint drawing, in exactly two shapes: (1) the bottom-row pair (pitch + lead/head) sitting closer than their ink widths (worst: 1x2 / 2x2 headers, 119.9 units — the old `collide` heuristic compared label CENTRES against 120 while the labels are ~250 wide, and its collide-mode offsets still overlapped; TO-220 measured 38.3 units of real ink overlap); (2) a rotated side label (span / body width) longer than its dimension spilling into the bottom label row at the corner (the DIP-40 class, MAX7219 at both corners, HD44780 and long headers on the width side). Text-line crossings: zero.
- The fix is one generic placement solver inside `footprintGroup` (js/render.js), shared by the IC and header branches, working in the renderer's own estimated ink space (`dimTextW` x `DIM_INK_H` 46, `DIM_LABEL_GAP` 12 of clear ink): a side label whose end spills into a label row slides along its own axis to clear that row (bounded by the opposite row and the box edges; its dimension line and arrows never move); whatever spill remains becomes an obstacle interval for the bottom row, whose labels are then separated in centre space inside the existing box clamps (`labelLo`/`labelHi`, header equivalents). No box-reserve changes (`footprintBox` untouched): at footprint scale the body is always 520 wide and the widest label pair + gap always fits the row the box already reserves, so shifting suffices — no stacking or second row. Labels stay on their own dimensions and every value, extension line and arrow is untouched.
- When nothing collides, the historic placement is emitted byte-identically (the solver returns null / dy 0), proven two ways: a full-corpus diff (409 footprint cases, ship base vs fixed) shows 154 renders change and EVERY change is confined to dimension-label `<text>` placement attributes (stripping those attributes makes each changed render byte-identical; chart-footer spot checks on 7805/6502/MAX7219 likewise, clean charts byte-identical), and a new test pins a clean case's centres (SOP-8 pitch/lead at their pre-solver values). Re-survey after the fix: 0 text-text collisions, 0 text-line crossings across all 409 cases.
- New test ("footprint dims: dimension labels never overlap (placement solver)" in tests/render.mjs) asserts pairwise non-overlap of the dimension labels' ink boxes in estimate space for the worst cases (HDR-1x2, TO-220-3, 6502 and MAX7219 span spills) — it fails on the pre-fix tree (HDR-1x2: 125.1 units of estimate-space overlap) and passes here. Honest limit, recorded from the prototype: the solver works in estimated ink space (0.60 em/char), which measured slightly wider than real Noto Sans for every label shape in the corpus, with the 12-unit gap absorbing the difference; a user font much wider than Noto Sans could in principle re-tighten a pair left at minimum gap.

## Fractional canvas widths: crop snapped to integers at its definition point (2026-12-25)
- The chart SVG's emitted `viewBox` width (and root `width`) came out fractional for one-sided (cropFlush) parts — e.g. 2N7000: `width="731.4685039370079"`. The flush crop anchors one edge to the body (`pkgX` / `pkgX + pkgW`), which lives in mm × gapK space and is generically fractional; the opposite edge derives from the integer canvas, so the crop width inherits the fraction and emission printed the raw float. Nothing was misdrawn: in the renderer's float arithmetic the margins were exactly 50.0000/50.0000 in every affected state (measured over the full corpus: 30 part×step states = 180 of 5,064 renders, 11 parts — 2N7000, TL431, ESP32-WROOM-32, Raspberry Pi Pico, and 7 USB receptacles — with zero true-margin failures). Membership is exactly the cropFlush states minus 4 that land integral by luck; symmetric layouts never see it. It was the suite's last standing failure only because the alignment test's integer viewBox parse truncated the fraction and read a 49.53 right margin that isn't real.
- The fix (js/render.js, 2 lines + comment, end of the `if (cropFlush)` construction — after the fit loops and title recentre, before the footer span, area bounds, snapshots, subtitle and emission read the crop): `cropLeft = Math.round(cropLeft); cropRight = Math.round(cropRight); titleCx = (cropLeft + cropRight) / 2;` — every consumer then derives from the same integer crop, so the structural identities (margins = spacing, footW basis, title centre) hold exactly in integer space. Rounding at emission only was built and REJECTED by experiment: the emitted attributes are an accounting system read back against painted float geometry, and rounding just the frame desynchronises it by the residue (nearest: legend-area failure; floor/ceil: 4 failures). Snapping pkgX/pkgW upstream was rejected without building — it would move/resize the true-proportion body. The one softening: the painted body's distance to the crop edge becomes 50 ± ≤0.5 instead of exactly 50, inside the suite's own 0.6 tolerance for that measurement; nearest rounding was chosen over grow-only floor/ceil for exactly that reason. No per-package cases; symmetric layouts never enter the block.
- User-visible effects, flagged to Mingjie before shipping: DOWNLOADED SVG FILES for the 30 affected part×orientation states get integer width/viewBox (731.4685… → 731); DOWNLOADED PNG DIMENSIONS for those states change by ≤1 px at 1× (≤2 px at the exporter's 2×), within the rounding jitter browsers already apply today. Share links / JSON unaffected (the codec stores state, never canvas geometry); the on-screen editor does not visibly change (sub-pixel translations only). Verification: full-corpus sweep — 0 fractional states, 0 true-margin failures; diff sweep vs the base head: exactly the 180 previously-fractional renders change, as rigid ≤0.5-unit translations (no element resizes, `data-foot-w` unchanged in all 180), the other 4,884 chart renders and all 856 previews byte-identical. No test changes were needed — the existing alignment test passes as written. Suite: 177 passed / 0 failed (baseline 176/1; the fractional entry is gone).

## QSOP is its own family (2026-12-25)
- QSOP-24 / QSOP-28 carried `type:"SSOP"` with their true JEDEC MO-137 dimensions in the fields (3.9 mm body, 0.635 pitch, 6.0 span) against SSOP's MO-150 (5.3 body, 0.65 pitch, 7.8 span). Mingjie approved the split conditionally ("Yes, if QSOP is very different"); the condition was verified from the catalogue dimensions, and QSOP is now its own type and family, following the PLCC precedent — with one deliberate difference from PLCC/TO: QSOP is also a real custom type, because its family offers Custom… and a Custom picked there must be QSOP-shaped, not the SOIC shape the SSOP-family fallback used to seed.
- What changed: the two catalogue entries' `type` (NO dimension changed); "QSOP" appended LAST to `CUSTOM_PKG_TYPES` (codec index 7; indices 0–6 unmoved); the `syncCustomPkg` shape and seed maps and the `classifyPkg` family map gained QSOP keys; `CP_REFERENCE.QSOP = "QSOP-24"` with `CP_MARGIN` 0.7, so a QSOP Custom's frozen defaults derive from the QSOP-24 catalogue entry (bodyW 3.9, span 6.0, pitch 0.635, lead 0.3 — the 0.7 margin reproduces QSOP-24's 8.7 body length at 24 pins through the standard derivation); the JSON v1 schema's `pkgCustom.type` enum and the data-format doc's custom-type list gained QSOP to match (both are pinned to `CUSTOM_PKG_TYPES` by the audit #8 test).
- Compatibility, verified both directions: share links and JSON v1 files exported before the split for QSOP-24/QSOP-28 parts (they reference the package by id) and for SSOP parts and SOIC customs load to identical canonical states on the new tree and re-encode to identical strings; SSOP exports made after the split load identically on the old tree. A QSOP custom is new capability (index 7) and round-trips on the new tree. No library part uses QSOP-24/QSOP-28 yet — the ch32fun parts that will are Library-desk work, and parts reference packages by id, so the type flows through when they land.
- Render proof: a full sweep (every library part + the generic example at every orientation step across the foot/legend matrix, every catalogue package on a blank part at every step, and one Custom per pre-existing type — 5,660 renders) is byte-identical before/after; the only user-visible change is the editor's Family list gaining QSOP and QSOP-packaged states classifying under it.

## TO-220 tab as drawing, not a pin (2026-12-25)
- Mingjie's direction, verbatim: "Can you show it as a drawing instead of a lead? No PIN number is fine." The TO-220-3 tab is no longer a pin: the catalogue entry declares the tab's physical edge in a new package field `tabSide` ("right", part frame, beside tabW / tabL / tabHole / tabHoleQ), `pins` is 3 and `sidePins` is [[1,2,3],[]]. The renderer turns the edge with the orientation (`rotateSideKeys`, the same cycle the pin bands use) and draws the plate as a dedicated drawing step — centred on the body on its edge, hole a true cutout, NO number, NO band strip, NO function blocks. On a TO-220 the tab is wired to the centre pin, whose own row already says so, so an unnumbered plate loses no information. The plate does NOT follow the pin-number visibility switch — it is package furniture, like the body (under the tab-pin model, hiding pin numbers hid the plate too; that coupling is gone).
- Consequences, measured on the ship tree: TO-220 charts become one-sided layouts (like TO-92) with narrower canvases, and the footer footprint draws smaller (footW derives from the narrower crop). A part file that still carries a pin-4 row keeps the row in its data — canonicalize, share links and JSON v1 all preserve it with content — but the row is greyed in the Pins editor and drawn nowhere (verified with a synthetic 7805 + pin-4 row). The footprint never used the pin number (it derives the tab side from the package counts): all 892 package previews are byte-identical across the sweep, and the changed charts are exactly the 20 TO-220 renders (5 parts × 4 steps).
- Folded in, the 270° overlap fix: the body fix shipped earlier the same day (`applyTabBody`) re-derived the band anchors (bandEndL / badge0 / fn0) from the SHRUNK body on the banded path, while the opposite side's bands are placed by mirroring those anchors about the canvas centre — the shrink decentres the body and broke the mirror, so at 270° the black body overlapped every populated-side function chip by 44.4 × 50.0 units (Mingjie's TIP41C screenshot: "the pins are not right"). The rebase is DELETED: the shrink is keyed on tabEdge and the populated side's anchors stay on the unshrunk frame (the tab side carries no pins, so nothing there reads the anchors the shrink would have moved). Measured after: body↔chip overlap 0 at every pose for all five TO-220 parts; the only remaining body overlap is the pin-1 dimple itself, which sits on the body by design. The same screenshots' 180° defect — the tab pin's empty band strip protruding 112.6 units past the plate — is gone by construction (no tab pin, no band entry, no strip; measured max strip past plate: 0 at every pose).
- Verified: all five TO-220 parts (7805, LM317, TIP41C, IRF540N, IRLZ44N) × 4 poses — black 9.00 × 10.20, plate 6.00, total 15.00, hole drawn at every pose (the shipped chart-body test passes unchanged); no pin-4 glyph in any TO-220 chart (0 vs 20 on the base tree); pin-1 dot relative geometry identical on all 20 renders; the TO-220 one-sided states are cropFlush states and come out integer under the shipped crop snap (0 fractional viewBoxes across the staged sweep); the editor shows "3 pins" and exactly 3 pin cards for a TO-220 part (Playwright, real page).
- Test re-pins carried by this bundle: packages metadata for TO-220-3 (pins 3, sidePins [[1,2,3],[]], tabSide "right"); the footer-placement test now pins the TO-220 body offset in FOOTPRINT-BOX units (−198.8) instead of footer units (−50.74) — the box unit is the footprint drawing's own scale, so the pinned number is the geometry itself (the 3.90 mm tab-geometry offset), while the footer-unit reading floats with footK (it moved to −46.65 when tab-as-drawing narrowed the canvas; the box-unit value measured −198.79 on the base tree and −198.82 here — the same drawing). Stale comments describing the tab as pin 4 (footprint tab comment, seated-pin synthesis comment, alignment-mirror comment, packages metadata comment) are updated; the seated-pin mechanism itself is unchanged and generic.
- Scope limits: SOT-223 is untouched (it declares tabW but no tabSide, so the new path never triggers; its numbered pin-4 wide stub is industry-correct for SOT-223). The TO-252-3 (DPAK) / TO-263-3 (D2PAK) catalogue entries are NOT in this bundle — their draft dimensions are under audit and they follow in phase (a), with the TO/PLCC Custom support that seeds tab-as-drawing for customs (canonical tab fields incl. tabSide, pkgOf pass-through, editor tab fields) and removes the interim (c) guard.

## Badges always upright: glyph counter-rotation in T/B bands (2026-12-25)
- Mingjie's direction, verbatim: "Let's make badges always upright considering they're circles!" — extended by his ship ruling the same day: "Ship it for circular AND square badges' letters (blob/rectangle stay turned)". Badges render at exactly two call sites in js/render.js (drawPin for L/R bands, drawBandTB for T/B bands); the T/B band group is drawn in a rotate(-90) frame, so every badge glyph in a T/B band landed sideways at 270° — measured over the whole library × every orientation step: 6,429 of 20,467 badge glyphs (the library has since grown past the prototype's count). The pin numbers in the same band already counter-rotate +90 about their own centres ("pin numbers read UPRIGHT on every side"); the badges were never given the same treatment.
- The fix: `badge()` takes an optional counter-rotation applied to the GLYPH ONLY (`transform="rotate(A cx cy)"` on the label text), and the drawBandTB call site passes +90 — the exact negative of the band group's own -90, derived from the same value, no per-side or per-step cases. The gate is the badge FORM, read from the same `THEME.badgeForm` the shape branches use: the rotation-invariant forms take it — the circular forms (circle / tile / ring) and the square (a square turned -90 coincides with itself, so only its letter was ever wrong). The shaped forms stay gated OUT and render byte-identically to before: the jam blob (Bread) and the redacted rectangle (the redacted early-return in badge() is also excluded — its █ glyphs keep the frame rotation). The circle, its centre, radius and colours are never touched; the plate does not move, only the letter inside it stands up.
- Verification: net-rotation measurement (transform-stack parser over the rendered SVGs) across the whole library × all steps in both the Signature (circle) and High-Contrast (square) themes — every glyph nets 0° with determinant > 0, none mirrored (before: 6,429 at 270° in each theme); stripping the one added transform attribute from the new renders makes all 916 renders in each theme byte-identical to the base tree, so nothing but the glyph rotation changed; Bread (jam) renders are byte-identical outright, Redacted renders strip-identical with only its circular badges spun. Diamond steps were already clean (no T/B band group exists at those poses) and are untouched. A new test pins the behaviour ("badges always upright: T/B-band glyphs counter-rotated in circle + square themes, jam untouched" in tests/render.mjs, on TIP41C step 0, whose badges all sit in a T/B band): it fails on the pre-fix tree and passes here. Suite: 178 passed / 0 failed (baseline 177/0 + the new test).

## Phase (a1): TO catalogue expansion — tab-as-drawing constructions (2026-12-25)
- The TO family grows from 2 to 17 entries (catalogue 91 → 106), all tab-as-drawing: pins are leads only, the tab is declared as drawing geometry (tabW / tabL / tabHole / tabHoleQ / tabSide, plus tabPlastic below), never a pin. Mingjie's rulings behind the bundle: common variants only (TO-220-7 / TO-220-11 / TO-263-7 / TO-264 / TO-202 excluded; TO-127 obsolete; TO-3 / TO-66 are a different drawing species and stay out); TO-252-5 and TO-218 both in ("Add both TO-252-5 and TO-218"); TO-220F-2 in; TO-263-3C carries the industry alias "D2PAK 2L". New entries, in catalogue order: TO-220-2, TO-220-5 (straight-lead form only — the staggered form's footprint feet sit in two rows, which the single-row footprint model cannot draw), TO-220F-3, TO-220F-2, TO-252-3, TO-252-3C, TO-252-5, TO-263-3, TO-263-3C, TO-263-5, TO-126, TO-218-3, TO-247-3, TO-251-3, TO-262-3. The (c) guard is untouched: TO still offers no Custom… until phase (a2); no codec/JSON surface changes (every new entry is the existing type "TO").
- Values are the SETTLED set, each re-verified against manufacturer drawings / JEDEC outlines under Mingjie's delegation ("Use your best knowledge and best data source to confirm") — per-value sources are recorded in the (a1) workspace's SETTLED.md. The corrections that matter: DPAK's body is 6.1 × 6.5 (the draft's 8.3 length was the tab-tip silhouette — Mingjie's ratio catch) and D2PAK's is 9.1 × 10.2; TO-218-3 tabL 6.0 and TO-247-3 tabL 7.3 follow the hole-tangent rule (hole centre + hole radius — the audits' subtractions used dims that are not plastic heights, and their splits would have left the hole spilling out of the plate strip); TO-247-3 tabHoleQ 5.5 is a called conflict (IR 5.50 + Vishay 5.31–5.69 production consensus over onsemi CASE 340L's 6.15 BSC; the registered JEDEC value is paywalled and unread); TO-220F-3's hole sits at tabHoleQ 3.3 (the audit's 7.0 was a parenthesised support-hole reference dim in TO220M03REV5, since corrected) with tabL 6.7 from onsemi's side-view step dim; TO-262-3 tabW 10.1 is the full-width front lug (Infineon PG-TO262-3), not the TO-263 back paddle; TO-126 pitch is 2.29 BSC (the circulating 2.54 is an error).
- Renderer, two changes (js/render.js), both confined to the tab code. (1) The tabPlateDraw predicate split: a tabL plate draws with or without a hole — plate + body shrink key on tabPlateDraw (tabEdge && tabW && tabL), only the cutout keys on tabHole, and the hole subpath is emitted only when a hole exists. TO-251-3 / TO-262-3 (short hole-less lugs) previously matched neither construction: no plate at all and the body at full silhouette, silently, in the chart (the footprint already split it correctly). Measured after: TO-251-3 black 6.10 + plate 1.10, TO-262-3 black 9.05 + plate 1.65, no hole, at all four steps; the change is a token-level no-op for holed tabs. (2) tabPlastic (TO-220F-3 / TO-220F-2, one boolean beside the tab geometry): the plate's fill source swaps from the lead expression to the body expression at the four plate sites (chart tabL branch, chart SMD branch, footprint cutout, footprint plate rect), so the moulded-over tab follows the Package colour and reads as one plastic silhouette with the hole still a true cutout; geometry, shrink and the hole are untouched, and no plumbing was needed (catalogue entries reach the renderer whole, as with tabSide).
- Sparse numbering: TO-252-3C / TO-263-3C declare sidePins [1,3] with pkgGap {3:1} (the cropped centre lead IS pin 2, carried by the tab), and TO-220-2 / TO-220F-2 hold the centre slot positionally via leadPos + pkgGap {2:1}. The unified-side-model test's catalogue loop is amended to match: its synthetic part now carries the package's DECLARED numbers instead of assuming 1..pins, guarded by three new data assertions (no number declared twice; declared count == pins; every skipped number covered by pkgGap on the next declared pin). checkTotal itself is untouched — placed must still deep-equal the part's set exactly once — so the relaxation cannot mask a mis-seating; slot positions remain pinned by the geometry tests. Also recorded: two transcription slips in the prepared entries were caught by the gate and repaired to the entries' own internal evidence — TO-262-3 sidePins is [[1,2,3],[]] (the prep file's [[1,2],[]] contradicted its own pins/leadPos and fails the amendment's declared-count guard) and TO-220-5 leadPos is [[0,1,2,3,4],[1]] (the prep file's 3-slot form made footprintBox read undefined positions and return NaN reserves). No settled dimension value was changed.
- Known behaviour, measured and recorded (NOT introduced by this bundle): at the mirrored poses (steps 2/3) a pkgGap-held slot collapses — the gapped pin sits one slot in (pin spacing 84 instead of 168 units). This is identical on the pre-(a1) tree for the long-shipped pkgGap packages SOT-23-3 and SOT-89, and the cropped (a1) entries inherit it; slots are held exactly at steps 0/1 and no phantom pin is drawn at any pose. Fixing the mirroring would change existing packages' renders, so it is a separate bundle, not folded into this one.
- Verification: suite green on the staged tree with 0 failures (the bundle's test work is assertion updates inside the existing blocks — catalogue count 106, TO membership ×17 in packages/editor tests, the (a1) fact pins, the sparse amendment, and the generic pin-count sanity bound relaxed to >= 2 for the 2-lead tab packages). Full-corpus sweep (every library part + the generic example at every orientation step across the foot/legend matrix, every catalogue package preview at every step, one Custom per pre-existing type — 5,996 renders on the base tree): every shared render byte-identical; the only new renders are the 15 new packages' previews (60 renders, 0 errors). Per-class geometry measured off the rendered SVGs at all four steps: holed tabs (TO-247-3 black 13.7 + plate 7.3 + hole; TO-218-3 14.3 + 6.0; TO-126 5.5 + 5.3; TO-220-5 9.0 + 6.0), plastic tabs (TO-220F-3/-2 black 9.2 + plate 6.7, plate fill == body fill at every step, footprint cutout in the pkg fill), hole-less lugs (above), SMD bodies (TO-252-3 / TO-252-5 6.1 × 6.5; TO-263-3 / TO-263-5 9.1 × 10.2). Playwright on the real page: the TO family lists all 17 presets with no Custom… (guard intact), and TO-263-3C's package panel shows "Also known: D2PAK 2L".

## Phase (a2): TO/PLCC customs proper (2026-12-25)
- Mingjie's "(c) guard first, then (a)" sequence completes: TO and PLCC are real custom types and the interim guard (`NO_CUSTOM_FAMILIES` in js/editor/package.js) is removed — both families offer Custom… again. "TO" is appended to `CUSTOM_PKG_TYPES` at index 8 and "PLCC" at index 9; indices 0–7 are unmoved, so every existing share link decodes identically.
- Canonical tab fields (TO only): a TO custom carries the catalogue's own tab field names — `tabW` / `tabL` / `tabHole` / `tabHoleQ` / `tabSide` (default "right") / `tabPlastic` — validated in canonicalizeState (tab fields on any other type are an error), listed in `JSON_PKG_CUSTOM_KEYS` and the JSON schema, and passed through by `pkgOf` so the chart and footprint draw a custom TO's plate, hole and plastic exactly as they draw TO-220-3's. In the share link the tab rides in pkgCustom slot 11 ([tabW, tabL, tabHole, tabHoleQ, tabSide index into SIDE_KEYS, tabPlastic]) — the pack side was refactored to one `pkgCustomTuple` builder that emits optional slots 8–11 up to the last one present, so pre-(a2) links keep their exact shape.
- Seeds: a new TO/PLCC custom seeds from the family's catalogue entry (TO-220-3 / PLCC-52 via `cpCatalogSeed` — dimensions, and for TO its tab geometry and one-sided sidePins4 assignment), because the generic row derivation cannot express a one-sided tabbed part or a square quad. `CP_REFERENCE`/`CP_FAMILY` gain TO and PLCC entries by the house derivation. PLCC customs are four-side packages (`isQuadPkg`, `pkgOf` sides 4, pin-count snap 4) and `pkgOf` now carries the custom's `type`, which the footprint/preview already key the PLCC J-lead stub off. Editor: Tab row (Width/Length/Hole/Hole Offset) plus Tab Side and Tab Material selects, shown only for TO customs; tab geometry is cleaned off a custom whose type switches away from TO, like header state on non-HDR types.
- Rider (D2 item 4): `epAvailable` now takes the codebase-wide missing-type = SOIC reading (an unset custom type is EP-available, as `currentEp`/`pkgOf` already read it), so canonicalizeState no longer clears an ep flag the editor would have shown. Zero user-visible change for typed customs.
- Verification: suite 178/0 (the guard test is replaced by the (a2) test — TO tab JSON + link round-trips, tab-on-SOIC rejection, PLCC quad round-trip, epAvailable rider; CP_FAMILY/CP_REFERENCE, taxonomy, native-select and malformed-payload pins re-pinned for the appends). Playwright on the staged tree: TO family → Custom… seeds 3 pins with tab 7.9 × 6.0 on the right and the Tab fields shown; PLCC family → Custom… seeds 52 pins at 19.1 × 19.1, pitch 1.27; no page errors.

## SVG safety unification: reject dangerous, clean+warn benign (2026-12-25)
- Mingjie's ruling, verbatim: "Adopt that: reject dangerous, clean+warn benign." ONE shared rule now governs both SVG doors, implemented in the new environment-pure module `js/svgsafe.js` (no DOM, so the Node-tested format layer and the browser editor share it). Tier 1 — REJECT outright at both doors, with the rejection message naming the construct found: `<script>`, event handlers (`on*`), `<foreignObject>`, `<iframe>`/`<object>`/`<embed>`, `javascript:` or external hrefs (http:, //, file:), `<style>` carrying url()/@import/expression(), animation elements pointing at scripts, DOCTYPE/ENTITY declarations — anything that can execute or load external content. Tier 2 — CLEAN + WARN at upload, unchanged from audit B4: clips, masks, filters, patterns, `<use>`/`<image>`, plain SMIL, metadata, convertible CSS and gradients are removed or rebuilt by the sanitizer, with the existing visible warning naming the dropped categories.
- The stored-bytes property is positive, stated once: stored SVG bytes must already be in the sanitizer's output language — `checkSvgSafety` in js/svgsafe.js (allow-listed elements/attributes with validated values; paint references only `url(#id)` to a gradient present in the same document; one well-formed `<svg>` root; no DOCTYPE/PI/CDATA; character data treated as data, so a `<text>` whose visible words read "href=" is legal). The allow-list vocabulary and value validators moved verbatim from js/editor/image.js into svgsafe.js, and `FONT_NAME_RE` moved with them (format.js re-exports it), so producer and checker cannot drift. The upload handler runs `svgDanger` on the raw input BEFORE cleaning (dangerous files are rejected, never silently cleaned — pre-fix, a script was stripped with no warning at all), asserts the cleaned output passes `checkSvgSafety` (fail-closed), and now applies the import door's ~3 MB cap so an upload cannot load and then fail its next save/import round-trip.
- The JSON import gate's byte-regex deny-list is RETIRED, not extended. Measured pre-fix holes it let through untouched (investigation corpus, 20 cases): a scripted SVG wrapped as `data:image/svg+xml;base64,…` passed entirely (the regex only ever saw base64 — the headline hole this bundle closes), raw `<style>`, `<foreignObject>`, `<animate>`, DOCTYPE/ENTITY declarations, and bytes that are not SVG at all; its false positive (visible `<text>` containing "href=") is also fixed. Non-canonical encodings (`;base64`, `;charset=`) are now rejected with the reason named — no in-repo producer emits them and the one library SVG (LM358) uses the plain form, which passes unchanged, as does the B4 gradient fixture.
- One sanitizer tightening folded in: the rebuild's walk now cleans a `<defs>` element's own attributes (previously a `<defs onload=…>` survived the walk untouched, since only its children were visited).
- Verification: suite 179/0 on the staged tree (baseline 178/0 + the new gate test in tests/format.mjs; the B4 test in tests/editor.mjs is re-pinned to the shared checker and the new handler shape). Teeth: both tests fail on the pre-fix tree — the gate test additionally fails against the old gate code alone (first on the script-naming assertion), not merely on the missing module. Playwright on the real staged page covers both doors end-to-end (scripted / onload / foreignObject uploads rejected with the construct named; base64 scripted JSON rejected; benign clipped/gradient SVG cleaned with the warning and loaded; plain clean SVG loaded unchanged).
## migrateLegacyState removed: deploys count as the release (2026-12-25)
- Mingjie's ruling, verbatim: "Remove migrateLegacyState now — deploys count as the release." The 2026-12-22 format-cleanup entry's "delete the shim next release" condition is therefore satisfied: the repo has no releases or tags, and the site has deployed continuously from main via GitHub Pages since 2026-12-22, with the rescue self-executing on first visit throughout — any browser that opened the site in that window has already been migrated to draftV3.
- Removed: the migrateLegacyState definition and its header description in js/format.js (71 lines including the section comment); its only production caller in js/app.js — the startup block no longer reads the pre-cleanup "draft" localStorage key at all, and the draftV3 branch stands alone; the tests/harness.mjs import/re-export and the tests/format.mjs import; and the dedicated migration test. The one sub-assertion that rode through the shim (legacy spacing defaults fill from DEFAULT_SPACING) is re-vehicled onto canonicalizeState's spacing-object fill, which reads the same DEFAULT_SPACING table. The corrupt-draftV3 draftError path is unchanged — it still reports through showError with the same message. Historical mentions above (2026-12-22 stage 2; duplication audit #2) stay as history.
- Accepted consequence, recorded at Mingjie's direction: a browser that has not visited since before 2026-12-22 and still holds only a pre-cleanup "draft" key loses that draft silently — the key is never read and no error is shown.
- Verification: suite 179/0 on the base head (9b947f1) → 178/0 on the staged tree (the one-test drop is the deleted migration test, nothing else); the Batch D golden sweep (199 parts, 2,868 renders per pass, run in both catalogue orders) is byte-identical before/after (diff 0, new rows 0); Playwright on the real staged page — fresh visit lands on LM358, a seeded current draftV3 is restored, a seeded legacy "draft" key is ignored with no error and left byte-untouched in localStorage (no draftV3 is created from it), and a corrupt draftV3 shows the draftError message while the page still loads.

## (a2) follow-up fixes: TO Custom… dropped, PLCC Custom stale assignment, SMD footprint tab centred (2026-12-25)
- TO Custom… DROPPED (Mingjie, on the (a2) ship's screenshots): "TO family customer is not working correctly, let's drop this customization as we already covered a lot of package." The TO family picker no longer offers Custom… (`NO_CUSTOM_FAMILIES = {"TO"}` in js/editor/package.js, back as data for TO only). The codec is untouched: `CUSTOM_PKG_TYPES` keeps TO at index 8 (append-only), a stored TO custom still canonicalizes, decodes and renders exactly as authored (read-only view included), and the tab-field machinery stays. In the EDITOR, a stored TO Custom lands on the TO family's first same-count catalogue package (a 3-pin custom lands on TO-92-3) (fillPkgVariants' same-count landing + buildEditor dispatching the pkg change), so the select and the state never disagree; saving from there saves the catalogue package. The defect that prompted the ruling, measured on the (a2) tree: `snapPins` rounds a TO custom's count to an EVEN number (the two-side rule), so typing 5 in the Pins Count field produced 6 pins in the header while the seeded one-sided assignment still seated only pins 1–3 on the chart. Dropping the customization removes the whole class.
- PLCC Custom broken on board parts (Mingjie's Arduino Nano screenshot): the Nano is an IMG custom whose `sidePins4` is a two-side assignment (left 1–15 / right 16–30, top/bottom empty). Switching it to PLCC Custom kept that assignment as the PLCC's physical bands (physicalBands honours sidePins4 before the perimeter derivation), so the chart showed two bands only, pins 31/32 (added by the quad pin-count snap to 32) sat in no side, and the body — still the board's Transparent package colour — was invisible, leaving the pin-1 dimple floating alone. Two fixes, one rule: a quad custom's placement comes from the perimeter, never from a two-side assignment. (1) canonicalizeState drops a `sidePins4` whose top AND bottom lists are both empty for QFN/QFP/PLCC customs (a genuine four-side assignment is kept; two-side and IMG customs keep theirs — for them the assignment IS the definition). (2) syncCustomPkg's type-switch conversion drops the same stale assignment live when the new shape is quad. Plus the colour half: switching a custom OUT of the IMG shape (or seeding a non-IMG custom) on a part whose package colour is Transparent restores Black — the mirror of the existing switch-IN rule that sets Transparent for Image seeds; Transparent is the image body's colour and means "no body" for an IC shape.
- SMD footprint tab centred (Mingjie's TO-252-5 footprint screenshot): the footprint drew an SMD tab (tabW + tabSide, no tabL — TO-252/TO-263) as a wide stub in the lead loop, seated on `leadPos`'s top slot. On the 3-lead entries that slot (1 of 0..2) is the centre, so they rendered correctly by luck; on TO-252-5 / TO-263-5 (slot 1 of 0..4) the plate sat exactly one pitch off the body centre (measured: plate centre 262.8 vs body centre 364.4 in preview units = 1.27 mm at TO-252-5's pitch; TO-263-5 offset one 1.70 pitch likewise). The footprint now mirrors the chart's tabSmdDraw: the plate is a dedicated rect, tabW wide and one stub long, centred on the body edge, and the lead loop skips the tab side. NO catalogue data changed — `leadPos` stays as settled in (a1) (its top slot still centres the grid for the remaining rows); TO-252-3 / TO-263-3 plates are byte-identical (they were centred), SOT-223 is untouched (it declares no tabSide; its numbered wide-stub pin keeps the old path). TO-220-5 was investigated alongside (Mingjie's screenshot 2) and measured CORRECT: chart body/tab construction identical to TO-220-3 (body 298×337 units, plate centred on the body at every pose, footprint plate path centred, five footprint leads symmetric about the body centre) — its outer lead centres sit at the body edges (±5.08 mm on the 10.2 mm body), which is the TI T05A drawing truth the (a1) census recorded ("noted so it isn't mistaken for a rendering bug at sign-off"); no change made.

## TO-220-5 pitch corrected to 1.70 BSC + DPAK/D2PAK aliases completed (2026-12-25)
- Mingjie, on the TO-220-5 footprint/preview screenshot: "Pins are falling off body in both preview and pinout charts, find a better data source to audit and fix it." He was right, and the (a1) census note this desk hid behind was WRONG: the census's "TI T05A" claim does not survive the primary drawings. No TI package named T05A carries a 2.54 grid for this part — TI's actual TO-220-5 outline is KC0005A (LM2576 datasheet SNVS107G, package outline 4215009/A 01/2017), which dimensions the five leads at "4X 1.7" with body width 9.65–10.67. Three primary sources agree on the pitch: TI KC0005A (4× 1.7 mm); onsemi CASE 314A-03 (straight TO-220-5; LM2931/CS8126/CS8156 TH suffix) dim G = 0.067 BSC = 1.702 BSC, lead width dim D 0.635–0.965, body width dim B 9.906–10.541; Micrel/Microchip 5-Lead TO-220 drawing (LM2576/MIC29302 family) 0.067 ± 0.005 in pitch, 0.032 ± 0.005 in (0.81) lead width, 0.268 REF (6.81) across the outer centres = 4 × 1.70. The staggered form is a leadFORM of the same grid (onsemi CASE 314B-05 "OFFSET": G 1.702 BSC with the rows offset in depth, dim H 4.216 BSC) — from the front the leads still present as one row at 1.70, so the existing single-row model (leadPos [[0,1,2,3,4],[1]], slots read on the pitch grid) expresses the real package with pitch alone; no renderer change.
- The defect, measured on the pre-fix tree (renderPackagePreview, the same footprint drawing the chart footer uses): TO-220-5 lead centres at ±5.08 mm on the 10.2 mm body — outer lead EDGES at ±5.48 mm, i.e. 0.38 mm of lead hanging past the body on each side. The rest of the TO-220 family was audited against primary sources and HOLDS: TO-220-3 / TO-220-2 at 2.54 (Vishay doc 92506 TO-220AB: e 2.54 BSC, e1 5.08 BSC, E 9.96–10.36, b 0.71–0.91; the -2's leads sit at the outer slots, e1 = 5.08, per WeEn SOD59) and TO-220F-3 / TO-220F-2 at 2.54 (onsemi TO220M03REV5; ST TO-220FP drawing 7012510A-H: G 4.95–5.20 across leads 1–3, G1 2.4–2.7, H 10.0–10.40) — every one of those four measures 2.16 mm of body margin beyond the outer lead edges, before and after.
- Fix (catalogue data only, js/data.js): TO-220-5 pitch "2.54 mm" → "1.70 mm"; lead stays "0.8 mm" (onsemi mid-range 0.80, Micrel nominal 0.81); body/span/tab unchanged (they match the same drawings). After: centres at 0, ±1.70, ±3.40 mm; outer edges at ±3.80 mm — 1.30 mm inside the body edge each side. This SUPERSEDES the (a2)-follow-up entry above where it calls TO-220-5's ±5.08 centres "the TI T05A drawing truth" and "measured CORRECT" — that measurement verified the renderer against the data, never the data against a drawing. The (a1) census flag #5 in pa-to-variants/REPORT.md is likewise superseded.
- DPAK / D2PAK aliases completed (Mingjie, same day: "Why don't you add the DPAK and D2PAK as alias in the package list, these are very common, right?"): the existing alias mechanism is the `aliases` array on the PACKAGES entry, surfaced as the "Also known" row in the Package panel (js/app.js) — TO-252-3 and TO-263-3 already carried theirs from (a1), which is why only the newer entries lacked them. Now: TO-252-3C and TO-252-5 gain "DPAK"; TO-263-5 gains "D2PAK"; TO-263-3C keeps "D2PAK 2L" first (its industry name, pinned) and also carries "D2PAK". Alias-only: no render changes (the sweep below is the proof).
- Verification: suite 179/0 on the staged tree (the packages test now pins TO-220-5 pitch/lead with the drawing citations and the four alias sets). Render sweep (1,690 renders: every library part + generic example at every step, every catalogue package preview + chart at steps 0–3): the ONLY changed renders are TO-220-5's preview and its four chart steps — exactly the corrected package; every library part and every alias-touched package is byte-identical. Playwright on the real staged page, Mingjie's exact case reproduced before/after: on the base tree the TO-220-5 preview leads sat at x 85.0 and ended at 643.8 against the body's 104.4–624.4 (0.38 mm past each edge, live-measured); on the staged tree they sit at 170.6–558.1 (1.30 mm inside each edge, centres 86.7 units = 1.70 mm apart), the Package panel shows "Also known: DPAK" (TO-252-3C, TO-252-5), "Also known: D2PAK" (TO-263-5) and "Also known: D2PAK 2L, D2PAK" (TO-263-3C), selection by the TO-252/TO-263 names is unchanged, and there are no page errors. The chart renders cleanly at all four orientation steps for every TO-220 variant (the chart footer footprint is the same footprintGroup geometry source as the preview — render.js: "one geometry source").

## Load image by URL: `image.src` shipped (2026-12-25)
- Mingjie's "Ship it" (2026-12-25 17:41) on the Library desk's SPEC-FINAL (~/workspace/pa-image-link/SPEC-FINAL.md), FULL scope: `image.src` accepts an arbitrary HTTPS raster URL (.png/.jpg/.jpeg/.webp/.gif) or an app-relative `library/...` path (.png/.jpg/.jpeg/.webp), resolved against the app root. When src is present and valid it is the image's ONE source: canonicalize clears `data` to "" and forces `link` to null; uploading a file clears src, applying a link clears data, and `refreshLinkImage` writes NO share copy for a src state. `iw`/`ih` are recorded at Apply (the editor preloads), so layout is final before the bitmap loads; a dead host renders the chart geometry with an empty image area and no placeholder. Refusals, at Apply and at canonicalize: http:// → "Image link refused: use HTTPS, not HTTP (mixed content)."; any .svg source → "Linked SVG is not accepted. Upload the SVG instead, so it can be sanitized." (upload stays the only SVG door); a link that fails to load at Apply keeps the previous source untouched; any other unusable form is dropped by canonicalize, not stored. Editor: Image Overlay gains a Source segmented control (Upload | Link), an Image Link row (URL field + Apply with preload), and a note line naming the linked source and its dimensions ("Linked image — <src> (W × H). Not embedded in JSON."). Fit/Stretch/Custom, scale, opacity, move, Rotate and wheel-zoom all operate on linked images through the same path as embedded ones (renderer: `im.data || im.src`, footprint photo likewise, dims backfill probes src).
- Share links stay self-contained `#p3.` with everything EXCEPT the image: the codec's `imageExt` slot 15 gains an optional 7th element carrying src (`[ptX, ptY, 0, flipY, iwOr0, ihOr0, src]`); lengths 3/4/6 stay valid, old links decode unchanged, and a src link opened in an old build degrades to no image, never a crash. The `#lib.` reference-link idea is rejected (Mingjie) — no compatibility shim for it was built.
- EXTERNAL-IMAGE EXPORT RULING (Mingjie, 2026-12-25 17:37, superseding SPEC-FINAL §3's CORS table for external URLs): an external src image's copyright status is unknown, so its bytes are NEVER baked into a download, regardless of the host's CORS policy. PNG export is BLOCKED for any chart whose image is an external src URL, with a message saying why; SVG and JSON downloads stay allowed for external src because they carry the LINK, not a copy — the SVG keeps the https reference and the status line warns it is not self-contained. Library sibling images are licence-audited, so they behave exactly like embedded images: exports fetch-embed the sibling bytes first (PNG rasterizes the embedded SVG; SVG downloads self-contained); if that same-origin fetch ever fails, PNG stops with a message and SVG keeps the reference with the not-self-contained warning — never a silently blank image.
- Static-page fix (SPEC-FINAL §5, Function's choice): `scripts/build-library.mjs` EMBEDS the in-repo sibling bytes as a data URI for rendering the /part/<slug>/ pages and og.svg (the app-relative href would resolve against the page depth and 404). The state's src stays set alongside, so the page's "Open in Editor" link still carries the reference via the codec, not the bytes. External src values are never fetched by the build.
- A5 remainder fixed in the same bundle (Mingjie's direction in the ship order): `designJson` (js/editor/package.js) now excludes the manufactured share copy (`image.link` → null) from the edited-or-not comparison, so loading an embedded-image library part no longer raises a false "Replace?" dialog after refreshLinkImage writes its copy; the comparison's other inputs are untouched.
- No library part was converted to a sibling in this bundle — conversions are Library-desk ships on top of this field. The three test re-pins named in the prototype report (REPORT §4) were pins on the prototype tree's CONVERTED Arduino fixture; since no conversion ships here, the embedded fixture stands and those pins pass unchanged — the re-pins land with the Library conversion bundle that changes the fixture.

## DIP-64 package + MC68000 part (2026-12-25)
- Mingjie (Library chat): the Library desk manages library, packages and related code — "just add DIP-64 and Motorola 68000 yourself. Don't rely on function chat." This is the first package-catalogue ship under that expanded scope.
- Package: the catalogue had no DIP-64. Added in the DIP block after DIP-40, in the block's exact entry pattern: pins 64, sides 2, body "20.4 × 81.5 mm", span "22.86 mm rows", pitch "2.54 mm", lead "0.5 mm". Source: Motorola M68000 User's Manual (Freescale/Motorola, 9th edition), Section 11.2, Figure 11-10 — Case 754-01, P suffix: A 81.16–81.91 (nom 81.5), B 20.17–20.57 (nom 20.4), G 2.54 BSC, L 22.86 BSC. The handover brief's "Case 711-02" does not survive the drawing: Case 711 is Motorola's smaller plastic-DIP family (711-03 is the 40-pin outline in the same manual series); the 64-pin P-suffix outline is Case 754-01, and the brief's dimensions (22.86 span, ≈82 × 20 body) match it.
- Part: MC68000 (library/cpu/motorola/MC68000--DIP-64.json), built through the canonical pipeline (template clone → parseJsonV1 → jsonV1Text) from the 6809 part in the same folder. All 64 pin assignments from the same manual, Section 11, Figure 11-1 (64-Pin Dual In Line). Labels follow the existing CPU parts: plain names for active-low signals (the Z80/6809 precedent), R/W with its slash, VCC pins carry the P badge + "5V" comment, GND pins the G badge; the function sets are the shared CPU template, categories mapped as on the 6809/Z80 (A1–A23 Address, D0–D15 Data, CLK and E Clock, RESET Reset, IPL0–IPL2 Interrupt, the remaining control signals System). Spec from the manual §1.1 (16-bit data bus, 24-bit address bus, 16-Mbyte direct addressing range) and the MC68000 speed grades: "16-bit CPU / 24-bit address bus\n16MB address space / 5V / up to 12.5 MHz". Library index regenerated (200 parts).
- Test re-pins: the PACKAGES count 106 → 107 with this addition noted in its comment; the DIP-64 entry is pinned in the packages suite with the Case 754-01 citations (the DIP-28N pinning style); the curated-library file count 199 → 200.
- Verification: suite 181/0 on the shipped tree (baseline 181/0 re-measured on the head it landed on — main moved during the work as the image.src ship landed, so the change was transplanted onto that head and re-gated there). Render sweep, base vs shipped tree: all 199 pre-existing parts at every orientation step (956 renders per view) byte-identical in the pinout area, the footer and the package preview — the only new renders are the MC68000's own. Playwright on the real page: MC68000 opens from the Library panel with all 64 pin numbers and every signal label present, title/spec centred, no overlaps, no page errors; the 6809 opens unchanged as the control.

## Gap sequence turns with the part: pkgGap rotation fix (2026-12-25)
- The defect (investigation ~/workspace/pa-pkggap-invest/REPORT.md, Mingjie's report of SOT-23 at the 180°/270° poses): `rotateSides` reversed a side's pin order at orientation steps 2/3 but left every pin's gap attached to the pin, so the space that belonged between a pair landed at the head of the turned band — the gapped pair's spacing collapsed by exactly one pitch (SOT-23-3 pins 1–2: 84 units measured where the package geometry says 168) and the gapped pin sat one slot in. Band totals were unchanged, which is why nothing noticed.
- The design (Mingjie's framing, approved with the wider shared-mechanism scope 2026-12-25 18:16): a gap is a property of the SPACE BETWEEN two pins on a physical side, not of a pin. Each side is defined once in a fixed canonical direction in the part's own unrotated frame (top/bottom read left→right, left/right read top→bottom) as a sequence [leading space] pin, space, pin, … pin [trailing space] derived from the package dimensions/pitch; that sequence is physical truth and never changes on rotation. Rotation only MAPS the sequence onto the chart side it lands on, in that chart side's fixed reading direction; when the mapping runs backward the sequence reverses AS A WHOLE, spaces included — equivalently, per pin: rendered slot = fieldSpan − 1 − physical slot, fieldSpan being the larger of the two physical sides' spans on that axis (the shared field both sides are laid out in, field-alignment slack included in the trailing space).
- Implementation: ONE transform, `turnBands` (js/model.js), applied at every band-construction turn — chartBands (fanout, image dropped-side and 1-row-header paths), the twoBandSides diamond path (per-segment, via `reverseBandSegment`), and the quad padMap in js/render.js (with `zeroTrail`: pads centre on their body edge, so no gapEnd and no field slack enter — a pure sequence reversal, the per-edge total invariant). Every gap consumer (L/R stacks, layoutBand, flatStackLen/flatTrailOf, padMap) already accumulates the gaps the pins carry, so transforming the pins at the turn fixes all of them at once; built-in pkgGap and user gaps (pin.gap / gapSet / gapList, all one gapMM total) go through the same path, as do Image packages (an asymmetric board's rows are a canonical sequence in the part frame). A reversed side's pins are transient CLONES carrying the transformed total as gapSet, rebuilt on every call and never stored; a pin whose total does not change keeps its object identity. The reversed band's trailing term (the physical side's leading gap, which has no pin to ride on) rides on the band array as `.trail`, read by the two trailing-term consumers (the L/R stack body bottom, flatTrailOf) in preference to the physical-frame gapEnd read, which unturned bands keep.
- The Pins editor stays PHYSICAL-frame for gap values (settled inside the work, as the investigation asked): gap cards show and edit the physical per-pin totals, so pins.js resolves any band pin back to the state pin by number wherever a gap is read or written (gapRowEl, the gap-item builder, addGapBelow). Drag commits already resolved pins by number and are unchanged. sideDir user flips were NOT implicated by the Uno test and stay as they are.
- The EP overlay anchor (the investigation's other open check) follows by construction: it parks where the first numbered pin of the bottom band begins in the same layoutBand accumulation, so it moved with pin 4 for SOT-23-5 at step 2 in step with the corrected band (measured in the rendered SVG: EP glyph exactly one slot ahead of pin 4's number before and after; pin 4 itself moved from slot 1 to slot 0).
- Scope of render change, measured by the golden sweep (200 parts × every step × both views + previews, 2,880 renders per pass): renders change ONLY where a populated band reverses carrying an asymmetric sequence — steps 2/3 of the gap-carrying parts (the 4 SOT-23-3 library parts; the CH32 SOP-8/TSSOP-20 parts and the board/USB Custom parts with stored per-pin gaps), plus step 0 of four-side parts whose populated sides reverse at k=3 (the USB shell pins and board customs — the same defect on the k=3 turn, which reverses the top/bottom-sourced bands; their step-0 change is the shell pin moving from the wrong end of its edge to the mirrored end). Steps 0/1 of every flat part and every gapless render are byte-identical; SOT-223's lone middle pin 4 does not move at any step (the control).
- Verification: model-level slot audit of all 200 library parts × every step (18,364 pin placements, expectation computed independently from the physical sequences): 0 mismatches on the fixed tree, 344 on the pre-fix tree. Arduino Uno through every direction on the real page (Playwright, photo loaded via the app's draft restore): per-pin leader/contact residuals at the 180° pose are a UNIFORM constant (−27.6/−27.9 units) for all 32 pins — identical to the pre-fix tree's residual for every pin the bug did not touch (the constant is the classic solve's field-vs-photo-frame relationship, not a per-pin error); the bug's own errors are gone (pin 1: +292.6 → 0, pin 15: +213.0 → 0, pin 9: +22.5 → 0, pin 25: +13.8 → 0, all relative to that constant), and the T/B poses' per-band spread went from 305.0 (pre-fix, step 2) to 0.00 at both steps 0 and 2. Pinning tests in tests/render.mjs ("gap sequence turns with the part") cover every pkgGap package × 4 steps, the frozen SOT-23-3/SOT-223 cases, a user-gapped DIP-14 with a gapEnd trail, and the Uno library part.

## Rotated-pose canvas over-padding fix (2026-12-25)
- The defect (Mingjie's screenshot of the MC68000 chart): in the rotated pose (pins on top/bottom only) the chart canvas carried 361 units of margin per side where the crop rule (canvas = content + spacing.side = 50) intends 50. Cause: the canvas half-width `contentHalf` took its pinout term from `pinoutHalf`, the left/right-band formula, which charges the band depth (311 units on DIPs) horizontally — in this pose that depth is spent vertically, so it was charged twice. The excess is exactly 311.00 units per side for every DIP, independent of pin count (18.2% of the MC68000's canvas width, 25.4% of the 6809's).
- The fix (js/render.js, at the contentHalf max): when the top/bottom layout is active and both side arrays are empty, the pinout's horizontal contribution is the T/B bands' own reach (`tbReachHalf`) instead of `pinoutHalf`. The one-sided collapse branch (exactly one side populated) is untouched, the T/B canvas-widening branch still guarantees `contentHalf >= tbReachHalf`, and the image path's separate margin question (Arduino Uno) is not part of this change.
- `baseContentW` (the Package Size slider maximum) reads `pinoutHalf` directly, not via `contentHalf`, so the slider range is bit-for-bit unchanged — no separate decision was needed.
- Measured effect: MC68000 rotated canvas 3418 → 2795 wide (margins 361 → ~50/side); every changed render (176 of 960 swept) is a two-side part at a top/bottom step, narrower by the amount the side-band formula over-charged (622 = 2 x 311 where it fully drove the width). Pin, band and body geometry is invariant: across all changed renders every non-furniture transform differs only by a rigid X translation (the ink-centring shift re-seating the assembly in the narrower crop), and footer furniture re-lays out inside the new content width (legend reflow, brand rescale, footer re-centring) as the flagged consequence. Classic poses, quads and package previews are byte-identical.
- Verification: check.sh 182/0; full-corpus render sweep (200 parts x every orientation step, footprint-off and full views + previews) against the pre-fix renderer with the classification above; Playwright margin proof on the live page for MC68000 and MC6809 in the rotated pose.

## Library format rollout: sparse writer, positional pins/sets, combined fonts, spec array (2026-12-25)
- Mingjie approved the measured format bundle ("Looks perfect!", 2026-12-25 19:51) and directed the build with everything else held: a chain of phase commits under ONE ref update (his "Several commits in one push?", 19:54), developed writer-first. This entry covers the C2 commit (format boundary + library regeneration); colours (RGB state) are the separate C3 entry, the editor colour UI is C4.
- The written JSON v1 form (full spec: docs/data-format.md, rewritten in C1): `spec` is an array of lines like `marking` (the staged spec-array ship folds in here — its boundary code, index form and consumer joins are this commit's, its separate push is superseded); `sets` are positional `[name, fg, bg]` (Mingjie's order, 19:01); `pins` are positional `[n, row, …]` with tagged blocks (`f`/`fr`/`b`/`c`/`fs`/`bs` — Mingjie's tag grammar, 19:08–19:09: first letter = column family, suffix r = remap, s = spacer) and a trailing gap object for gap-carrying pins (the Px form — one pin shape for every pin); `style.fonts` is one combined object, per role `[family, size, attrs]` with attrs `"B"`/`"I"`/`"BI"` omitted when neither (an omitted attrs is explicit regular, not unspecified; silk's size is `null` when unset); positions are letters (`footPos` L/R, `legendPos` L/C/R); `meta.author` is no longer written (empty in 200/200 files; acceptance stays).
- The writer is SPARSE (jsonV1Text = toJsonV1 → strip-defaults → stringify): a field is present iff it differs from the v1 default for the part's package context, defaults computed by the production pipeline itself from a minimal part in the same context (the sparse bench's proven construction: `ep` by ablation, HDR header leaves by preset regeneration, image leaves against a minimal image carrying the same content). Measured on the pre-rollout library: text bytes excluding image data 2,168,388 → 1,590,839 (−26.63%), per-file gzip sum −30.73% (BUNDLE-5.md; colours excluded — they are C3 and a wash at +17 bytes).
- State vs file form: everything here is a serialisation transform at the js/format.js boundary — canonical state, editor, renderer and the #p3 codec are untouched (positions and fonts keep their state shapes; the codec's style tuple is unchanged). The reader accepts the pre-rollout forms permanently (D7): object sets/pins/blocks, string spec, separate fontSizes/bold/italic (lifted out before key validation and passed with their partial-map semantics), word positions. JSON_STYLE_KEYS loses fontSizes/bold/italic; the schema states the positional forms via anyOf branches ($defs setPositional/pinPositional/blockTagged/fontRole) and the schema↔key-tables test follows the defs.
- Conversion is mechanical and proven, not argued: scripts/convert-library.mjs (kept as the migration tool of record) re-emitted all 200 part files + the index from the asserted base (main 3dbea4e, the post-pkgGap head). State-identity 200/200 (canonical states deep-identical pre/post, frozen into tests/fixtures/pre-rollout-state-hashes.json as a permanent regression fixture — a hash fixture, since the states themselves are 2.2 MB) and render-identity 200/200 (renderSVG + package preview byte-identical for every part; colours had not moved in this commit, so zero exceptions). Suite: 185 passed, 0 failed on the C2 tree (base 182/0; +3 rollout tests). NOT in scope, confirmed closed: set indexing, font-name index, #p4/link changes, minification.

## Library format rollout landed (2026-12-25) + colour zones share the set colour control (2026-12-25)
- LANDING (recorded late — LANDING.md Step 5 held it for the next convenient commit rather than a second ref move): the rollout chain landed 2026-12-25 as four commits under ONE ref move on base 6632229 — C1 a720f3c (format spec document), C2 d8475cc (format boundary + sparse writer + library regeneration), C3 0efb57f (colours as paint values), C4 62f4be9 (editor colour UI); tip 62f4be9. check.sh green on every commit's tree (182/185/187/188) and on the pushed tree; state-identity and render-identity 200/200 against the pulled head; live Pages verified serving the new form.
- THIS CHANGE (Mingjie, 2026-12-25 21:46: "Could we use exactly the same color popup with function set color fields for lead/package/marking? Limit the colors to the common ones for them."): the C4 colour-zone menu (popups.js openColorMenu, built as a mirror of the sets pattern) is REPLACED by the sets' own control. The control is extracted verbatim from sets.js's makeColorDropdown into js/editor/colorctl.js as makeColorControl({label, get, set, presets, nameOf, seed, bgOf, menuCols}); the function-set Background/Text fields call it with the default configuration (full grouped palette, values shown as their hex — behaviour unchanged), and the three panel zones call it with their zone's presets: the data.js table for that zone, in table order (lead: Shiny gold/Gold/Silver/Warm silver/Copper; package: Black/Charcoal/Dark blue/Dark green/White/Transparent; marking: Auto/White/Grey/Black/Gold). Special paints are preset swatches painted by dotBg (Auto = null, split swatch; Transparent = "none", checker; Shiny gold = "url(#leadGrad)", gold-gradient chip) and write their paint value; a zone's field names the preset whose paint the state holds (colorNameOf) and shows a custom paint as its own hex; the Custom row is the sets' native colour input, seeded per zone when the current paint is a special. Zone menus are 3 swatches wide so they never clip the panel card (.step overflow). The two greyed-out gates (lead on image packages, marking for the header family) go through the control's setOff. State still carries paints only; legacy named states still load through the canonicalize funnel; charts/downloads/links untouched.
## Turned bands are placed in the body frame: turning/placement fix (2026-12-25)
- The defect (Mingjie's screenshots after the pkgGap ship — SOT-23 PNP BEC, ESP32-WROOM-32, Arduino Uno, ESP32-S3 DevKitC-1; investigation ~/workspace/pa-turning-cases/REPORT.md, Phase 0 evaluation ~/workspace/pa-turning-phase0/REPORT.md): the pkgGap fix made every turned band's CONTENT correct (pin order, internal spacings — spread ≤ 0.5 units), but a turned band's PLACEMENT was never solved. Three mechanisms, one family: (1) a reversed band was mirrored inside the stack FIELD (the taller side's extent), while an image part anchors its pins to the fixed mm AREA — every pin of a reversed band inherited (field − area) as a uniform shift (Uno −89.4, DevKitC-1 −113.5, WROOM bottom side −177.3; flat parts immune, their body derives from the field). (2) The L/R stacks edge-anchor a band, but layoutBand CENTRES a T/B band by a length that excluded the trailing space, shifting a turned band's pins by half the missing trail (SOT-23 pin 3 drawn at slot 1.5, +42, at the T/B poses — on a band that was not even reversed). (3) Pin 0 was seated by withEP on the CHART's bottom band after the turn, so it did not turn with its physical side (WROOM: off by (−1322, +166) at step 0; at step 3 the chart bottom was the empty physical top, withEP never fired, Pin 0 fell into the fallback row and lost its badge disc — 95 circles instead of 96). The ~16-unit constant between the two-band and four-band paths is the same family's origin term: the L/R stacks accumulate from 8 above the body edge with the lead a further +8 into its row, so an L/R mirror interval is [8, 8 + axis] (constant axis + 16) where a T/B consumer's is axis + 8; the source frame contributes the same +8 when the source side is L/R, +0 when T/B.
- The design (Mingjie's divide-and-conquer, 2026-12-25 20:34: the package renderer corrected as its own concern; pin rotation always follows the algorithm — recalculate the gaps and update the pins; decouple the two where tangled): placement is solved ONCE, in the body frame, where the turn happens. (a) turnBands mirrors a reversed band within the BODY frame — for an image part the source side's area axis (bodyDimsOf × gapK) plus the mirror constant C = 8 if the source is an L/R side + 8 if the target is (16/8/0); flat parts keep the field frame (already body-true there). (b) A turned band carries its solved total as `.total`; layoutBand centres by it instead of the accumulation that excluded the trailing term. Unturned bands carry no `.total` and keep their authored run-centring exactly. (c) Pin 0 is a member of its PHYSICAL side: chartBands seats it on the physical bottom band, flagged `__ep`, BEFORE the turn; the sequence math treats it as transparent (no gap, no height — an overlay, not a slot), and consumers draw it as the no-slot overlay at whichever end of the turned band the turn carries it to (layoutBand follows it past the last numbered pin when a reversal puts it at the band's end; the L/R stacks position it from its numbered neighbours). This supersedes the bottom-band rule of 2026-12-24 for flat and image parts. The Pins editor is untouched (it still resolves band pins to physical pins by number).
- Scope guard: the solved contract applies only when NOT (sides === 4 && !img). Drawn four-side packages (QFN/QFP and 4-side drawn customs) keep the base chart-frame EP seating and accumulated layoutBand length — their T/B centring convention was in none of the failing cases and was never indicted; whether quad T/B centring should adopt the solved contract is a separate open question for Mingjie, not smuggled into this ship. The USB receptacle parts are image parts (sides: 2) and are in scope.
- Scope of render change, measured by the golden sweep on the shipped tree vs its post-rollout base (200 parts × every step + previews, 1,160 renders): 70 changed, 1,090 byte-identical. Changed: image boards at turned steps only (classic poses identical; WROOM and Pico also at step 0, their default pose being a reversing k=3 pose for the affected band); the four SOT-23-3 parts and AMS1117 (SOT-223) at steps 0/2 (the T/B pin-3/pin-4 fix — SOT-223's pin 4 was the pkgGap control under REVERSAL, but the same run-centring defect misplaced it at the T/B poses); the USB receptacles at turned steps. All DIP, QFN, QFP, SOIC, TSSOP, TO and header parts are byte-identical at every step. ⚠️ UPPER-CASE FLAG (carried from the Phase 0 evaluation, Mingjie's ship order 2026-12-25 21:48): THE USB PARTS' DEFAULT POSE IS A k=3 POSE, AND THEIR LONE OPPOSITE-SIDE PIN (THE SHELL PIN, E.G. MICRO-B PIN 6) WAS ITSELF MISPLACED BY THE DEFECT AT THAT POSE — DRAWN 34 UNITS FROM THE AREA'S TOP EDGE WHERE ITS PHYSICAL SEQUENCE PUTS IT AT THE EDGE'S CENTRE. THE FIX MOVES THAT PIN AT THE DEFAULT POSE: THE MICRO-B / MINI-B / TYPE-A / TYPE-B PREVIEWS CHANGE, AND ON THE POST-ROLLOUT LIBRARY THE TYPE-C DEFAULT POSE + PREVIEW CHANGE THE SAME WAY (ITS SHELL LABEL MEASURED MOVING ALONG ITS EDGE TO THE SOLVED POSITION). IT IS THE ONLY CLASSIC-POSE RENDER CHANGE IN THE SWEEP, AND IT IS A MEASURED FIX, NOT A REGRESSION.
- One estimate residual, named: an image part's half-turn puts its sides on the chart T/B bands, whose length is now the solved total; that total feeds the R2 canvas ink estimate and over-reads by ~4, so image parts centre with a ~−4 residual at their half-turns (measured −3.8..−4.2 across the boards and USB receptacles; image parts whose pinout is the widest row — Blue Pill, Pico, Type-B — still read ~0). The drawn pins are rigid-exact; the band-centring test pins the residual as a class (image parts at k%4==2 bounded to [−5.5, 1]), the same treatment as the five CH32 parts' named −4 residuals.
- Verification: check.sh 189/0 on the shipped tree (post-rollout base 188/0; +1 new test, the three Phase 0 failures re-pinned — "gap sequence turns with the part" now derives a reversed pin's expected slot from the classic pose in the correct frame (pair field for flat parts, the source side's area axis + origin constant for image parts); the unification test's ESP32 assertion now pins Pin 0 at the end of the chart right band, seated on its physical side; the band-centring residual above). New pinning test "turning: a turned pose is the rigid turn of the classic pose" renders the focus parts (SOT-23 PNP BEC, Arduino Uno, ESP32-S3 DevKitC-1, ESP32-WROOM-32 incl. its pose-invariant circle count of 96, 74HC00 and CH592F as symmetric controls) and compares every turned glyph against the rigid turn of the classic pose's own glyphs — expectations from the classic pose alone, never from the turn machinery; bar 10 units, worst measured 8. Playwright on the real page (the 4 focus parts × 4 steps, states loaded via the app's draft restore): all glyphs within 8.0 of the rigid turn, WROOM 96 circles at every step, Uno photo-contact residuals 0.0 spread at steps 0/2 and a uniform −0.0 with worst per-pin deviation 0.0 at step 3, zero page errors. Known harness artefact, NOT a drawing error: 10 CH32 SOP/TSSOP part-steps read 60–136 in the Phase 0 glyph harness identically on base and fixed trees with byte-identical renders — the harness's number-text extraction misreads those parts' corner pins at 180°/270°; refining it to measure lead rects is a follow-up, not part of this ship.

## One solver, one path: package geometry is solved once in the part frame (2026-12-25)
- Mingjie's decision (2026-12-25 22:11, Function 6 chat, after the turning/placement fix landed): "Looks we have a perfect solution now… Document this as a decision, new package added later should follow this solution, if it breaks, we need update the algorithms first before adding it." This entry is that decision. It governs all package geometry work from now on, on both desks.
- THE PRINCIPLE — no duplicate code path for any side or any package kind. All packages — ICs, Connectors, Images — go through the SAME geometry solution. The package measures are defined once (body, pitch, span, and the side sequences with their spaces); from those measures alone, every element's position is calculated: each pin, pin number, lead, band, badge, function block, marking, dimple, and Pin 0. A side is not a code path: it is the set of elements whose solved positions lie on that edge, in sequence order. One, two, three or four sides — one calculation.
- THE FRAME — positions are calculated with the CENTRE OF THE BODY as the base point (the origin), in the part's own frame. Symmetry is a consequence of the arithmetic, not something the code checks: opposite sides are negations of each other, opposite pins mirror through 0, and a centred lone pin (SOT-223 pin 4, a SHELL pin alone on its side) lands at 0 by construction. No frame besides this one is ever solved in: there is no stack-field frame, no area frame, no chart frame competing with it — the disagreements between those frames were the measured root cause of the 2026-12-25 turning defects.
- ROTATION — orientation is applied AFTER solving, as a pre-calculated rotation/transform matrix over the solved positions (and over each element's outward direction). A turned pose is the classic pose transformed; it is never recalculated by a second path, so it cannot disagree with the classic pose. The renderer draws transformed positions and calculates nothing about placement.
- THE GAP RULE (Mingjie's operational statement, 2026-12-25 22:09, recorded in substance): before rotating, check whether the rotation will change the direction of the pins and gaps on a side. If not, no change. If it will: fill in the gap on the right (materialise the trailing space, so the side's sequence has a space at both ends), reverse the order of pins and gaps as a whole, then remove the gap on the tail — done. In the centre-frame solution this rule is implicit (a gap is a distance between solved coordinates, and the matrix reverses order automatically), but the rule remains the correctness statement for any sequence-based consumer, the Pins editor included: any code that manipulates side sequences must satisfy it.
- THE NEW-PACKAGE RULE (the operative instruction): any package added later must follow this solution. If a new package breaks the algorithm, the ALGORITHM is updated first — generalised, never special-cased — and only then is the package added. No per-package exceptions, and no second path grown to accommodate one part. This binds both desks: Library parts must be expressible in the shared measures (a part that needs a measure the format cannot state is a format/algorithm problem to solve first, not a data workaround), and Function owns the algorithm that consumes them.
- STATUS, honestly: the shipped fixes — `3dbea4e` (gap sequence turns with the part) and `af168a7` (turned bands placed in the body frame) — implement this principle WITHIN the current band pipeline: one turning transform, placement solved once in the body frame, Pin 0 seated on its physical side. The full centre-frame/matrix refactor (one solver emitting finished positions from the body centre; orientation as a matrix over them; the stack and band consumers retired into a single drawing path) is the approved next step and will make the code match this decision structurally. The decision governs from now, including work done before that refactor lands: new code is written toward the centre-frame solution, and nothing new may introduce a per-side or per-kind geometry path.

## One solver, one path: geometry solved once in the part frame; Pin 0 is a special element (2026-12-25)
- The trigger (Mingjie, 2026-12-25 22:14, spot-checking USB Micro-B): the chart rendered correctly (5 contacts right, SHELL on top) but the Pins editor listed 9+ rows for the 6-pin part — pins 1, 5, 6 twice. Root cause, measured: `pinGroups()` in js/editor/pins.js deduplicated by OBJECT IDENTITY, while turned bands carry gap CLONES of exactly the pins whose transformed gap total changed (Micro-B at the screenshot pose: pins 1, 5, 6). The state pins for those numbers were never marked seen, so `withExtra()` appended them again as an ungrouped trailing group. A second case the same evening (ESP32-WROOM-32): Pin 0 sat at the end of the chart right band — the turning fix had seated it on the physical bottom side (the 15–24 side) before the turn, but Pin 0 is assigned to NO physical side in the part data, so the seating invented a home side for a side-less pin.
- Mingjie's principles (2026-12-25 22:04–22:16) are recorded in the decision entry above ("One solver, one path"); this entry is that refactor's ship note, and it closes the STATUS paragraph of that entry: the code now matches the decision structurally for side sequences and Pin 0.
- Implementation (js/model.js): the centre-frame solver. `solveSideSequences` solves every physical side once: each entry carries its leading gap, height, start/end along the side's accumulation axis, and its centre measured from the body centre (image parts: the mm area's centre; flat parts: the pair field's centre). `turnSolvedBands` applies the turn to the solved sequences — the side map is derived from rotateSides; a backward side is mirrored in its frame interval (first pin takes the source's trailing space plus the frame slack, each following pin takes the gap that followed it, the source's leading gap returns as the band's `.trail`; turned bands carry their solved frame total as `.total`). `turnBands` is now exactly solve + turn, and every band consumer (chartBands' fanout/dropped-side paths, the twoBandSides diamond path via reverseBandSegment, the quad pad map with zeroTrail, the L/R stacks, layoutBand, the Pins editor via editorBands/editorSides) reads the solver's output — no consumer re-derives a band. `solveEPElement` solves Pin 0 as a named special element; chartBands attaches it to the bands object as `.ep` — no side's sequence, gaps or totals include it, and the af168a7 physical band-seating (`withEPPhysical`/`__ep`) is REMOVED. The renderer applies the EP display rules from the element: layoutBand builds the no-slot overlay entry at the head of a populated chart bottom band from `bands.ep`; an empty bottom band keeps the centred fallback. In the Pins editor, Pin 0 lists on top of the side groups (displayPins already led with it once no group carries it) and pinGroups now resolves every band entry back to its state pin BY NUMBER (the clone-duplication mechanism is dead by construction, not by patch: membership and the ungrouped-extra computation both read pin numbers).
- File format, share links and JSON are untouched — this is a code-path refactor only.
- Scope of render change, measured by the golden sweep vs the af168a7 build (200 parts × every step × both views + previews, 2,880 renders per pass): 18 changed, 2,862 byte-identical. Every changed render is an EP-carrying part at a turned pose (ESP32-WROOM-32 steps 0/2/3; USB Type-B 2.0 and 3.0 steps 0/2/3 — the receptacles' Pin 0 is their centre pad): with EP off, base and shipped renders are byte-identical at every one of those part-steps, and every numbered pin's glyphs are identical with EP on (the single glyph difference in the corpus is Pin 0's own badge letter at WROOM step 3, where the EP moves from the in-band overlay to the centred fallback construction, which never carried it). Classic poses are byte-identical everywhere. ⚠️ UPPER-CASE FLAG: AT TURNED POSES, PIN 0 NO LONGER TURNS WITH ANY SIDE — IT FOLLOWS THE EP DISPLAY RULES AT EVERY POSE (OVERLAY AT THE HEAD OF A POPULATED CHART BOTTOM BAND, CENTRED FALLBACK OTHERWISE), PER MINGJIE'S RULING OF 2026-12-25 22:16. THIS SUPERSEDES THE af168a7 PHYSICAL-SIDE EP SEATING.
- Verification: check.sh 190/0 (baseline 189/0; +1 new acceptance test — Micro-B band integrity and the WROOM EP-element rule at every step; re-pins, each justified by the ruling: the rigid-turn test now compares WROOM's NUMBERED glyphs and asserts pose-invariance on the pin-number discs (39 at every step) instead of the raw circle total (96/96/96/95 — the fallback construction carries no badge disc); the EP-placement and unification tests now assert Pin 0 as bands.ep instead of a band member; the body-bottom anchor test expects the EP overlay glyph at the drawn bottom band's head; the editor source assertion follows the number-based once()). Playwright on the real page (work tree served locally): Micro-B at the screenshot pose — chart glyphs exactly 1–6, editor Right group 1–5, Top group 6 SHELL, exactly 6 pin cards and 2 gap cards; editor round-trips on Micro-B (add pin to Top → 7 cards, undo → 6, redo → 7, remove pin 7 → 6, duplicate gap → 3 gap cards, undo → 2); WROOM at every step — exactly one Pin 0 chart glyph, editor lists Pin 0 first, once, inside no side group, 39 cards; Uno glyphs 1–32 at every step; LM358 editor cards exactly 1–8 at every step; zero page errors.
## One solver, one path — Stage 2: element geometry moves into the solver; Micro-B end-space case closed (2026-12-25)
- Stage 2 of the refactor above (Mingjie, 2026-12-25 22:41: "Start refactor the calculation, including package body, leads, pins, pin numbers, badges, func blocks, and bands. Everything around it."). The pure element geometry that remained inside js/render.js now lives in js/model.js next to the sequence solver, moved VERBATIM (formulas unchanged, including the length-estimate font fits — label.length × factor is part of the geometry contract, not real text measurement): solveBlockMetrics (chip W/H, line height, pitch, badge radius — the renderer's CHIP_W / CHIP_H / LINE_H / BADGE_R are now paint-time aliases for its values), solvePinLines (the pin-line decomposition: badges / comment / functions with columns), solveBadgeReserve, solveBadgeAnchors (the bandEndL → badge0 → fn0 anchor chain — ONE definition; the three re-derivations in the ratio re-base, the half-turn re-base and the QFN width re-base all call it), solveNumberSlot (the 76 / 14 pin-number slot), solveNumberFs (pin-number glyph sizing), fitBlockFont / fitCommentFont, pin1DotDiaMm / dipNotchRMm / PIN1_DOT_INSET (the body-detail size rules, both views), and the footprint geometry: DIM_FS / DIM_PAD / DIM_ARROW / DIM_TEXT / dimTextW / DIM_INK_H / DIM_LABEL_GAP and footprintBox itself (the reserved box, per-side reserves, tab body rect) — render.js re-exports footprintBox so existing importers are untouched. What did NOT move in this stage, named plainly: renderSVG's body/frame mutation cascade (pkgX/pkgW/pkgTop/pkgBot shifts, bandTop/pkgTop re-anchoring, R2 centring) and the per-pin paint geometry in drawPin / drawBandTB / layoutBand / footprintGroup — these interleave placement with paint and module globals, and moving them safely needs its own pass; they consume solver output for everything listed above but still accumulate some positions locally. No render changes were taken to force them.
- Render scope, measured by the golden sweep vs 982378c (200 parts × every step × both views + previews, 2,880 renders per pass, two passes): 0 changed — every render byte-identical. check.sh 191/0 (baseline 190/0): +1 new test (the Micro-B definitive case below); two re-pins, both structural — the gap-scale test now asserts LINE_H arrives via solveBlockMetrics (which derives it from lineHeightPt), and the unify-move test's no-quad-carve-out assertion is scoped to chartSides itself (footprintBox, now in model.js, legitimately tests pkg.sides !== 4 for tab geometry).
- The Micro-B end-space case (Mingjie, 2026-12-25 22:47, corrected 22:51, pinned as the definitive test case 22:53): pins 4 (ID) and 5 (GND) are ADJACENT; the 2.23 mm space is a fixed physical END space of the contact side, adjacent to pin 5's OUTER side. Measured verdict: the Stage 1 SOLVER already produces the correct sequences at every step — 0° (chart BOTTOM) and 90° (chart LEFT): [Gap, 5, 4, 3, 2, 1]; 180° (chart TOP) and 270° (chart RIGHT): [1, 2, 3, 4, 5, Gap] — and the chart spacings confirm pins 4/5 adjacent at normal pitch everywhere (end spaces are absorbed at the field ends, as in the classic pose). The defect was in a CONSUMER: the Pins editor built each group's gap cards from the STATE pin's physical gap sequence, placing pin 5's card directly before it in the turned group — at 180° the TOP group read [1, 2, 3, 4, Gap, 5], an interior gap that does not exist. The editor now recognises a group's physical HEAD pin (the pin whose leading gap is the side's head end space): when a turn carries that pin to the group's last position, its gap cards render AFTER it, at the group's tail end; when it leads the group they stay before it; the whole-item display flip preserves the adjacency either way. Drag commits are unaffected in value: a gap card left at a band group's end already lands as an extra entry on the last pin (commitBandDrag), so the 2.23 stays pin 5's total. The SHELL side's 1.05 mm is the same end-space form on its single-pin side (pin 6's leading gap or the band trail at every step — measured). The case is pinned in the suite by name ("Micro-B end gap: the 2.23 mm end space reads at the side's end at every orientation") asserting all four sequences from chartBands AND editorBands, the SHELL end space, and the editor's head-at-tail rule.
- Verification: golden sweep 0 diffs (above); Playwright on the real page served from the shipped tree — Micro-B editor at 180°: TOP group cards [1, 2, 3, 4, 5, Gap(5)]; at 0° the BOTTOM group shows the end gap at a group end adjacent to pin 5 (display-flipped reading [1, 2, 3, 4, 5, Gap(5)]); at 270°: Right [1–5] + trailing Gap(5), Top [Gap(6), 6]; chart glyphs 1–6 at every step; WROOM every step: one Pin 0 glyph, editor Pin 0 first, 39 cards; Uno glyphs 1–32 every step; CP2102 (QFN-28, leadless) glyphs 0–28 at all 8 steps; TO-252-5 footprint + tab: mm dimension labels at every step; LM358 editor cards exactly 1–8 at every step; zero page errors throughout.

## One solver, one path — Stage 3: footprint internals, body rect, pad map, tab element, marking/brand/text, frame + footer (2026-12-25)
- Scope (Mingjie's full-scope order 2026-12-25 22:41, final stage): every remaining audited placement computation moves into js/model.js as a solver; the renderer keeps string formatting and glyph emission only. Stage 3 clears the leftover inventory from the two late audits (body/leads/footprint; marking/frame/preview) on top of Stage 1 (982378c) and Stage 2 (ed8519b).
- Footprint internals (Item 1): footprintGroup's duplicated geometry now comes from solver descriptors in model.js — footprintScaleOf, footprintLeadGrid, footprintTabSides, footprintTabSplit, sideLabelSlide, solveBottomRow, footprintHeaderCells, footprintHeaderDimsOf, footprintDipShoulder, footprintTabHole, footprintLeadRects, footprintPads, footprintBodyOf, footprintPin1Dot, footprintMarking, footprintDimsOf; footprintBox is rewired onto the same pieces, so the box the layout reads and the group the painters emit can never diverge. Two byte-identity traps recorded: the plain body rect needs its toFixed(1) formatting preserved, and the lead grid must fold the box origin into grid0 itself — float addition order is load-bearing.
- Body rect (Item 2): the four mutation sites over pkgX/pkgW/pkgTop/pkgBot are solver steps with snapshot in/out, applied at the historic sites in the historic order — bodyWidthFor, solveBodyBase, solveDiamondHalfH, diaCornersAt, diaPolyAt, solveEPAnchorY (epAnchorY folds into this family), solveTabBodyRect, solveRatioCentreDy, solveDiamondGrow, solveBodyResize. The Keep-Ratio centre growth is split into centreGrowLayout + centreGrowRect so each site interleaves its pinoutBottom read exactly where the historic code did: the bands4 sites read pkgBot + 2*d BETWEEN the halves; the two-band sites read the final pkgBot after both. Float op order is load-bearing at the last bit — (x + d) + d is not x + 2*d, and the net-zero pkgTop += d / -= d pair is NOT elided.
- Pad map (Item 3): solvePadMap + padPointIn in model.js, keeping the LOCAL chipH-clamped padK recompute — it does NOT reuse the render gapK (the audit's explicit caution).
- Tab element (Item 4): solveTabElement + tabReachOf + solveTabPlate on the solveEPElement pattern (classification + reach + plate geometry solver-owned; the renderer keeps the two emission forms and fill selection).
- Marking/brand/text (Item 5): solveTextMetrics, solveSilkMetrics, solveSilkPlacement, solveBrandReserve, solveBrandPlacement. The two divergent silk placement branches (normal body-frame vs Image-area) are NOT unified — the audit's caution stands; both are solver modes of one function, branches intact. Brand reserve (phase 1) and placement (phase 2) stay two calls: the reserve feeds the frame's contentHalf before the frame exists; placement runs after the crop.
- Frame + footer (Item 6): solveChartFrame simulates the whole cascade (content half-width, one-sided collapse, widen-to-margin, T/B widen, crop, flush composed-row fit, integer snap) and returns the final frame values PLUS the ordered shift list — the renderer applies each shift to its live anchors at the historic sites in the historic order, so every intermediate read sees the historic geometry. solveFooter owns footprint width/scale/position and the legend/spec beside-area metrics; the EP squeeze is the explicit second footer call, solveEPSqueeze. solveInkExtent owns the R2 band-centring ink estimate (the image placement helper is injected). The data-* attributes app.js reads back (footW, contentW, baseContentW, silkFs and the rest) are emitted exactly as before.
- T/B band entry layout: layoutBand's entry walk (per-pin axis offsets, lead centres, EP overlay parking, solved-total length, strip extent) is solveBandLayout in model.js, linesOf injected.
- Named remainder (audit-grade reason): imagePlacement/imageDims stay in render.js. They are already a single shared source (every image paint reads the one helper; solveInkExtent receives it by injection), so no consumer duplicates the arithmetic. Moving the definition into model.js would need model.js to import svgViewBoxSize from format.js, and format.js already imports model.js — the dependency direction forbids it. themeDecor, footprintPhoto and the glyph painters (chip/badge/commentChip, drawPin, drawBandTB) only emit from solved anchors and solver metrics.
- Test re-pin (one, justified): tests/editor.mjs's IMG bundle assertion pinned the literal source line "let pkgW = isImg ? ..." in render.js; that computation now lives in solveBodyBase in model.js, so the pin reads model.js for the moved formula and render.js for the solveBodyBase call. No behavioural assertion changed.
- Verification: golden sweep vs the ed8519b baseline — 2,880 renders (200 parts x orientation steps x views + package previews), 0 diffs, 0 errors; the Micro-B definitive case and the WROOM Pin 0 rule keep passing by name in the suite. Suite 191/0 on the staged tree (stamp regenerated). Playwright on the real page served from the shipped tree: the 7 original cases + Micro-B chart/editor sequences, WROOM steps, Uno directions, TO-252-5 footprint, QFN leadless — all pass, zero page errors.

## Pins editor refactor — fixed directions, gapless by-number default, bands listed verbatim (2026-12-25)

Mingjie's spec (23:45) and band-model ruling (23:47), landing
with the item-7 verbatim listing above:

- ONE managed band model: the solver's band output
  (chartBands, reading the physical sequences + orientation +
  the sideOrder/sideOrder4 overrides) is the only place band
  membership and order live. The Pins editor is a view and
  editor OF that model: pinGroups() passes the bands through
  (editorBands in render.js is a direct alias of chartBands,
  no repartitioning), groups are re-derived from the internal
  state on every buildPins, and drag commits write through
  the same state fields the solver reads (sideOrder /
  sideOrder4 / state.pins / gap fields). A reorder in the
  editor re-renders the chart from the same model; a chart-
  side change (rotation, package switch, JSON/share load) is
  what the editor lists on its next build. The editor keeps
  NO band state of its own; its only extra listings are
  projections of the same model — the deselected-side "off"
  groups (membership from physicalBands for a side the chart
  empties) and empty-side drop zones (no pins).
- Fixed directions: the per-side reorder is CANCELLED.
  state.sideDir is no longer read by the editor (it survives
  as legacy data in the format/codec only); there is no
  display flip anywhere — Left/Right groups always read
  top -> bottom, Top/Bottom left -> right, the header shows
  a static direction arrow and the listed range, and groups
  are ordered LEFT, BOTTOM, RIGHT, TOP. Drag commits read
  the DOM in chart order directly (no un-flip translation).
- Listing mode by the part: a part with no gaps anywhere
  (no built-in package gaps, no pin gap totals, no trailing
  gaps) opens the Pins section as ONE by-number list
  automatically; a part with gaps lists by sides. The header
  toggle remains a viewer preference for gapped parts.
- Gap cards come from the solved band attachment (item 7),
  with the frame slack decomposed out: a turned band's first
  entry folds the source side's trailing term and the frame
  slack (pair-field / image-area alignment) into one total;
  only the trailing term is sequence data and becomes a
  card. A one-pin band's turned trail is that pin's own
  leading gap come full circle and lists in front of its
  pin (SOT-23's [Gap, 3]); multi-pin bands carry the trail
  at the tail (Micro-B's end space after pin 5).
- Definitive case #2 verified in the real page at all four
  steps: SOT-23 NPN BEC — step 0 Bottom [1, Gap, 2] / Top
  [Gap, 3]; step 2 Top [2, Gap, 1] / Bottom [Gap, 3]; the
  gap never leaves the space between pins 1 and 2, and the
  chart keeps pin 3 centred opposite it. Micro-B keeps its
  end-space readings at all four steps from the same
  mechanism. NO special USB-only code exists: the listing is
  the solver's bands verbatim for every part.
- PACKAGE silkRot FIELD (2026-12-26, Mingjie amendment to the
  Function 7 run): marking direction is package DATA, not a
  code rule. Package files gain optional top-level `silkRot`
  ∈ {0, 90, 180, 270} (schema enum added); the same key exists
  in `pkgCustom`. Resolution: part `style.silkRot` (editor ⟳
  override) > package `silkRot` > 0. The catalogue generator
  wrote the effective direction explicitly — every non-DIP
  package file declares `"silkRot": 90`, DIP files OMIT the
  field (omission = 0, the documented choice) — and the
  per-family fallback in canonicalize (DIP → 0, others → 90)
  is REMOVED. Marking stays centred on the body centre; no
  position fields. Rendering for existing parts is unchanged
  (the 3 parts storing `style.silkRot: 0` — CY8C29466,
  STM8S103F3, W25Q32 — keep overriding via their part value).

## Package + offset standardisation: packages are files, offsets are centre-semantics sequence elements, all formats reset to V1 (2026-12-26)

Mingjie's rulings of 2026-12-26 (00:22–01:58, ABCD / D1 / D2 / Q1–Q11 /
Pin 0 amendment), executed by the Function desk end to end (Q6) under a
code freeze and shipped as ONE push (phases P0–P8 internal, not separate
ships). This entry supersedes, where they conflict: the 2026-12-25
22:16 EP ruling ("EP is a special pin listed on top, part of no side"),
the unified-gap bundle's pin-attached gap model, and every earlier
statement that package geometry lives in code. The full revised plan is
`~/workspace/pa-function7/PLAN-REVISED.md` (Function 7 desk record).

- Packages are data, not code: one JSON file per package under
  `packages/<id>.json` (107 packages) plus a generated
  `packages/index.json` (index order = the old `PACKAGES` array order,
  append-only thereafter). The `PACKAGES` table in js/data.js is
  deleted. Runtime loading is index-at-startup + lazy per-package fetch
  on first use, cached for the session; no preload-all, no generated
  bundle (Q11). Tests and check.sh read the files from disk.
- ABCD sides, fixed to the part: at 0°, A = Bottom, B = Right,
  C = Top, D = Left. Rotation never renames A/B/C/D; Left/Right/Top/
  Bottom are screen sides and exist only after the orientation
  transform. Pose table: 0° A=Bottom B=Right C=Top D=Left · 90° A=Left
  B=Bottom C=Right D=Top · 180° A=Top B=Left C=Bottom D=Right ·
  270° A=Right B=Top C=Left D=Bottom. Sequences never change under
  rotation; the renderer maps A/B/C/D onto screen sides via the pose
  table and reads screen Top/Bottom left→right, Left/Right top→bottom.
- The sequence grammar: each side of a package (and of a Custom part's
  `pkgCustom.sides`) is a filled sequence, `"sides": {"A": […], "B":
  […], "C": […], "D": […]}`, mixing exactly three element forms: a
  bare number = a pin; `{"offset": mm}` = a standalone offset element;
  `{"pin": n, "rows": r}` = a multi-row pin (live in the grammar from
  day one, Q8 — it advances the pins after it by its extra travel and
  feeds the Keep Ratio OFF delta, D2). A pin's label rows in a part
  file (`pin.rows`) are a different mechanism and are untouched.
- OFFSETS, CENTRE SEMANTICS (Q1): an offset is a standalone sequence
  element, never a pin attribute. It is the distance from the previous
  reference point (the body edge, or the previous pin's centre) to the
  next pin's centre; the final offset runs from the last centre to the
  far edge; Σ offsets = the side's length, exactly. Lead width is a
  drawing property only and never enters positioning math. OMISSION
  RULE: an interior offset at exactly the pitch is omitted (two
  consecutive pins with no offset element between them are one pitch
  apart, NOT zero apart); end offsets are always written explicitly.
  Offsets are stored as mm only (Q2); the editor's rows+mm presentation
  is a calculated view at the part's pitch, never stored, with negative
  remainders shown signed and an omitted interior offset shown as no
  card. A negative offset is a data error everywhere except a Custom
  part's editor-appended end offset, which is the signed fill remainder
  when a side is over-full.
- ALL FORMATS RESET TO V1 (Q3): part files, the package format, and the
  share-link format (new links are the v1 `#p3.` format). The site was
  never published, so there is no compatibility burden: NO
  translation-on-read, NO legacy decode-only carriers, no `#p4.`. The
  old carriers are deleted, not retained: `pkgGap`, `pin.gap`,
  `pin.gapSet`, `pin.gapList`, `state.gapEnd`, `sideOrder`,
  `sideOrder4`, `pkgCustom.sidePins4` / `sidePins`, `leadPos`, `lr`,
  `sidePins`, and codec slots 14/16/17/18/19/20/23 including the
  `{rows, pt}` conversion.
- Pin 0 is an ordinary pin (amendment 2026-12-26 01:31 + Q5): written
  `0` in a side's sequence like any pin number; for every EP
  package/part (all 32) it sits CENTRED in abstract side A's sequence —
  one rule, no per-part placement decisions. The package `ep` field
  keeps only its size semantics. The editor show/hide toggle for pin 0
  stays (a display switch; hiding never moves another pin). In Custom /
  image packages the user can drag pin 0 like any pin. ALL special EP
  render logic is removed: solveEPElement, the EP anchor sites and
  unification pass, solveEPSqueeze, the EP overlay, EP-specific
  orientation rules, epSlotB. Pin 0 lists in its side-A editor group,
  no longer on top.
- Predefined packages are READONLY definition (Q9): the Pins editor
  shows catalogue parts by pin number by default; the by-sides view is
  readonly in full — offsets cannot be edited, dragged, duplicated or
  deleted, pins adjacent to a package offset cannot be dragged, and pin
  order cannot be changed at all. The catalogue `sideOrder`
  drag-reorder override is retired. Users can only add offsets on
  Custom / image parts. Custom library parts edit freely, with ONE
  discipline: new offsets are always appended at the END of the side's
  list (the appended end offset is the signed fill remainder). Custom
  packages: sequences are pre-calculated from the parameters by the
  same formulas as the catalogue generator, and the user CAN change
  them; the first offset edit materialises `pkgCustom.sides`.
- D1 (sequence vs measures): user edits are left as-is — the sequence
  governs, no re-anchoring to measures. Image parts: the offset is
  calculated from the edge, not carried twice; the trailing space is
  the subtraction remainder (in the filled format both end offsets
  appear in the stored sequence as one completed fill fact, generated
  by subtraction and recomputed as the signed remainder in the editor —
  never two independent stored values, never recovered at runtime).
  D1's third case (authored pitch × count ≠ body) is closed by Q10.
- D2 (Keep Ratio): the mode is kept. ON: body = package measures,
  fixed; a multi-row pin pushes the following pins down or right inside
  the fixed body. OFF: body = measures + the multi-row delta ONLY
  ((rows − 1) × pitch on the affected axis); no offset total, opposite
  side, or pair field may change the body. The stack-built body
  (`pkgW = flatLen − 16` and its siblings) is deleted.
- Solver (one path, completing decision 58c0edd): the definition is
  the only statement of where a pin is; each abstract side is solved
  independently against the body centre as a running sum of its
  offsets; body from measures alone; orientation is a transform of the
  solved result, never a rebuild. Deleted with it: the shared pair
  FIELD, reverseGapSeq and the gap-clone mechanism, trailInOf,
  flatTrailOf, solveRatioCentreDy, the solvedScope quad carve-out,
  solvePadMap's zeroTrail mode and dual t rule. Every consumer — chart
  bands, Pins editor, footprint, pad map, previews — reads the one
  solved output.
- Footprint (Q4, also closing D4): the footprint derives from the SAME
  solved sequences as the chart; `leadPos` is retired as stored data;
  the TO tab stub's slot is a derived value of the tab fields plus the
  solved sequences. A Custom part's footprint therefore follows its
  authored offsets.
- Validation gates check.sh (Q7 + Q10): `docs/package-v1.schema.json`
  is new (the package format's first schema) and
  `docs/pinout-atlas-v1.schema.json` gains `pkgCustom.sides`; the gap
  definitions are deleted with the carriers. A suite test loads every
  package file and every library Custom part's `pkgCustom.sides`,
  checks schema conformance, verifies Σ offsets = side length at
  stored precision (omitted interiors read as pitch), verifies every
  pin centre falls INSIDE its side's length (Q10 — all pins inside the
  body; a violation is a data error), pin uniqueness / exactly-once,
  and the negative-offset rule. check.sh fails on any violation.
- Generation and verification (P1 gate): package offsets were
  calculated from the old data (leadPos slots win for positions;
  pkgGap is corroboration; rounding 2 dp half-up with the trailing end
  offset absorbing the residual, flagged beyond 0.05 mm) and the
  generated sequences were proven BEFORE the code switch to reproduce
  the previous solved pin centres for all 200 library parts within
  0.01 mm at every orientation step, with the computed offsets for all
  107 packages listed in the generation report. Catalogue part files
  (179) are unchanged; the 21 Custom/image part files were migrated
  (`pkgCustom.sides` in, per-pin gap trailers out, both end offsets
  stored — e.g. the Pico debug side's trailing 7.96 mm, previously
  stored nowhere, is now a stored element).
- Definitive cases, re-verified at the solver switch and the editor
  switch, all four steps, chart + editor: USB Micro-B — [Offset, 5, 4,
  3, 2, 1] at 0°/90°, [1, 2, 3, 4, 5, Offset] at 180°/270°, pins 4/5
  adjacent everywhere; SOT-23 — the offset stays between pins 1 and 2
  at every pose with pin 3 centred opposite it, and the offset is
  package definition: present, readonly, not deletable (the old
  edit-based repro is superseded — predefined offsets cannot be
  edited); ESP32-WROOM-32 — pin 0 in side A's sequence, centred, every
  pose, one glyph, listed in its group, toggleable; Raspberry Pi Pico
  — the debug side's both end offsets stored and listed at all poses;
  cross-side independence — editing one side's offset on a Custom part
  leaves the opposite side's pin coordinates bit-identical relative to
  the body centre at all four steps.
- Audit closure: this push lands the one-path audit's A1–A30 mapping
  (solver A+B at the solver switch, ABCD/format C at the rename,
  editor D at the editor switch, painter E last, byte-identical bar).
  Named exceptions C1 (solveSilkPlacement's two branches) and C2
  (imagePlacement/imageDims in render.js) stand as documented; C5
  (solveEPSqueeze) is closed by removal with the EP apparatus; the
  Feather −4.0 ink-estimate class (C4) stays pinned as a bounded class.
- New-package rule (from 58c0edd, restated for the new format): a new
  package is a new file under `packages/` plus a regenerated index
  entry, with filled ABCD sequences that pass the validation gate; if
  a package cannot be expressed by the general algorithm and format,
  generalise the algorithm/format first — never add a per-package code
  path.

- PACKAGE orient FIELD (2026-12-26, Mingjie amendment to the
  Function 7 run): the default orientation step is package
  DATA, not a code rule. Same key name as the part-side field
  (`orient` in part files); the value is a STEP INDEX with the
  part-orient meaning (0–3 two-sided, 0–7 four-sided), NOT
  degrees — `silkRot` is the degrees field. A package file may
  declare a top-level `orient`; a Custom part declares
  `pkgCustom.orient`. Resolution: part `orient` > package
  `orient` > class default (`orientDefault` survives only as
  the final fallback). NO catalogue package file declares
  `orient` (every catalogue package's natural pose is its class
  default); nine Custom library packages declare
  `pkgCustom.orient: 0` (BBC micro:bit, Micro-B USB2/USB3,
  Mini-B, USB-A USB2/USB3, USB-B USB2/USB3, USB-C), and their
  parts' redundant part-level `"orient": 0` was dropped — the
  renders are unchanged (sweep-proven). Share links: the
  pkgCustom tuple does NOT carry `pkgCustom.orient`; a link
  preserves the pose by materialising the resolved step as the
  part's own slot-25 `orient` on decode, and slot-25 padding
  uses the package-aware resolved step. Package COLOURS were
  considered in the same amendment and are explicitly OUT:
  only 4 of 200 parts override any colour, all part-specific.
- EP / PIN 0 REDESIGN — the corner callout (2026-12-26, Mingjie
  15:29–18:21, prototype iterations 1–6 + REVISION 7; SUPERSEDES
  the "Pin 0 is an ordinary pin" amendment above for UNPLACED
  pin 0, and the bottom-band/centred-fallback EP rules of
  2026-12-22/24): pin 0's rendering follows its DATA. PLACED (a
  sequence carries it) it is a normal pin in every respect —
  the ordinary-pin amendment stands. UNPLACED but DEFINED it is
  a corner callout, belonging to no side. DEFINED is one rule
  (data.js pin0DefinedFor, used by the format gate, the toggle
  sync and the renderer alike): the package carries an `ep`
  OBJECT, or a sequence places pin 0; a Custom part also
  defines it via `pkgCustom.ep` or its own pin-0 row with
  content. A bare package TYPE never synthesises a pin 0 (the
  QFN/SOIC type synthesis is deleted; the four parts that
  relied on the synthesised GND — CH32V208GBU6, CH573F,
  CH582F, CH641D — draw an EMPTY pin 0, line + circle only,
  until the part defines its row). The package `ep` field is
  an object: `{"w","l"}` mm, or bare `{}` = exists, size
  unspecified (absorbs "inherent"/"varies"); absence = no EP.
  DATA: pin 0 is stripped from the sequences of all 39
  four-side EP packages and from ESP32-WROOM-32's pkgCustom
  (40 files; neighbouring offsets merge, numbered centres
  bit-identical — the build's centre-identity proof); two-side
  packages keep Q5 (pin 0 placed, centred in side A). FLAT
  poses: ONE 45° line from the body's bottom-left corner to
  the centre of the circled 0 at the alignment point (one
  number slot in from the left edge, one below the bottom
  edge; measured a = b = 38.000, length 38·√2, derived from
  solveNumberSlot, not a constant), plus a short band of the
  pin's own content PACKED (badge spacers removed — no empty
  badge slot; no badge, no slot; no content, no band). DIAMOND
  poses: pin 0 is a full normal row of the left band centred
  on the vertex height (badge space kept), and with EP on BOTH
  fan stacks share ONE grid centred on the vertex — segments
  shift rigidly, nearest rows exactly one pitch from the
  vertex, the right vertex slot empty; EP off keeps the
  natural fan (the sanctioned toggle-dependence); pads never
  move. Numbers hidden hides the callout's line + circle only.
  The chart frame and the R2 ink estimate carry the callout's
  left reach (epCalloutRelL): when the callout-inclusive ink
  is wider than a fixed image canvas while the pre-callout ink
  fits, the centring shift falls back to the pre-callout ink
  (the callout never pushes band ink out of the crop; ESP32
  k0/k4 read at the pinned −159.2 residual). EDITOR: an
  "EP / Pin 0" section is pinned permanently on top of the
  Pins editor, belonging to no side; Custom pin 0 drags
  between it and any side (into a side = placed; back =
  unplaced); catalogue parts show it when pin 0 is defined
  and unplaced (rows editable, placement is package data).
  The EP toggle shows iff pin 0 is defined; for placed pins
  it stays paint-only (USB Type-B SHELL on its own side is
  hidden only by the toggle, never by side deselection —
  verified unchanged; Type-B 2.0/3.0 renders byte-identical).

## Image Overlay: the chart never zooms the image (B21, 2026-12-26)

- Mingjie (Function 7 chat, 2026-12-26 19:47): REMOVE mouse zoom on the image in the pinout chart. The wheel-over-image handler in the Image Overlay editor (wheel = uniform scale, switching Fit to Custom) is deleted. The image is scaled and positioned ONLY through the Image Overlay section's controls (Scale / Stretch Y / Move sliders, fields and steppers) — completing the principle that removed chart drag on 2026-12-24. The section's help text no longer mentions drag/wheel on the chart. A source guard in tests/render.mjs pins the absence of a chart wheel listener beside the existing pointerdown guard.

## Image Overlay: Scale is uniform, Stretch Y owns the ratio (B22, 2026-12-26)

- Mingjie's ruling (Function 6 chat, 2026-12-26 01:28, recovered and recorded 19:48): "The behavior of Image Overlay -> Scale is working like a Stretch X, it should scale image while keeping the ratio, the ratio could be the image's original ratio, or stretched." Diagnosis re-verified on the current tree: the Custom render box is width x scale by height x scaleY (independent axis factors), and the Scale slider / % field / steppers wrote `scale` only, against a scaleY that nearly every Custom state carries — so Scale distorted the ratio. Fix: all three Scale controls write through one `scaleUniformPatch` (js/editor/image.js): scaleY follows scale by the same ratio (clamped to the canonical 10..400% each), preserving the image's current ratio — natural from a Fit entry, or the deliberate stretch set through Stretch Y. Ratio changes happen ONLY through the Stretch Y control. The section help text says so.

## EP consistency: the unified EP model — `ep` is a boolean, catalogue pin 0 is always the callout (2026-12-26)

- Mingjie's unified EP model (Function 7 chat, 2026-12-26 19:25), approved for build 19:57. This entry SUPERSEDES two points of the "EP / PIN 0 REDESIGN" entry above: (a) the package `ep` field as an object `{"w","l"}` / bare `{}` — the {w, l} form was Muse's own suggestion (15:30), never checked against this file's recorded position since 2026-12-22 that EP sizes are nominal and vary by device; Mingjie flagged it as a data risk ("That's something we decided not to do many iterations ago"). (b) "two-side packages keep Q5 (pin 0 placed, centred in side A)" — that ruling assumed placement worked; B20 (19:19) proved it did not (74HC02 on SOP-14 drew the bottom-centre fallback, not its band).
- THE MODEL: (1) In a PACKAGE, EP is a BOOLEAN — `"ep": true` = the package could have an EP; absence = no EP. EP size is not stored anywhere (packages, pkgCustom, the codec). (2) For EXISTING (catalogue) packages, EP is ALWAYS the corner callout (bottom-left at non-diamond poses, vertically centred on the left at diamond poses): pin 0 comes out of ALL catalogue sequences, including the 23 two-side packages that carried it in side A. (3) CUSTOM parts keep the flexibility: EP definable in any position, in the editor too (placed in a side = normal pin; unplaced = callout). (4) EP residuals in packages and parts are audited and cleaned.
- DATA (this build): `ep` object → `true` in all 62 EP packages (9 sized + 53 bare); pin 0 stripped from the 23 two-side side-A sequences (DFN-6/8/10, MSOP-8/10, SOP-8/14/16/16W/20W/24W/28W, SSOP-36, TSSOP-8/14/16/20/24/28/38, VSSOP-8/10, WSON-8), flanking offsets merged so the solver's travel is preserved exactly (offset-follows-pin-0: prev + next; pin-follows-pin-0: the implicit one-pitch advance becomes the merged offset); the 7 `{"offset": 0}` no-ops (DFN-6/10, MSOP-10, SOP-14, TSSOP-14/38, VSSOP-10) are consumed by those merges — zero `{"offset": 0}` elements remain in packages/. The in-code PLACEHOLDER_PACKAGE (SOP-16) migrated identically. Centre proof: all 4,563 numbered centres compared before/after — 4,553 bit-identical; 10 centres on 4 SOP-16-family parts differ by at most 1.14e-13 chart units (floating-point accumulation order: two offset additions collapsed into one), and every rendered SVG for those parts is byte-identical, so no printed digit moves.
- PAINTER: the centred fallback (gndBottom) can never fire for a catalogue part again — defined pin 0 is the callout, and a part's own pin-0 row with content on a no-EP package (imported data, the merged option's remit since 2026-12-22) now takes the callout too instead of the fallback. The fallback is NOT deleted outright: it survives narrowed to `state.pkg === "Custom"` with a placed pin 0, because it is the only drawing a placed Custom pin 0 has at poses where its side does not land on the chart bottom — deleting it would make a Custom placed pin 0 vanish at 3 of 4 orientations, against clause (3). Its full retirement waits on seating the solver's epEntry into the L/R/T bands (the F5 painter clause), a separate prototyped change. All 24 Custom library parts (incl. ESP32-WROOM-32 and both USB Type-B SHELL parts) render byte-identically before/after in every EP-on variant; USB Type-B's SHELL keeps its in-band and fallback poses exactly.
- FRAME: two-side EP-package parts now frame the callout like four-side parts always did — the chart reserves the callout's ink in every state (the toggle stays paint-only), so 64 saved-state renders on 16 parts (TSSOP-20, SOP-16, MSOP-10, SOP-8, SOP-16W families) change frame only: content-verified identical (every element size, radius and text unchanged; only root size and positions move).
- PARTS AUDIT: CH32V208GBU6, CH573F, CH582F, CH641D carry `"ep": true` and NO pin-0 row — they draw the EMPTY callout (line + circled 0, no GND chip), unchanged by this build. Their sibling parts on the same packages define the full GND row; the gap is per-part data, listed in the build record, not invented here. No other part/package EP mismatch exists in the library.
- FORMAT: codec slot 14 now writes 1 for a Custom EP (the EP build's [w, l] pair still decodes, as present); pkgCustom.ep validation takes `true`, migrates a legacy object to `true` on read, drops `false`; both schemas state `ep` as boolean; the Package section's EP spec line reads "available" for every EP package (the 9 formerly sized packages no longer show a pad size). The editor's EP / Pin 0 section follows from the data (catalogue pin 0 unplaced shows there); the B16 Custom-switch seed copies the flag (`structuredClone(true)`).
## Band end padding: 14 on both sides of the fullest row (B23, 2026-12-26)

- Mingjie (Function 7 chat, 2026-12-26 19:49): normal bands get a 14-unit margin on BOTH sides, like the EP callout band (14/14). Measured on the shipped tree (QFN-32, CH32V006K8U6, step 0): the body-side margin was 14 on every row, but the far side was whatever the shared band width left — 7 on the fullest row (band 1119 = fullest content 1098 + 14 + 7). The end padding constant was 7 in three places that express the same term: natStrip (render.js, L/R strips), the band layout ext (model.js, T/B bands), and the frame's pinoutHalf estimate (model.js). All three are now 14: band width = fullest content + 14 + 14 (QFN-32: 1119 -> 1126), content keeps packing from the body side at 14, shorter rows keep their natural larger far remainder (the width stays shared — no per-row strips), and the callout band is unchanged (242, already 14/14). Library sweep: pin centres move only as uniform whole-pinout translations where the grown canvas recentres — relative geometry bit-exact; the chart grows by the delta only.

## Rename: the old pin-gap concept is "offset" everywhere (B6, 2026-12-26)

- Mingjie's directive (2026-12-26 14:36): "gap should be offset now on screen and code, as we standardized it." Every place the OLD PIN-GAP concept appeared is now Offset: the by-sides cards (label "Offset"), the add-block popup's Offset type (type key "gap" -> "offset", class tGap -> tOffset), the "Offset rows" / "Offset mm" field labels, the Pins and Image Overlay help texts, and the code identifiers — buildOffsetFields, clampOffsetMM/Rows, fmtOffsetMM, popOffsetRow, offsetInit/offsetF, the offset* popup/list classes, reverseOffsetSeq, derivePkgOffsets/pkgOffsets (the internal shim property), leadOffset. The mm-to-chart-units factor gapK/gapKFor/gapKOf is unitK/unitKFor/unitKOf (it converts every mm quantity, not just offsets). Boundary kept, per the directive: genuine SPACING gaps keep their name — footerGap, titleGap, subtitleGap, legendSpecGap, the CSS gap property and --rowGap. Historical names also stay where they ARE the record: the retired link slots and legacy JSON field names ("gap"/"gapSet"/"gapList" in the format validators and codec comments — old files and links literally carried those names), the legacy `pkgGap` field name in the format-history docs, and dated design notes (decisions.md history is not rewritten).

## Offsets are edited as one signed mm field (B8, 2026-12-26)

- The rows+mm decomposition (Q2's calculated view) is REMOVED from the editor, per the grouped offset run's Phase 3: storage was always mm-only and the solver is untouched — only the editor's view lied (B17: 51.8% of stored offsets displayed with a negative remainder; the Pico's exact half-pitch showed "1 row + -1.27"). buildOffsetField (js/editor/pins.js) replaces buildOffsetFields at both sites (block popup Offset row, by-sides offset cards): ONE signed mm field (standard unit-wrapped numCtl, step 0.01), displaying the stored value at its stored precision (fmtOffsetVal trims only past-3dp float noise — no 2dp re-rounding) and committing exactly the typed value through clampOffsetMM (writeSeqOffset no longer round2-recomposes; writeSeqSpace takes the single space value, target = pitch + space). Deleted with the decomposition: decomposeOffset, clampOffsetRows, the "+" divider cluster, the widened 34px "rows" unit cell, and the "mm beyond ±½ pitch — convert to rows" warning (there are no rows to convert to). The single field's clamp is re-based too: clampOffsetMM's ±400 pt bound was sized for a ±½-pitch remainder (at 1.27 pitch it capped a full value at ±6.05 mm — a legitimate -20.08 trailing offset could not be typed); it is now ±99.5 pitches in mm, the bound the rows+mm pair implicitly had, and the editor's unitKOf delegate is deleted with it (the format accepts any finite value; the clamp is a typing guard). This supersedes the editor half of Q2 and moots B7's Pico display complaint. B17's two commit-path fixes survive in the new shape: the popup prefill is still the pin's actual space (zero = the omission rule, a no-edit commit is a no-op) and negative values are first-class (a trailing offset of -20.08 displays and commits as -20.08).

## By-sides redesign: header buttons + the last offset is the compensator (B9/B10, 2026-12-26)

- Mingjie's grouped-run Phase 3 (2026-12-26 18:55): adding elements is the SIDE HEADER's job, with TWO explicit buttons (one pin, one offset; no menu), and AUTO-CALCULATION — inserting a pin or offset at the top/middle of a side reduces the side's LAST offset by the inserted amount so the side always fills exactly; removing an element gives the amount back; the last offset may go negative; exactly one last offset, always the compensator; the dashed end-of-side append rows GO AWAY. As built (js/editor/pins.js): the header's Offset button (↕, class pinSideAddOff) sits beside the pin button under the EDITABLE-OFFSET domain (a governed Custom sequence, or an own part whose sequences can materialise) — wider than the pin button's assignmentEditable domain, since a catalogue part in a Custom package edits its offsets but does not own its pin list; the EP section is not a side and gets no button. `compensateSide` enforces exact fill after every insert / remove / value edit: it re-derives the compensator from the SOLVER's fill accounting (solveSideSequences — per the B17 lesson, never a second computation; the retired editor-side seqRemainder walk and appendSeqOffset are deleted with the append rows) as axis − the last pin's solved centre − any other trailing offsets (an offset inserted after the last pin moves no centre, so those are summed from the data). The compensator is an identity, not just a position: removing it re-creates it after the remaining trailing offsets (it cannot be deleted); editing it sets it directly; editing any other offset is absorbed by it. A new pin lands at the end of the pin run, BEFORE the compensator, and the derived assignment (syncSidePins4) is refreshed before compensating so the solver prices the new pin's centre from the sequence solve, not the historic band fallback. Shift+Enter inserts an offset directly after its pin through the same insertion path. Cross-side / pin drags are out of scope: reorders conserve fill and the B18 drag path is untouched.

## Pins editor: the EP / Pin 0 section header is removed (B26, 2026-12-26)

- Mingjie (Function 7 chat, 2026-12-26 22:43): REMOVE the "EP / PIN 0" section title/header in the Pins editor — the collapsible sub-header above the pin-0 row. As built (js/editor/pins.js buildPins): no header item is created for EP in either listing branch; the unplaced pin-0 row simply shows on top of the side sections, pinned first exactly as before, with NO title bar and no collapse toggle of its own (the EP fold state is gone with the header). The row area remains the Custom drag in/out drop zone (dragging pin 0 out of a side lands it there; dragging it into a side still works), the row still belongs to no side and takes no part in B9/B10 compensation, and when no pin 0 is defined for the part, nothing renders in the header's place — no empty placeholder (a Custom part's empty drop zone still renders, as before: it is the drag target, not a placeholder). The Pins section's own "Show Exposed Pad (EP / Pin 0)" header toggle is a different control and is untouched.

## Pins editor: the offset label spans the number + badge cells (B25, 2026-12-26)

- Mingjie (Function 7 chat, 2026-12-26 22:44, from his screenshot): an offset row's "Offset" label sat in the pin-number column, and because that column is shared with the pin rows it stretched to word width — far wider than the digits need. His approved fix: the offset row's label SPANS TWO CELLS — the number cell and the badge-circle cell beside it (both empty on offset rows) — and shows BOTH the glyph and the word: "↕ Offset", the same ↕ glyph as the B9/B10 side-header offset button. As built: the card's label text is set to "↕ Offset" at the card site only (the block popup keeps "Offset"); .offsetNumCol widens 43px → 113px (43px number cell + 70px badge cell) and the mm cluster's margin-left goes 70px → 0, so the field keeps starting at the chip column exactly as before. The pin rows' number column stays digit-width (43px), set by the pin rows; offset-row drag behaviour is unchanged.

## Dummy offsets: an inter-pin offset of exactly one pitch is not stored (2026-12-26)

- Mingjie (Function 7 chat, 2026-12-26 22:34): many packages still carry dummy offsets — his example DFN-10 side A, where the {"offset": 0.5} between pins 3 and 4 at pitch 0.5 does nothing. The solver (solveSequenceSide) reads an omitted interior offset as exactly one pitch, so a stored inter-pin offset equal to one pitch is dead data: it changes no centre, no entry datum, no filled length. RULE: an inter-pin offset of exactly one pitch is not stored — consecutive pins already step one pitch.
- SCOPE: only an offset whose immediate neighbours are both pin elements qualifies. Leading and trailing offsets are anchors (the first pin's centre distance; the side's trailing term feeding filledLen and the pair body axis) and are never dummies at any value — the Pico pin-41 lesson. Negative offsets and {"offset": 0} are not dummies either (both change the walk: an offset clears the pending one-pitch step). Runs of consecutive offsets are data, judged whole, not by this rule. A pitch-valued offset beside a multi-row {"pin","rows"} element or beside pin 0 is a dummy by the same walk (no live cases at cleanup).
- DATA (this build): 54 dummy offsets removed — 53 package files (side A of every EP package whose pin-0 merge at the EP consistency build summed to exactly one pitch: DFN-6/10, MSOP-10, SOP-8/14/20W/24W, SSOP-36, TSSOP-14/20/24/28/38, VSSOP-10, WSON-8, QFN-12…88, LQFP-32…176, TQFP-32-5x5…176) and the ESP32-WROOM-32 part's pkgCustom (the EP redesign's 0.44 + 0.83 = 1.27 merge). Census re-run on this build's base (f097a26) found the identical 54 in 54 files. The 9 EP merges at one pitch ± 0.01 (SOP-16/16W/28W 1.26; TSSOP-16 0.66; MSOP-8/DFN-8/VSSOP-8/TSSOP-8 0.64; QFN-128 0.34) are NOT dummies — the old pin-0 slot was not exactly one pitch wide there — and stay.
- PROOF: centres compared across all 199 library parts before/after on this build's base: 4,565 centres bit-exact, max deviation 0; 1,012 renders (orientation steps 0–3, stored state + EP-forced) byte-identical.
- GUARD: tests/packages.mjs gains "B24: no dummy offsets" — a pitch-valued inter-pin offset in any package file or pkgCustom sequence fails check.sh, so hand-written library additions cannot regrow the residue. The pre-rollout state-hash fixture re-hashes only the ESP32-WROOM-32 entry, deliberately, per its tradition (its canonical state bytes change; its meaning does not).

## Quad assignment reads the package sequences; the pin-1 dot follows pin 1 (PLCC-52 ship, 2026-12-27)

- Mingjie approved the prototype ("Ship it.", 2026-12-27 00:19) after reviewing its measurements. PLCC-52's sequences are rotated so pin 1 is the middle pin of side C, numbering counter-clockwise, offsets unchanged — PLCC numbering does not start at a corner, and only the sequences can express that.
- QUAD ASSIGNMENT: `physicalBands`/`quadSides` read the definition sequences — for a quad package carrying `sidesABCD`, the sequences ARE the assignment (A = left, B = bottom, C = right, D = top, the SEQ_OF_SIDE mapping); the number-perimeter derivation remains only as the fallback for a quad package carrying no sequences, and the `sidePins4` branch still runs first, so Custom governance is untouched. Package data is authoritative for quads. (Verified at the prototype: every other quad package's sequences exactly equal the perimeter derivation, so the change is a no-op for them; a guard test now pins bands == sequences for every quad package.)
- PIN-1 DOT: the dot follows pin 1's solved position (`pinDefOf`, from the package data — never the package id). An END pin of its side keeps the historic corner dot (chart corner cycle / diamond vertex / footprint bottom-left), byte-identical. An INTERIOR pin 1 gets the dot beside pin 1: centred on pin 1's solved centre, inset 2.4 radii perpendicularly from pin 1's own edge, with the same 2.4-radii perpendicular clearance guaranteed to the two neighbouring edges; at diamond steps the side is a slanted edge, pin 1's point is that edge's midpoint, and the inset is measured perpendicular to the slanted edge (Mingjie's correction), in the chart and in `footprintPin1Dot` alike. Acceptance reproduced on the shipped tree: perpendicular distance exactly 2.40 r at all 8 steps for both PLCC-52 parts; library sweep 200 parts × 8 steps — only PLCC-52's 16 renders differ from the pre-ship head.
- NOT decided here (prototype open note, shipped as-is): the footprint dot uses the unturned frame — `footprintPin1Dot` receives no `footTurns` count.

## Package data corrections: spurious near-pitch offsets removed, exact symmetric ends, DIP-24 body (B32, 2026-12-27)

- Mingjie's rulings of 2026-12-26 23:57 and 2026-12-27 00:03 (the final rulings relaying Claude's audit, `Pinout_Atlas_package_data_corrections.md`, audited at 0948cb2 and reviewed by Function 8), built on the post-completion-run head. PLCC-52 is NOT part of this entry — it shipped separately (entry above).
- §1 SPURIOUS INTERIOR OFFSETS REMOVED (8 packages): the EP-consistency merges left interior offsets within 0.01 mm of pitch on side A of SOP-16, SOP-16W, SOP-28W (1.26 at pitch 1.27), TSSOP-8, MSOP-8, VSSOP-8 (0.64 at pitch 0.65), TSSOP-16 (0.66) and QFN-128 (0.34 at pitch 0.35). Each is deleted; both end offsets on EVERY populated side take the exact value (the deletion side absorbs the ±0.01; the opposite side's ends take the mean of its uneven ends): SOP-16 0.505, SOP-16W 0.705, SOP-28W 0.695, TSSOP-8/MSOP-8/VSSOP-8 0.525, TSSOP-16 0.225, QFN-128 0.725. This SUPERSEDES the B24 entry's closing data note ("the 9 EP merges at one pitch ± 0.01 … are NOT dummies … and stay") for these 8 packages: they were not exact-pitch dummies, but they were residue of the pin-0 slot, and with the ends re-derived exactly the centres are the audit-verified ones. The in-code PLACEHOLDER_PACKAGE (SOP-16) is updated identically, as its pinning test requires.
- DFN-8 CORRECTED, NOT JUST CLEANED: the stored package was a hybrid no standard part matches (pitch 0.65 on a 2.0 × 3.0 body). Per onsemi 511BY (e = 0.50 BSC, b 0.20–0.30): pitch "0.5 mm", lead "0.25 mm", sides A and C = [{offset 0.75}, pins, {offset 0.75}]. Pin centres MOVE — a package correction, not a dummy cleanup.
- QSOP OVERSHOOT FIXED (the wrong-sum defect class): QSOP-24 ends 0.86/0.86 → 0.8575 and QSOP-28 ends 0.82/0.83 → 0.8225 (A and C both). Their stored totals overshot the body by 0.005 mm (8.705 vs 8.7; 9.905 vs 9.9) — they were the only sides in the catalogue whose total travel ≠ body side length, and QSOP-24's ends were EQUAL, so an uneven-ends census alone misses this class; the new total-travel test (below) is the guard.
- §4 EXACT SYMMETRIC ENDS (15 packages): sides whose ends differed only by 2dp rounding now carry the exact symmetric value on every populated side — TSSOP-20/TSSOP-24 0.325, SOT-23-8 0.475, SSOP-24 0.525, QFN-48-5x5 0.575 (all four sides), SOP-8 0.595, TSSOP-28 0.625, DIP-16 0.635, SSOP-20 0.675, SOP-20W 0.685, SOP-24W 0.715, SSOP-16 0.825, SSOP-28 0.875, DIP-14/DIP-24N 1.905.
- DIP-24 (WIDE) BODY: 13.8 × 30.5 → 13.8 × 31.75 mm, ends 1.28/1.28 → 1.905/1.905. Confirmed against manufacturer drawings (TI 4040053 / MPDI008, N (R-PDIP-T), JEDEC MS-011: 24-pin body length nominal 1.250 in = 31.75 mm, the same nominal as the narrow DIP-24; length is set by pin count alone). The 30.5 figure matched no drawing (KiCad's simplified outline). This corrects the F3-era pinned value in the test suite, updated with this reason.
- FORMAT RULE: docs/package-format.md §2.3 is REWRITTEN — compute exact, symmetric ends, up to 4 decimals, NO residual dumping (the old round-to-2dp-then-dump-the-residual-into-the-trailing-end rule manufactured both the uneven-ends and wrong-sum classes). The editor follows it: js/editor/pins.js rounds at 4dp on the offset paths (materialiseSides' pushOff and the B9/B10 compensator) and fmtOffsetVal displays at 4dp (0.8225 displays 0.8225, not 0.823).
- TESTS: the B24 dummy-offset guard is widened from exact-pitch to ±0.02 of pitch (renamed B24/B32 — a near-pitch interior offset is residue, not data; the intentional-offset packages TO-220-2, TO-220F-2, TO-252-3C, TO-263-3C, SOT-223, SOT-23-3, SOT-23-5, SC-70-5 and SOT-89 all clear the band, per the reviewed census), and a total-travel test now asserts every populated package side's travel == its body side length EXACTLY (integer arithmetic at 4dp), the guard for the QSOP class. Pinned expectations that legitimately change are updated in place with reasons (DIP-24 body, DIP silkRot resolution, the three override parts, the pre-rollout state-hash fixture for the parts whose canonical silkRot changes — re-hashed deliberately, per that fixture's tradition).

## Amendment — DIP silkRot reversed: DIP packages declare 90 (B32, 2026-12-27)

- This entry AMENDS the "PACKAGE silkRot FIELD" entry of 2026-12-26 above; that entry's history is NOT rewritten. The 2026-12-26 choice — every non-DIP package file declares `"silkRot": 90`, DIP files OMIT the field (omission = 0, "the documented choice") — is REVERSED by Mingjie (2026-12-26 23:57, on Claude's audit): real DIPs are marked along their length, like SOICs.
- All 13 DIP package files (DIP-4, DIP-6, DIP-8, DIP-14, DIP-16, DIP-18, DIP-20, DIP-24, DIP-24N, DIP-28, DIP-28N, DIP-40, DIP-64) now declare `"silkRot": 90`. The code default of 0 in js/format.js is unchanged; resolution is unchanged (part style > package > 0) — DIP parts now resolve 90 from their package unless a part overrides it.
- The three part-file overrides that pinned the old direction on 90-packages — `style.silkRot: 0` in W25Q32 (SOP-8), STM8S103F3 (TSSOP-20) and CY8C29466 (SSOP-28) — are REMOVED (each file's style object held only that field, so the object goes with it); those parts now take their package's 90, matching real chips. docs/data-format.md's silkRot statement is updated to match.

## Amendment (B34, 2026-12-27): the vendor condition is dropped — Custom is always assignment-editable

- Mingjie's ruling (2026-12-27 01:02, verbatim): "Drop the vendor condition — Custom is always assignment-editable".
- This SUPERSEDES the vendor clause of the editability rule recorded in the "Unified side model" entry (2026-12-24) and its 2026-12-24 kind-gate fix entry: previously `assignmentEditable()` (js/editor/pins.js) returned, for a non-image Custom part, `!(state.meta && state.meta.vendor)` — so a library Custom part carrying `meta.vendor` (e.g. a non-image HDR Custom) was assignment-locked. That history is kept above, not rewritten; it no longer describes the code.
- NEW RULE: `assignmentEditable()` is exactly — image package (`pkgOf(state)?.img`) → true; `state.pkg === "Custom"` → true; otherwise false. No vendor term anywhere in the gate. All consumers keep routing through the one gate (empty selected side groups in the Pins listing, cross-side card drag and folded-header drag, `addPinToSide`, `removePin`, the side-header add-pin button, and the pin-row remove tool), so they all inherit the widened Custom domain unchanged in shape.
- UNCHANGED: non-image, non-Custom catalogue packages (defined IC packages and connectors) remain fixed — no add/remove pins, no cross-side drag; reorder within a side, Orientation toggles and rotation are untouched. A test guard in tests/render.mjs is re-pinned to the new fallthrough (`return state.pkg === "Custom";`) with the reason recorded at the pin.

## Package tab fields grouped into one `tab` object (F1, 2026-12-27)

- Mingjie's four rulings (Function 8 chat, 2026-12-27 08:26–08:27): (1) the six flat package-file fields `tabW` / `tabL` / `tabHole` / `tabHoleQ` / `tabSide` / `tabPlastic` become one object — `"tab": {"w": …, "l": …, "hole": …, "holeQ": …, "side": "A".."D", "plastic": true}` — with LOWERCASE keys, in the order w, l, hole, holeQ, side, plastic, absent keys omitted; (2) `side` stays ABCD in package files (values unchanged, just nested); (3) SCOPE IS PACKAGES ONLY — `pkgCustom` keeps its flat tab fields and word side vocabulary until a later item adopts the object there (when it does, its side will be ABCD per ruling 2), and the codec's slot-11 tab tuple is UNTOUCHED, so every existing `#p3.` share link stays valid; (4) `plastic` stays sparse (present only when true), and all five pre-F1 field combinations stay legal, `{"w": 3}` alone (SOT-223) and w+side with no l (SMD plates) included — the schema's `tab` property requires only `w`.
- CONVERSION: `scripts/convert-tab-object.mjs` is the tool of record (mechanical, values copied verbatim, catalogue serializer — byte-identical round-trip for untouched files). 17 package files carried tab fields and were converted: TO-126, TO-218-3, TO-220-2, TO-220-3, TO-220-5, TO-220F-2, TO-220F-3, TO-247-3, TO-251-3, TO-252-3, TO-252-3C, TO-252-5, TO-262-3, TO-263-3, TO-263-3C, TO-263-5, SOT-223. `packages/index.json` carries no tab fields (id/type/pins/sides/body/url only) and is not regenerated.
- ONE TRANSLATION POINT: `js/data.js` `adaptPackage` is the only reader of the file shape — it expands `tab` back into the flat runtime fields (`tabW`, `tabL`, `tabHole`, `tabHoleQ`, translated `tabSide`, `tabPlastic`) the runtime has always carried, and `deriveFrame` reads `filePkg.tab?.side`. Everything downstream (model, renderer, editor — including seeding a Custom from a catalogue package, which reads the adapted package — format canonicalize, codec) is untouched and sees identical values, so renders are byte-identical and no displayed string changes.
- GUARD: the Q7 structural test in tests/packages.mjs gains the tab mirror of the schema — no flat tab* field at a package file's top level, `tab` keys closed to the F1 set, `w` a positive number, optional numbers positive, `side` in ABCD, `plastic` sparse-true. docs/package-format.md §1.2's tab rows are updated to the object form.

## Amendment (F1 scope addition, 2026-12-27): the tab object gains an optional `pin` key

- Mingjie's ruling (Function 8 chat, 2026-12-27 08:45): pin-tab packages declare which numbered pin the tab is, inside the object — SOT-223 converts to `"tab": {"w": 3, "pin": 4}`. Key order gains `pin` after `side`, before `plastic`: w, l, hole, holeQ, side, pin, plastic.
- CENSUS (run at the build, on the pre-F1 files): SOT-223 is the ONLY package carrying tabW with neither tabSide nor tabL — the only pin-tab candidate. Its pin is derived mechanically by the converter, not hardcoded: the pin that sits alone on its side while every other numbered pin shares one other side (pin 4, alone in side C; pins 1–3 share A). The converter stops rather than guess if a future package of this shape yields anything but exactly one candidate, and the Q7 test asserts the shape declares `pin`, that only SOT-223 carries it, and that its value is 4.
- DATA-ONLY UNTIL F6: no code reads `tab.pin` in F1 — `adaptPackage` does not expand it into the runtime object (the runtime keeps exactly the fields it had; SOT-223's wide footprint lead for pin 4 still comes from the runtime `tabW` path in the footprint solver). The solver unification that consumes `pin` is the separate later item F6.

## Package measures become numbers (F2, 2026-12-27)

- Mingjie's rulings (Function 8 chat, 2026-12-27 09:19–09:24): the four string measure fields in every package file become numbers — `"body": {"w": …, "l": …}` (w is the FIRST body number; LOWERCASE keys, w first), and `"span"` / `"pitch"` / `"lead"` plain JSON numbers. HARD CUT: the loader reads only the new shape. Display strings follow the DECIMAL RULE — minimum 1 decimal place, more when the number needs it ("1.27 mm", "7.62 mm rows", "10.2 mm").
- THE 1.70 RULING: a JSON number cannot hold the trailing zero in "1.70 mm", so TO-220-5's and TO-263-5's pitch composes to "1.7 mm". Mingjie accepted the loss explicitly (2026-12-27 09:24); the two pinned BSC expectations in tests/packages.mjs were updated with this reason recorded at the pins. Every other measure string reproduces exactly under the rule (426 of 428 composed fields identical; the two exceptions are these pitches).
- DIP "ROWS" IS DERIVED: the file no longer carries it; adaptPackage appends " rows" to the composed span iff the package's `type` is "DIP" (census at the build: exactly the 13 "mm rows" carriers are exactly the 13 type-DIP packages). Span is the pin-span (narrow DIP-24N's span 7.62, wide DIP-24's 15.24 — never the body width).
- CONVERSION: `scripts/convert-measures.mjs` is the tool of record — it parses each legacy string back to its numbers, writes the new shape with the catalogue serializer (key order: type, pins, body, span, pitch, lead, …), and proves every field composes back under the decimal rule before the tree is accepted. All 107 package files converted; `packages/index.json` is regenerated by the converter (its body strings are composed from the numeric source, never hand-edited) — regeneration also corrected one stale index entry: DIP-24's body read "13.8 × 30.5 mm" in the index while its file (corrected by B32) said 13.8 × 31.75; the index now follows the file.
- ONE TRANSLATION POINT: `js/data.js` `adaptPackage` composes the runtime's display strings from the numbers (body "W × L mm", span with the derived " rows", pitch/lead "X mm"); every adapted runtime package is deep-identical to its pre-F2 form except the two ruled pitch strings, and all 1600 sweep renders are byte-identical. `PLACEHOLDER_PACKAGE` in data.js is written in the numeric shape. The schema (docs/package-v1.schema.json) requires body {w, l} positive numbers and span/pitch/lead positive numbers; the Q7 test asserts the same shapes.

## pkgCustom body/tab objects (F3, 2026-12-27)

- Mingjie's F3 rulings (Function 8 chat, 2026-12-27 08:26–09:19, completing the F1/F2 alignment): the part-file `pkgCustom` adopts the same object forms as the package files — `"body": {"w", "l"}` (w = the first body number) replacing the flat `bodyW`/`bodyL`, and the F1 tab object `"tab": {"w", "l", "hole", "holeQ", "side", "pin", "plastic"}` with the ABCD side replacing the flat `tabW`/`tabL`/`tabHole`/`tabHoleQ`/`tabSide`/`tabPlastic`. The codec's positional tuples are BYTE-IDENTICAL — every existing `#p3.` share link decodes exactly as before.
- CONVERSION: `scripts/convert-pkgcustom-body.mjs` is the tool of record — 24 library part files carried `pkgCustom` (all with both flat body fields) and were converted, each file's byte diff proven to touch only the pkgCustom body lines. NO part file carries tab fields, so the tab half is code-only.
- ONE TRANSLATION POINT, BOTH DIRECTIONS: `js/format.js`. On read, `canonicalizeState` accepts the objects AND the legacy flat fields (user-saved files in the wild keep loading; the flat fields are in `LEGACY_PKG_CUSTOM_KEYS`, accepted by `fromJsonV1` but never written and not stated in the schema — the legacy-font-keys treatment) and normalises to the flat runtime shape the whole app already consumes; the object wins when both are present, and `tab.pin` is carried in the runtime as `pkgCustom.tabPin` (data-only, as in F1). On write, `sparsePkgCustom` emits the objects — body at bodyW's position, tab at tabW's position with the side translated to ABCD and the default side ("C", = runtime "right" with w and l present) dropped inside the object, exactly where the flat default was dropped before — and `toJsonV1` now routes its pkgCustom through that writer, so every key it can emit is in the published schema (audit #8's coverage walk holds by construction).
- GATES: all 200 library parts' canonical states are identical to the pre-F3 baseline, all 200 share links byte-identical, all 1600 sweep renders byte-identical, check.sh 220/0, and Playwright proves an old-format flat part JSON loads and renders identically to its converted library file.

## Math Precision Gate: every calculated value is strictly proved (2026-12-27)

- Mingjie's ruling (2026-12-27 13:26): "we are targeting precision, anything need calculation need strictly proved in math which you are good at. Including the layout work."
- THE GATE: No item ships unless every calculated value it introduces or touches (positions, margins, widths, geometry) is strictly proved mathematically — derived by exact arithmetic from the data, with the derivation/proof stated in the item's build record.
- FAILURES: Estimates presented as exact, fitted factors presented as exact, or measured results that land near-but-not-on the specified value (e.g. 50.4/50.5 for a 50 margin) FAIL the gate, however green check.sh is.
- FORCE: This gate is part of the ship gate, equal in force. A green check.sh does not override it — an item whose numbers rest on estimates, fitted factors presented as exact, or near-but-not-on measurements does not ship.

## F6: one pin shape, one tab path, one silk fit (migration build, 2026-12-27)

- Mingjie approved the F6 prototype as a whole (Function 9 chat, 2026-12-27 15:59); this is its migration build on main a8aa56e. The two surfaces (pinout chart, footprint preview) now consume ONE definition per pin: the centre from `pinDefOf` (the definition-placement walk every pin is read through), the shape from `solvePinShape` (a pin's own width in mm — `tabW` for the tab-pin, else lead width — projected by each surface's own mm scale), the plate geometry from `solveTabShape`. The tab-only solve/converter pair (`solveTabPin`, `footprintTabLead`) stays deleted: a pin-tab is a pin, seated by its side sequence like every other pin (centre = the accumulation of the offsets and pins prior to it; start = centre − width/2).
- CONDITION SETS (the only differences left between the surfaces): the pinout shows title/subtitle/spec/legend/brand, function blocks, badges, pin numbers, the part's marking lines + logo at the resolved silkRot (part override, else package attribute) fitted with cap = part `silkFs` (default 54), floor 16, and the pin-0/EP callout; the footprint shows the true-mm body, leads, tab and pin-1 marker with dimension labels, and the PACKAGE NAME ONLY as its marking, at the package attribute silkRot only (never the part override), fitted with cap 84 and no floor. The marking-content difference is a condition-set difference, not a second renderer.
- ONE SILK FIT: `solveSilkFit` with the unified margin SILK_MARGIN = 40 inside both extents (replacing the pinout's 24/40 insets and the footprint's 48 + 0.32 height fraction). The pinout caller passes its marking font's own class advance (the Layout R3 input); the footprint keeps its historic 0.58 advance. Extents swap when the text runs vertical; the fit is recalculated on rotation.
- PIN-TAB DATA PATH: `adaptPackage` expands the tab object's `pin` into the runtime `tabPin`; canonicalize accepts the pin-tab shape (`tabW` + `tabPin`, no plate geometry) on ANY custom type (plate geometry stays TO-only); the editor seed copies the pair and the editor tab cleanup preserves an intact pair on non-TO types; `pkgOf` passes the pair through and derives the footprint frame from the custom's own sequences; the share-link tab tuple gains an optional 7th element (the pin number) — 6-element legacy tuples encode byte-identically.
- VERIFICATION: check.sh 240/0 (9 new F6 pins in tests/f6.mjs). Sweep 200 parts × 8 steps, both renders, vs a8aa56e: 1,204 chart part-steps differ — ALL explained by the marking-text class ∪ the pin-stub shape class; 840 preview part-steps differ — ALL in the marking-text class alone; 0 unexplained; AMS1117's footprint is byte-identical at all 8 steps (its tab was already centred). Centres exact: pinDefOf gives 3.25 mm stock / 2.10 mm edited (integer-exact offset accumulation); start = centre − tabW/2 (1.75 / 0.60). Chart stub thickness = wMm × unitK exactly (tab 109.6, lead 25.6 on SOT-223); tab/lead ratio 4.29 on both surfaces.
- NOT IN THIS BUILD: migration step 6 (ordinary footprint leads projected from solved centres) stays a separate approval — ordinary leads still use the count grid, so an offset edit on ordinary pins still moves only the chart. Step 7 (collapsing the two entry points behind one parameterised renderer) is behaviour-neutral and separable; it is not folded into this step. The thin-lead trade-off stands as prototyped and approved: chart stub thickness is the true lead width (median 16.5 units vs the 30-unit number glyph), no floor.
- FOUND AND FIXED ALONG THE WAY (pre-existing, not an F6 regression): the sparse writer's `defaultJsonFor` cache was keyed `pkg|type` while the cached default is built with the first-seen state's `pkgCustom.silkRot` copied in — a silkRot-carrying Custom (the F6 pin-tab fixture is the first the suite ever wrote) primed the default for its type, and a later Custom of that type whose style silkRot merely restated it lost the value from its JSON file (stripped against the poisoned default, re-resolved to 0 on load). The cache key now carries the silkRot; a regression pin in tests/f6.mjs holds it.
