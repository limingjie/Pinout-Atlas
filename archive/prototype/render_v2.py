#!/usr/bin/env python3
"""Renderer v2: close simulation of Mingjie's PNG charts (read from PNG, not SVG).
Key behaviours reproduced:
- huge condensed title, PINOUT badge + byline + URL
- column-aligned chips (GPIO nearest package, category columns outward),
  overflow functions wrap to a second line inside the pin band
- shared pads = stacked sub-rows with alternating grey bands;
  lead anchors on one specific sub-row (pin8 -> PD4, pin1 -> PA1)
- filled badge circles IO/A/5V/P/G, SWIO pill, voltage outline chip
- crystal annotation bridging OSCI/OSCO, dimension inset, legend, CC badge
- rich-text chip labels (yellow P/T, blue A/OPA)
"""
import html, os
esc = lambda s: html.escape(str(s), quote=True)
CAT = {  # fill, default text colour
 "g":("#1e9bf0","#fff"),"p":("#ff0000","#fff"),"n":("#424242","#fff"),
 "d":("#ff7043","#fff"),"x":("#bbdefb","#0d2a6b"),"a":("#ffc400","#111"),
 "i":("#c04df0","#fff"),"s":("#0d2a6b","#fff"),"u":("#ec008c","#fff"),
 "t":("#00796b","#fff"),"o":("#b6f000","#111"),"r":("#ff0000","#fff"),
}
LEGEND = [("GPIO","g"),("Power","p"),("SWIO","d"),("XTAL","x"),("ADC","a"),
          ("I2C","i"),("SPI","s"),("USART","u"),("Timer","t"),("OPAMP","o")]
CHIP_W, CHIP_H, PITCH = 144, 54, 160
FONT = "'Noto Sans Condensed','Arial Narrow',sans-serif"
MONO = "'DejaVu Sans Mono',monospace"

def segments(label, cat):
    """(text, colour, scale) rich-text segments like the originals."""
    if cat == "g" and label[0] == "P":
        return [(label[0], "#ffeb3b", 1), (label[1:], "#fff", 1)]
    if cat == "a":
        # A blue, rest black; AETR2: AE blue
        n = 2 if label.startswith("AE") else 1
        return [(label[:n], "#1565c0", 1), (label[n:], "#111", 1)]
    if cat == "t" and len(label) > 1 and label[1].isdigit():
        return [(label[:2], "#ffeb3b", 0.72), (label[2:], "#fff", 1)]
    if cat == "o" and label.startswith("OPA"):
        return [("OPA", "#1565c0", 1), (label[3:], "#111", 1)]
    return [(label, CAT[cat][1], 1)]

def chip(x, cy, label, cat, kind=None, w=CHIP_W):
    fill, _ = CAT[cat]
    dash = ' stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"' if kind == "r" else ""
    segs = segments(label, cat)
    # estimate width for centring: condensed ~0.42*fontsize per char
    fs = 40
    total = sum(len(t) * fs * 0.47 * s for t, _, s in segs)
    if total > w - 14:
        fs = int(fs * (w - 14) / total); total = w - 14
    tx = x + (w - total) / 2
    tspans = "".join(
        f'<tspan fill="{c}" font-size="{fs*s:.0f}">{esc(t)}</tspan>' for t, c, s in segs)
    return (f'<rect x="{x:.0f}" y="{cy-CHIP_H/2:.0f}" width="{w}" height="{CHIP_H}" rx="9" fill="{fill}"{dash}/>'
            f'<text x="{tx:.0f}" y="{cy+fs*0.36:.0f}" font-family="{FONT}" font-weight="600">{tspans}</text>')

def badge(cx, cy, text):
    fill = {"IO":"#1e9bf0","A":"#ffc400","5V":"#ff0000","P":"#ff0000","G":"#424242"}[text]
    fg = "#111" if text == "A" else "#fff"
    return (f'<circle cx="{cx}" cy="{cy:.0f}" r="27" fill="{fill}"/>'
            f'<text x="{cx}" y="{cy+11:.0f}" text-anchor="middle" font-family="{FONT}" '
            f'font-size="26" font-weight="700" fill="{fg}">{text}</text>')

