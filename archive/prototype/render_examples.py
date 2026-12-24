#!/usr/bin/env python3
"""Prototype pinout SVG renderer (two-sided packages) — design exploration.
Renders Mingjie-style charts from structured data: full / no-remapping views
from one dataset, plus a DIP-14 logic example showing package-template reuse.
"""
import html, os

CAT = {  # code: (legend label, fill, text)
    "g": ("GPIO", "#2f6fb2", "#fff"), "p": ("Power", "#c0392b", "#fff"),
    "n": ("Ground", "#555555", "#fff"), "d": ("Debug", "#e67e22", "#fff"),
    "x": ("XTAL", "#7fb3d5", "#123"), "a": ("ADC", "#f1c40f", "#123"),
    "i": ("I2C", "#7d3c98", "#fff"), "s": ("SPI", "#1a5276", "#fff"),
    "u": ("USART", "#b03a7a", "#fff"), "t": ("Timer", "#148f77", "#fff"),
    "o": ("OPAMP", "#93b83a", "#123"), "r": ("Reset", "#c0392b", "#fff"),
    "in": ("Input", "#2f6fb2", "#fff"), "out": ("Output", "#148f77", "#fff"),
}
CHIP_H, SUB_H, GAP = 26, 34, 6
def chip_w(label): return 16 + len(label) * 8.4
def esc(s): return html.escape(str(s), quote=True)

def chip(x, y, label, cat, kind=None):
    _, fill, fg = CAT[cat]
    w = chip_w(label)
    dash = ' stroke="#222" stroke-width="1.6" stroke-dasharray="5 3"' if kind == "r" else ""
    return (f'<g><rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{CHIP_H}" rx="6" '
            f'fill="{fill}"{dash}/><text x="{x + w/2:.0f}" y="{y + CHIP_H/2 + 4.5:.0f}" '
            f'text-anchor="middle" font-size="13" font-weight="600" fill="{fg}">{esc(label)}</text></g>'), w

