# Pinout Atlas — naming protocol & chart areas

One name per thing, used identically in the UI, the code, the share-link
format and these docs. If a term is not in this list, do not invent a
synonym for it.

![Annotated chart areas](terminology.svg)

## Chart areas (top to bottom)

| Term | What it is | Where it is edited |
|---|---|---|
| **Boundary** | Border rectangle around the whole chart; included in SVG/PNG export. Canvas crops symmetrically to content, centre stays exact. | — |
| **Title** | Part name, exactly centred. | Part → Part name |
| **No Remapping badge** | Dashed badge, top-right, shown in No Remapping view. | Display & Share → toggle |
| **Package name** | e.g. `SOP-8`, centred above the body. | Package → Package |
| **IC body** | The black package rectangle (diamond for QFN/DFN). Width from real package proportion. | Package → colour |
| **Silkscreen** | Centred multi-line marking text on the body, one line each, rotatable ⟳. | Part → Package marking |
| **Pin-1 marker** | Dot (notch on DIP) showing pin 1 corner. | — |
| **Pin band** | Grey horizontal band behind one row of blocks. Multi-row pins alternate shades. | — |
| **Row** | One line of blocks in a pin, like a line in a text editor. A pin has 1+ rows. | Pins → ↵ |
| **Badge** | Circular block at the start of a row (IO, A, 5V, P, G…). Colour from its function set. | Pins → block popup |
| **Function block** | Equal-size rectangle, one pin function. Colour from its function set. Dashed border = remap. | Pins → block popup |
| **Spacer** | Empty slot, exactly one block wide, for column alignment. | Pins → block popup |
| **Comment** | Outline label at the end of a row, any length (e.g. `2.7-5.5V`). | Pins → block popup |
| **Pin stub** | Short lead rectangle touching the body, pin number sits on it. Detailed lead shape lives only in the footprint drawing. | Package → Lead colour |
| **Leader line** | QFN/DFN only: thin line from circled pin number to the diamond edge. | — |
| **Annotation** | External-component symbol between pins (crystal today). | Pins → Annotations |
| **Footer** | Bottom zone: footprint drawing left, legend + spec centred in the remaining space, never overlapping. | — |
| **Footprint drawing** | True-proportion dimension drawing: length, body width, width incl. leads, pitch, lead width. Values only, mm. | Package → toggle |
| **Legend** | One block per used function set (+ Remap when dashed blocks exist). | Function Sets → toggle |
| **Spec strip** | One-line summary under the legend. | Part → Spec strip |

## Concepts

| Term | Meaning |
|---|---|
| **Function set** | Named colour pair (background + text) that function blocks and badges draw from. Fully user-defined; the renderer assumes nothing about a label. |
| **Remap** | Dashed-border function: alternate mapping, hidden in No Remapping view. |
| **View** | Full (all functions) or No Remapping (dashed hidden, rows reflow). |
| **Package** | Predefined (SOP-8, QFN-28…) with real dimensions, or Custom with user dimensions. |
| **Share link** | `#p2.…` — the whole design compressed in the URL fragment. The link is the file; no storage. |
| **Catalogue / Example** | Built-in parts in the header (CH32V003J4M6, CH552/4E, 74HC00, CH592F). Default page is a generic EXAMPLE. |

## Naming rules

- UI label = code name = doc name (e.g. "Function Sets" step, `state.sets`,
  "function set" in docs).
- Block types are exactly four: **Function, Badge, Comment, Spacer**.
- Editor steps are exactly five: **Part, Package, Function Sets, Pins,
  Display & Share**.
- Retired terms, do not reuse: pad, pill, chip (say function block),
  category (say function set), note (say comment), lead row.