# function: (label, cat, kind, column)  column 0 = nearest package
def F(label, cat, col, kind=None): return (label, cat, kind, col)
# pad: (name, [lines]) each line = list of functions; lead_line = index anchored to lead
PINS = {  # number: (badges, pads, lead_line_offset_in_lines)
 1: (["IO","A"], [("PD6",[[F("PD6","g",0),F("A6","a",1),F("URX","u",2),F("T2CH3_","t",3,"r"),F("UTX_","u",4,"r")]]),
                  ("PA1",[[F("PA1","g",0),F("OSCI","x",1),F("A1","a",2),F("T1CH2","t",3),F("OPA0-","o",4)]])], 1),
 2: (["G"], [("VSS",[[F("VSS","n",0)]])], 0),
 3: (["IO","A"], [("PA2",[[F("AETR2_","a",2,"r")],
                          [F("PA2","g",0),F("OSCO","x",1),F("A0","a",2),F("T1CH2N","t",3),F("OPA0+","o",4)]])], 1),
 4: (["P"], [("VDD",[[F("VDD","p",0)]])], 0),
 5: (["5V","IO"], [("PC1",[[F("PC1","g",0),F("SDA","i",1),F("NSS","s",2),F("T1BKIN_","t",3,"r"),F("T2CH1_","t",4,"r"),F("T2CH4_","t",5,"r")],
                           [F("T2ETR_","t",4,"r"),F("URX_","u",5,"r")]])], 0),
 6: (["5V","IO"], [("PC2",[[F("PC2","g",0),F("SCL","i",1),F("URTS","u",2),F("T1BKIN","t",3),F("T2CH2_","t",4,"r")],
                           [F("AETR_","a",2,"r"),F("T1ETR_","t",3,"r")]])], 0),
 7: (["A","IO"], [("PC4",[[F("PC4","g",0),F("A2","a",1),F("T1CH4","t",2),F("T1CH1_","t",3,"r"),F("MCO","x",4)],
                          [F("T1CH2N_","t",3,"r")]])], 0),
 8: (["A","IO"], [("PD5",[[F("PD5","g",0),F("A5","a",1),F("UTX","u",2),F("T2CH4_","t",3,"r"),F("URX_","u",4,"r")]]),
                  ("PD4",[[F("T1ETR_","t",3,"r"),F("T2CH1","t",4)],
                          [F("PD4","g",0),F("A7","a",1),F("UCK","u",2),F("T1CH4_","t",3,"r"),F("T2ETR","t",4),F("OPA0","o",5)]]),
                  ("PD1",[[F("PD1","g",0),F("AETR2","a",1),F("T1CH3N","t",3),F("SCL_","i",4,"r"),F("URX_","u",5,"r")]])], 2),
}
# PD4 main line has 6 chips: shift columns -1.. handled by col offset below
COL_X_L = lambda c: 700 - c * PITCH
COL_X_R = lambda c: 1595 + c * PITCH