def render(part, package, mark, spec, pins, view="full", dims="", dark=False):
    """pins: list of [number, badges, [[pad, [[label,cat,kind?],...]], ...]] in pin order."""
    n = len(pins); half = n // 2
    left, right = pins[:half], list(reversed(pins[half:]))
    def visible(fns):
        return [f for f in fns if view == "full" or len(f) < 3 or f[2] != "r"]
    def row_h(pin): return max(1, len(pin[2])) * SUB_H + 10
    rows = [(l, r) for l, r in zip(left, right)]
    heights = [max(row_h(l), row_h(r)) for l, r in rows]
    def side_w(side):
        w = 0
        for pin in side:
            for pad, fns in pin[2]:
                w = max(w, sum(chip_w(f[0]) + GAP for f in visible(fns)))
        return w
    lw, rw = side_w(left), side_w(right)
    pkg_w, badge_w, margin = 150, 64, 28
    W = margin * 2 + lw + rw + pkg_w + badge_w * 2
    header, footer = 104, 92
    body_h = sum(heights)
    H = header + body_h + footer
    cx = margin + lw + badge_w + pkg_w / 2
    bg, fg, band, sub = ("#16181d", "#eee", "#22252c", "#9aa") if dark else ("#fff", "#111", "#f0f0f0", "#666")
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{H:.0f}" '
           f'viewBox="0 0 {W:.0f} {H:.0f}" font-family="ui-monospace,Menlo,Consolas,monospace">',
           f'<title>{esc(part)} pinout ({esc(package)})</title>',
           f'<metadata>{{"generator":"pinout-prototype","part":"{esc(part)}","view":"{view}",'
           f'"payload":"p1.…(source data embedded here in production)"}}</metadata>',
           f'<rect width="{W:.0f}" height="{H:.0f}" fill="{bg}"/>']
    # header
    out.append(f'<rect x="{margin}" y="22" width="92" height="30" rx="4" fill="#111"/>'
               f'<text x="{margin+46}" y="43" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">PINOUT</text>'
               f'<text x="{margin}" y="72" font-size="13" fill="{sub}">by Mingjie Li</text>'
               f'<text x="{margin}" y="90" font-size="12" fill="{sub}">limingjie.github.io</text>')
    out.append(f'<text x="{W/2:.0f}" y="62" text-anchor="middle" font-size="42" font-weight="800" '
               f'font-family="Helvetica,Arial,sans-serif" fill="{fg}">{esc(part)}</text>'
               f'<text x="{W/2:.0f}" y="88" text-anchor="middle" font-size="15" fill="{sub}">{esc(package)}</text>')
    if view != "full":
        label = "No Remapping"
        out.append(f'<rect x="{W-margin-150}" y="22" width="150" height="32" rx="6" fill="none" '
                   f'stroke="{fg}" stroke-width="1.6" stroke-dasharray="6 4"/>'
                   f'<text x="{W-margin-75}" y="44" text-anchor="middle" font-size="15" font-weight="700" fill="{fg}">{label}</text>')
    # rows
    y = header
    used = []
    for i, ((l, r), h) in enumerate(zip(rows, heights)):
        if i % 2 == 0:
            out.append(f'<rect x="0" y="{y}" width="{W:.0f}" height="{h}" fill="{band}"/>')
        for pin, side in ((l, "L"), (r, "R")):
            num, badges, pads = pin
            # badges
            bx = cx - pkg_w/2 - 18 if side == "L" else cx + pkg_w/2 + 18
            for j, b in enumerate([b for b in badges.split(",") if b]):
                by = y + h/2 + (j - (len(badges.split(",")) - 1) / 2) * 30
                out.append(f'<circle cx="{bx:.0f}" cy="{by:.0f}" r="13" fill="none" stroke="{sub}"/>'
                           f'<text x="{bx:.0f}" y="{by+4:.0f}" text-anchor="middle" font-size="10" fill="{fg}">{esc(b)}</text>')
            # pin number + lead
            nx = cx - pkg_w/2 - 40 if side == "L" else cx + pkg_w/2 + 40
            out.append(f'<text x="{nx:.0f}" y="{y+h/2+5:.0f}" text-anchor="middle" font-size="15" '
                       f'font-weight="700" fill="{fg}">{num}</text>')
            for k, (pad, fns) in enumerate(pads):
                fns = visible(fns)
                for f in fns:
                    if f[1] not in used: used.append(f[1])
                sy = y + 5 + k * SUB_H + (h - 10 - len(pads) * SUB_H) / 2 + (SUB_H - CHIP_H) / 2
                total = sum(chip_w(f[0]) + GAP for f in fns) - GAP
                x = (cx - pkg_w/2 - badge_w - total) if side == "L" else (cx + pkg_w/2 + badge_w)
                for f in fns:
                    s, w = chip(x, sy, f[0], f[1], f[2] if len(f) > 2 else None)
                    out.append(s); x += w + GAP
        y += h
    # package body
    out.append(f'<rect x="{cx-pkg_w/2:.0f}" y="{header+4}" width="{pkg_w}" height="{body_h-8}" rx="8" fill="#1b1b1b"/>'
               f'<circle cx="{cx-pkg_w/2+18:.0f}" cy="{header+24}" r="6" fill="#ddd"/>')
    for j, line in enumerate(mark.split("\n")):
        out.append(f'<text x="{cx:.0f}" y="{header+body_h/2 + (j-(len(mark.splitlines())-1)/2)*22:.0f}" '
                   f'text-anchor="middle" font-size="16" fill="#ddd">{esc(line)}</text>')
    # footer: legend + spec
    ly = header + body_h + 16
    x = margin
    for c in used:
        s, w = chip(x, ly, CAT[c][0], c); out.append(s); x += w + GAP
    if view == "full" and any(len(f) > 2 and f[2] == "r" for p in pins for _, fns in p[2] for f in fns):
        s, w = chip(x, ly, "Remap", "g", "r"); out.append(s)
    out.append(f'<text x="{margin}" y="{ly+52}" font-size="13.5" fill="{fg}">{esc(spec)}</text>'
               f'<text x="{W-margin}" y="{ly+52}" text-anchor="end" font-size="12" fill="{sub}">{esc(dims)} · CC BY-NC-SA</text>')
    out.append("</svg>")
    return "\n".join(out)

