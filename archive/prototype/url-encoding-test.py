import base64, json, zlib

# Compact schema v1 sketch:
# categories: g=gpio p=power n=ground d=debug x=xtal a=adc i=i2c s=spi u=usart t=timer o=opamp
# kind: omitted=default/alternate, "r"=remap
# pin: [number, badges, [[pad, [[label, category, kind?], ...]], ...]]
j4m6 = {
    "v": 1,
    "part": "CH32V003J4M6",
    "pkg": "SOP-8_3.9x4.9_P1.27",
    "mark": "CH32V003\nJ4M6 E49",
    "spec": "32-bit RISC-V 48MHz / 16kB Flash / 2kB SRAM / SWIO / ADC / OPAMP / USART / I2C / SPI",
    "pins": [
        [1, "IO,A", [["PD6", [["PD6","g"],["A6","a"],["URX","u"],["T2CH3_","t","r"],["UTX_","u","r"]]],
                     ["PA1", [["PA1","g"],["OSCI","x"],["A1","a"],["T1CH2","t"],["OPA0-","o"]]]]],
        [2, "G", [["VSS", [["VSS","n"]]]]],
        [3, "IO,A", [["PA2", [["PA2","g"],["OSCO","x"],["A0","a"],["T1CH2N","t"],["OPA0+","o"],["AETR2_","a","r"]]]]],
        [4, "P", [["VDD", [["VDD","p","2.7-5.5V"]]]]],
        [5, "5V,IO", [["PC1", [["PC1","g"],["SDA","i"],["NSS","s"],["T1BKIN_","t","r"],["T2CH1_","t","r"],["T2CH4_","t","r"],["T2ETR_","t","r"],["URX_","u","r"]]]]],
        [6, "5V,IO", [["PC2", [["PC2","g"],["SCL","i"],["URTS","u"],["T1BKIN","t"],["T2CH2_","t","r"],["AETR_","a","r"],["T1ETR_","t","r"]]]]],
        [7, "A,IO", [["PC4", [["PC4","g"],["A2","a"],["T1CH4","t"],["T1CH1_","t","r"],["T1CH2N_","t","r"],["MCO","x"]]]]],
        [8, "A,IO", [["PD1", [["PD1","g"],["SWIO","d"],["AETR2","a"],["T1CH3N","t"],["SCL_","i","r"],["URX_","u","r"]]],
                     ["PD4", [["PD4","g"],["A7","a"],["UCK","u"],["T2CH1","t"],["T2ETR","t"],["OPA0","o"],["T1CH4_","t","r"],["T1ETR_","t","r"]]],
                     ["PD5", [["PD5","g"],["A5","a"],["UTX","u"],["T2CH4_","t","r"],["URX_","u","r"]]]]],
    ],
}

def encode(obj):
    raw = json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode()
    comp = zlib.compressobj(9, zlib.DEFLATED, -15)
    deflated = comp.compress(raw) + comp.flush()
    b64 = base64.urlsafe_b64encode(deflated).rstrip(b"=").decode()
    return raw, deflated, b64

for name, obj in [("CH32V003J4M6 (8 pins, shared pads, full remap)", j4m6)]:
    raw, deflated, b64 = encode(obj)
    print(f"{name}: JSON {len(raw)} B -> deflate-raw {len(deflated)} B -> base64url {len(b64)} chars")
    print("URL fragment: #p1." + b64)
    print()

# Synthetic larger parts: N pins, ~5 functions each, labels like PA12/TIM2_CH3/ADC_IN5
for npins in (20, 28, 48, 64, 100):
    pins = []
    for i in range(1, npins + 1):
        pad = f"P{chr(65 + (i // 16) % 6)}{i % 16}"
        fns = [[pad, "g"], [f"TIM{(i % 4) + 1}_CH{(i % 4) + 1}", "t"],
               [f"ADC_IN{i % 16}", "a"], [f"USART{(i % 3) + 1}_TX", "u"],
               [f"SPI{(i % 2) + 1}_MOSI", "s"]]
        pins.append([i, "IO", [[pad, fns]]])
    obj = {"v": 1, "part": f"SYNTHETIC-{npins}", "pkg": f"LQFP-{npins}_10x10_P0.5",
           "spec": "synthetic estimate", "pins": pins}
    raw, deflated, b64 = encode(obj)
    print(f"synthetic {npins:3d} pins x5 functions: JSON {len(raw)} B -> fragment {len(b64) + 4} chars")