def render(view="full"):
    W = 2600
    if view == "full":
        lead_y = {1:470,2:600,3:730,4:860,8:470,7:600,6:730,5:860}
        line_h, H, legend_y = 68, 1140, 1015
    else:
        lead_y = {1:430,2:560,3:690,4:820,8:430,7:560,6:690,5:820}
        line_h, H, legend_y = 64, 1040, 925
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
           f'<title>CH32V003J4M6 pinout (SOP-8) {view}</title>',
           f'<metadata>{{"generator":"pinout-prototype-v2","part":"CH32V003J4M6","view":"{view}"}}</metadata>',
           f'<rect width="{W}" height="{H}" fill="#fff"/>']
    # header
    out.append(f'<rect x="40" y="38" width="265" height="74" rx="10" fill="#111"/>'
               f'<text x="172" y="92" text-anchor="middle" font-family="{FONT}" font-size="56" fill="#fff">PINOUT</text>'
               f'<text x="330" y="95" font-family="{FONT}" font-size="56" fill="#111">by Mingjie Li</text>'
               f'<text x="40" y="162" font-family="{MONO}" font-size="42" fill="#111">https://limingjie.github.io/</text>'
               f'<text x="745" y="158" font-family="{FONT}" font-size="168" fill="#111" letter-spacing="-3">CH32V003J4M6</text>')
    if view != "full":
        out.append(f'<rect x="1935" y="42" width="445" height="82" rx="12" fill="#e8e8e8" stroke="#111" '
                   f'stroke-width="3" stroke-dasharray="12 8"/>'
                   f'<text x="2157" y="102" text-anchor="middle" font-family="{FONT}" font-size="58" fill="#111">No Remapping</text>')
    pkg_x, pkg_w = 1045, 340
    pkg_top, pkg_bot = lead_y[1] - 95, lead_y[4] + 95
    out.append(f'<text x="{pkg_x+pkg_w/2:.0f}" y="{pkg_top-28}" text-anchor="middle" font-family="{FONT}" font-size="58" fill="#111">SOP-8</text>')
    # pin bands + chips
    for num, (badges, pads, lead_line) in PINS.items():
        side = "L" if num <= 4 else "R"
        lines = []
        for pad_name, pad_lines in pads:
            for ln in pad_lines:
                fns = [f for f in ln if view == "full" or f[2] != "r"]
                if fns or view == "full":
                    lines.append((pad_name, fns))
        if view != "full" and num == 3:
            lead_line = 0
        if view != "full" and num == 8:
            # reflow: PD4 T2CH1/T2ETR/OPA0 join main line (as in original)
            lines = [("PD5",[F("PD5","g",0),F("A5","a",1),F("UTX","u",2)]),
                     ("PD4",[F("PD4","g",0),F("A7","a",1),F("UCK","u",2),F("T2CH1","t",3),F("T2ETR","t",4),F("OPA0","o",5)]),
                     ("PD1",[F("PD1","g",0),F("AETR2","a",1),F("T1CH3N","t",3)])]
            lead_line = 1
        top = lead_y[num] - lead_line * line_h - line_h / 2
        band_h = len(lines) * line_h
        bx0, bx1 = ((430 if num == 4 else 36), 960) if side == "L" else (1420, W - 36)
        # alternating sub-bands for shared pads
        for i in range(len(lines)):
            fill = "#d9d9d9" if (len(pads) > 1 and i % 2 == 0) else "#e6e6e6"
            if len(pads) == 1: fill = "#e6e6e6"
            out.append(f'<rect x="{bx0}" y="{top+i*line_h:.0f}" width="{bx1-bx0}" height="{line_h-5}" fill="{fill}"/>')
        for i, (pad_name, fns) in enumerate(lines):
            cy = top + i * line_h + line_h / 2
            for label, cat, kind, col in fns:
                if side == "L":
                    x = COL_X_L(col)
                else:
                    x = COL_X_R(col)
                out.append(chip(x, cy, label, cat, kind))
        # lead stub + number
        ly = lead_y[num]
        if side == "L":
            out.append(f'<rect x="960" y="{ly-13:.0f}" width="85" height="26" fill="#c9c9c9"/>'
                       f'<text x="1002" y="{ly+11:.0f}" text-anchor="middle" font-family="{FONT}" font-size="32" fill="#111">{num}</text>')
            for j, b in enumerate(badges):
                out.append(badge(875 + j * 60, ly, b))
        else:
            out.append(f'<rect x="{pkg_x+pkg_w}" y="{ly-13:.0f}" width="85" height="26" fill="#c9c9c9"/>'
                       f'<text x="{pkg_x+pkg_w+42}" y="{ly+11:.0f}" text-anchor="middle" font-family="{FONT}" font-size="32" fill="#111">{num}</text>')
            if num == 8:
                for j, b in enumerate(badges):
                    out.append(badge(1495 + j * 60, ly, b))
                # SWIO pill on PD1 line
                sy = ly + line_h
                out.append(chip(1428, sy, "SWIO", "d", w=150))
            else:
                for j, b in enumerate(badges):
                    out.append(badge(1495 + j * 60, ly, b))
    # voltage chip left of VDD
    vy = lead_y[4]
    out.append(f'<rect x="470" y="{vy-27:.0f}" width="205" height="54" rx="10" fill="#fff" stroke="#bbb" stroke-width="2"/>'
               f'<text x="572" y="{vy+13:.0f}" text-anchor="middle" font-family="{FONT}" font-size="36" fill="#555">2.7-5.5V</text>')
    # crystal between OSCI (pin1 PA1 line) and OSCO (pin3 main)
    cx = COL_X_L(1) + CHIP_W / 2
    y1, y2 = lead_y[1] + CHIP_H/2, lead_y[3] - CHIP_H/2
    my = (y1 + y2) / 2
    out.append(f'<line x1="{cx:.0f}" y1="{y1:.0f}" x2="{cx:.0f}" y2="{my-16:.0f}" stroke="#111" stroke-width="3"/>'
               f'<line x1="{cx:.0f}" y1="{my+16:.0f}" x2="{cx:.0f}" y2="{y2:.0f}" stroke="#111" stroke-width="3"/>'
               f'<rect x="{cx-34:.0f}" y="{my-16:.0f}" width="68" height="32" fill="#bbdefb" stroke="#111" stroke-width="3"/>'
               f'<line x1="{cx-34:.0f}" y1="{my:.0f}" x2="{cx+34:.0f}" y2="{my:.0f}" stroke="#111" stroke-width="3"/>'
               f'<text x="{cx-52:.0f}" y="{my+14:.0f}" text-anchor="end" font-family="{FONT}" font-size="42" fill="#0d2a6b">4-25MHz</text>')
    # package body
    out.append(f'<rect x="{pkg_x}" y="{pkg_top}" width="{pkg_w}" height="{pkg_bot-pkg_top}" fill="#111"/>'
               f'<circle cx="{pkg_x+42}" cy="{pkg_top+42}" r="17" fill="#fff"/>')
    mid_y = (pkg_top + pkg_bot) / 2
    out.append(f'<g transform="rotate(-90 {pkg_x+pkg_w/2:.0f} {mid_y:.0f})">'
               f'<text x="{pkg_x+pkg_w/2:.0f}" y="{mid_y-58:.0f}" text-anchor="middle" font-family="{FONT}" font-size="62" fill="#fff">CH32V003</text>'
               f'<text x="{pkg_x+pkg_w/2:.0f}" y="{mid_y+8:.0f}" text-anchor="middle" font-family="{FONT}" font-size="62" fill="#fff">J4M6  E49</text>'
               f'<text x="{pkg_x+pkg_w/2-150:.0f}" y="{mid_y+92:.0f}" text-anchor="middle" font-family="{FONT}" font-size="76" font-weight="700" font-style="italic" fill="#fff">WCH</text></g>')
    # dimension inset (bottom-left)
    ix, iy = 150, legend_y - 172
    out.append(f'<g stroke="#1e88c7" stroke-width="2.5" fill="none">'
               f'<line x1="{ix}" y1="{iy-28}" x2="{ix+190}" y2="{iy-28}"/>'
               f'<line x1="{ix}" y1="{iy-40}" x2="{ix}" y2="{iy+150}"/>'
               f'<line x1="{ix+230}" y1="{iy-40}" x2="{ix+230}" y2="{iy+205}"/></g>'
               f'<rect x="{ix}" y="{iy}" width="190" height="150" fill="#111"/>'
               f'<circle cx="{ix+28}" cy="{iy+118}" r="9" fill="#fff"/>')
    for k in range(4):
        lx = ix + 22 + k * 48
        out.append(f'<rect x="{lx}" y="{iy-26}" width="17" height="26" fill="#c9c9c9"/>'
                   f'<rect x="{lx}" y="{iy+150}" width="17" height="26" fill="#c9c9c9"/>'
                   f'<text x="{lx+8}" y="{iy+196}" text-anchor="middle" font-family="{FONT}" font-size="20" fill="#555">{k+1}</text>')
    out.append(f'<text x="{ix+95}" y="{iy+62}" text-anchor="middle" font-family="{FONT}" font-size="34" fill="#fff">CH32V003</text>'
               f'<text x="{ix+95}" y="{iy+100}" text-anchor="middle" font-family="{FONT}" font-size="34" fill="#fff">J4M6 E49</text>'
               f'<text x="{ix+95}" y="{iy-42}" text-anchor="middle" font-family="{FONT}" font-size="40" fill="#1e88c7">5.0 mm</text>'
               f'<text x="{ix-28}" y="{iy+75}" text-anchor="middle" font-family="{FONT}" font-size="40" fill="#1e88c7" transform="rotate(-90 {ix-28} {iy+75})">3.9 mm</text>'
               f'<text x="{ix+262}" y="{iy+82}" text-anchor="middle" font-family="{FONT}" font-size="40" fill="#1e88c7" transform="rotate(-90 {ix+262} {iy+82})">6.0 mm</text>'
               f'<text x="{ix+30}" y="{iy+238}" font-family="{FONT}" font-size="38" fill="#1e88c7">0.45 mm   1.27 mm</text>')
    # legend + spec + CC
    x = 470
    for label, cat in LEGEND:
        w = max(120, 30 + len(label) * 24)
        out.append(chip(x, legend_y + 27, label, cat, w=w)); x += w + 14
    if view == "full":
        out.append(f'<rect x="{x}" y="{legend_y}" width="140" height="54" rx="9" fill="#fff" stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"/>'
                   f'<text x="{x+70}" y="{legend_y+40}" text-anchor="middle" font-family="{FONT}" font-size="40" fill="#111">Remap</text>')
    out.append(f'<text x="470" y="{legend_y+112}" font-family="{FONT}" font-size="42" fill="#111">'
               f'32-bit RISC-V 48MHz / 16kB Flash / 2kB SRAM / SWIO / ADC / OPAMP / USART / I2C / SPI</text>')
    ccx, ccy = W - 360, legend_y - 12
    out.append(f'<rect x="{ccx}" y="{ccy}" width="320" height="118" rx="8" fill="#c9c9c9" stroke="#111" stroke-width="3"/>'
               f'<rect x="{ccx}" y="{ccy+82}" width="320" height="36" fill="#111"/>')
    for j, t in enumerate(["cc", "i", "$", "↻"]):
        cx2 = ccx + 48 + j * 76
        out.append(f'<circle cx="{cx2}" cy="{ccy+42}" r="34" fill="#fff" stroke="#111" stroke-width="4"/>'
                   f'<text x="{cx2}" y="{ccy+56}" text-anchor="middle" font-family="{FONT}" font-size="38" font-weight="700" fill="#111">{t}</text>')
    for j, t in enumerate(["", "BY", "NC", "SA"]):
        if t:
            out.append(f'<text x="{ccx+48+j*76}" y="{ccy+108}" text-anchor="middle" font-family="{FONT}" font-size="28" fill="#fff">{t}</text>')
    out.append("</svg>")
    return "\n".join(out)

if __name__ == "__main__":
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "examples")
    os.makedirs(here, exist_ok=True)
    for view, name in [("full", "CH32V003J4M6_full_v2.svg"),
                       ("no-remap", "CH32V003J4M6_no-remapping_v2.svg")]:
        svg = render(view)
        with open(os.path.join(here, name), "w") as f: f.write(svg)
        print(name, len(svg))