J4M6_PINS = [
    [1, "IO,A", [["PD6", [["PD6","g"],["A6","a"],["URX","u"],["T2CH3_","t","r"],["UTX_","u","r"]]],
                 ["PA1", [["PA1","g"],["OSCI","x"],["A1","a"],["T1CH2","t"],["OPA0-","o"]]]]],
    [2, "G", [["VSS", [["VSS","n"]]]]],
    [3, "IO,A", [["PA2", [["PA2","g"],["OSCO","x"],["A0","a"],["T1CH2N","t"],["OPA0+","o"],["AETR2_","a","r"]]]]],
    [4, "P", [["VDD", [["VDD 2.7-5.5V","p"]]]]],
    [5, "5V,IO", [["PC1", [["PC1","g"],["SDA","i"],["NSS","s"],["T1BKIN_","t","r"],["T2CH1_","t","r"],["T2CH4_","t","r"],["T2ETR_","t","r"],["URX_","u","r"]]]]],
    [6, "5V,IO", [["PC2", [["PC2","g"],["SCL","i"],["URTS","u"],["T1BKIN","t"],["T2CH2_","t","r"],["AETR_","a","r"],["T1ETR_","t","r"]]]]],
    [7, "A,IO", [["PC4", [["PC4","g"],["A2","a"],["T1CH4","t"],["T1CH1_","t","r"],["T1CH2N_","t","r"],["MCO","x"]]]]],
    [8, "A,IO", [["PD1", [["PD1","g"],["SWIO","d"],["AETR2","a"],["T1CH3N","t"],["SCL_","i","r"],["URX_","u","r"]]],
                 ["PD4", [["PD4","g"],["A7","a"],["UCK","u"],["T2CH1","t"],["T2ETR","t"],["OPA0","o"],["T1CH4_","t","r"],["T1ETR_","t","r"]]],
                 ["PD5", [["PD5","g"],["A5","a"],["UTX","u"],["T2CH4_","t","r"],["URX_","u","r"]]]]],
]
HC00_PINS = [
    [1,"",[["1A",[["1A","in"]]]]],[2,"",[["1B",[["1B","in"]]]]],[3,"",[["1Y",[["1Y","out"]]]]],
    [4,"",[["2A",[["2A","in"]]]]],[5,"",[["2B",[["2B","in"]]]]],[6,"",[["2Y",[["2Y","out"]]]]],
    [7,"G",[["GND",[["GND","n"]]]]],
    [8,"",[["3Y",[["3Y","out"]]]]],[9,"",[["3A",[["3A","in"]]]]],[10,"",[["3B",[["3B","in"]]]]],
    [11,"",[["4Y",[["4Y","out"]]]]],[12,"",[["4A",[["4A","in"]]]]],[13,"",[["4B",[["4B","in"]]]]],
    [14,"P",[["VCC",[["VCC 2-6V","p"]]]]],
]

if __name__ == "__main__":
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "examples")
    os.makedirs(here, exist_ok=True)
    spec = "32-bit RISC-V 48MHz / 16kB Flash / 2kB SRAM / SWIO / ADC / OPAMP / USART / I2C / SPI"
    dims = "SOP-8 3.9x4.9mm P1.27 lead 0.45 span 6.0"
    files = {
        "CH32V003J4M6_full.svg": render("CH32V003J4M6", "SOP-8", "CH32V003\nJ4M6 E49", spec, J4M6_PINS, "full", dims),
        "CH32V003J4M6_no-remapping.svg": render("CH32V003J4M6", "SOP-8", "CH32V003\nJ4M6 E49", spec, J4M6_PINS, "no-remap", dims),
        "CH32V003J4M6_no-remapping_dark.svg": render("CH32V003J4M6", "SOP-8", "CH32V003\nJ4M6 E49", spec, J4M6_PINS, "no-remap", dims, dark=True),
        "74HC00_DIP-14.svg": render("74HC00", "DIP-14", "74HC00", "Quad 2-input NAND / 2-6V / 4 gates", HC00_PINS,
                                    "full", "DIP-14 7.62mm rows P2.54"),
    }
    for name, svg in files.items():
        with open(os.path.join(here, name), "w") as f: f.write(svg)
        print(name, len(svg), "bytes")
