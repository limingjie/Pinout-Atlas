# Share-link data format (`#p2.…`)

`#p2.` + base64url(deflate-raw(UTF-8(JSON(tuple)))) — no padding.
Deflate-raw is the compression inside zip, without the zip container,
via the browser's built-in `CompressionStream`. `p1.` (plain-object
JSON, deflated) and `p0.` (uncompressed) links still decode.

## Tuple schema (position means everything, no keys)

```
[part, pkg, marking, logo, spec,
 view,          // 0 = Full, 1 = No Remapping
 [chipW, chipH] // or 0 for defaults
 flags,         // bit0 hide footprint, bit1 hide legend,
                // bit2 hide "No Remapping" badge
 sets,          // 0 if default sets, else [[name, bg, fg], …] (no '#')
 pkgCustom,     // 0, or [pins, bodyW, bodyL, span, pitch, lead]
 annotations,   // [[type, fromPin, toPin, label, color?], …]
 pins]          // pin number implied by position
```

A pin is an array of rows; a row is an array of blocks:

| Block | Encoding |
|---|---|
| function | `["PD1", setIndex]`; `["URX_", setIndex, 1]` = dashed/remap |
| badge | `["IO", -1]` or `["IO", -1, setIndex]` (unified colour) |
| comment | `["2.7-5.5V", -2]` |
| spacer | `0` |

Trailing defaults are trimmed. Example: full CH32V003J4M6 chart is a
~613-character link (editor JSON would be ~5,177 bytes).

## Compatibility rules

- Never reuse a position or flag bit with a new meaning.
- New fields append at the end; decoders must tolerate absence.
- Legacy pin shapes (pads, `[badges, note, leadLine, rows]`, `"L"` lead
  rows) decode through `normalizeState` migrations — keep them.
- A future breaking change gets a new prefix (`p3.`), old decoders stay.
