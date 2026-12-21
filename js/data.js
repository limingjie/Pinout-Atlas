// Package metadata + catalogue data. Dimensions: KiCad footprint libraries /
// footprint-generator conventions, cross-checked against vendor drawings.
export const PACKAGES = [
  { id:"SOP-8",  aliases:["SOIC-8","SO-8"], pins:8,  sides:2, body:"3.9 × 5.0 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.45 mm" },
  { id:"MSOP-10",aliases:["MSOP10"],        pins:10, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.5 mm",  lead:"0.22 mm" },
  { id:"SOP-16", aliases:["SOIC-16"],       pins:16, sides:2, body:"3.9 × 9.9 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"TSSOP-20",aliases:["TSSOP20"],      pins:20, sides:2, body:"4.4 × 6.5 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"DIP-8",  aliases:["PDIP-8"],        pins:8,  sides:2, body:"6.35 × 9.8 mm",span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-14", aliases:["PDIP-14"],       pins:14, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-16", aliases:["PDIP-16"],       pins:16, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"SOT-23-6",aliases:["SOT23-6"],      pins:6,  sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"QFN-28", aliases:["QFN28"],         pins:28, sides:4, body:"4.0 × 4.0 mm", span:"—", pitch:"0.4 mm", lead:"0.2 mm", note:"4-sided layout coming" },
];
export const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];

// fn: [label, category, kind?, column?, line?]  kind "r" = remap (dashed + _)
const F = (label, cat, kind, col, line) => ({ label, cat, kind, col, line });
const pad = (name, fns) => ({ name, fns });
const pin = (n, badges, pads, extra={}) => ({ n, badges, pads, ...extra });

export const CATALOGUE = [
{
  part:"CH32V003J4M6", pkg:"SOP-8", marking:["CH32V003","J4M6  E49"], logo:"WCH",
  spec:"32-bit RISC-V 48MHz / 16kB Flash / 2kB SRAM / SWIO / ADC / OPAMP / USART / I2C / SPI",
  pins:[
    pin(1,["IO","A"],[ pad("PD6",[F("PD6","g",null,0,0),F("A6","a",null,1,0),F("URX","u",null,2,0),F("T2CH3_","t","r",3,0),F("UTX_","u","r",4,0)]),
                       pad("PA1",[F("PA1","g",null,0,0),F("OSCI","x",null,1,0),F("A1","a",null,2,0),F("T1CH2","t",null,3,0),F("OPA0-","o",null,4,0)]) ],{leadLine:1}),
    pin(2,["G"],[ pad("VSS",[F("VSS","n",null,0,0)]) ]),
    pin(3,["IO","A"],[ pad("PA2",[F("AETR2_","a","r",2,-1),F("PA2","g",null,0,0),F("OSCO","x",null,1,0),F("A0","a",null,2,0),F("T1CH2N","t",null,3,0),F("OPA0+","o",null,4,0)]) ]),
    pin(4,["P"],[ pad("VDD",[F("VDD","p",null,0,0)]) ],{note:"2.7-5.5V"}),
    pin(5,["5V","IO"],[ pad("PC1",[F("PC1","g",null,0,0),F("SDA","i",null,1,0),F("NSS","s",null,2,0),F("T1BKIN_","t","r",3,0),F("T2CH1_","t","r",4,0),F("T2CH4_","t","r",5,0),F("T2ETR_","t","r",4,1),F("URX_","u","r",5,1)]) ]),
    pin(6,["5V","IO"],[ pad("PC2",[F("PC2","g",null,0,0),F("SCL","i",null,1,0),F("URTS","u",null,2,0),F("T1BKIN","t",null,3,0),F("T2CH2_","t","r",4,0),F("AETR_","a","r",2,1),F("T1ETR_","t","r",3,1)]) ]),
    pin(7,["A","IO"],[ pad("PC4",[F("PC4","g",null,0,0),F("A2","a",null,1,0),F("T1CH4","t",null,2,0),F("T1CH1_","t","r",3,0),F("MCO","x",null,4,0),F("T1CH2N_","t","r",3,1)]) ]),
    pin(8,["A","IO"],[ pad("PD5",[F("PD5","g",null,0,0),F("A5","a",null,1,0),F("UTX","u",null,2,0),F("T2CH4_","t","r",3,0),F("URX_","u","r",4,0)]),
                       pad("PD4",[F("T1ETR_","t","r",3,-1),F("T2CH1","t",null,4,-1),F("PD4","g",null,0,0),F("A7","a",null,1,0),F("UCK","u",null,2,0),F("T1CH4_","t","r",3,0),F("T2ETR","t",null,4,0),F("OPA0","o",null,5,0)]),
                       pad("PD1",[F("PD1","g",null,0,0),F("AETR2","a",null,1,0),F("T1CH3N","t",null,3,0),F("SCL_","i","r",4,0),F("URX_","u","r",5,0)]) ],{leadLine:2, pill:"SWIO"}),
  ],
  annotations:[{type:"crystal", label:"4-25MHz", fromPin:1, toPin:3}],
},
{
  part:"CH552/4E", pkg:"MSOP-10", marking:["552ED42"], logo:"WCH",
  spec:"8-bit E8051 24MHz / 16kB Flash / 1kB+256 RAM / USB Type-C / Touch Key / ADC / Timer / CAP / PWM / UART / SPI",
  pins:[
    pin(1,[],[pad("P1.4",[F("P1.4","g"),F("T2_","t"),F("CAP1_","c"),F("SCS","s"),F("TIN2","o"),F("UCC1","usb"),F("AIN1","a")])]),
    pin(2,[],[pad("P1.5",[F("P1.5","g"),F("MOSI","s"),F("PWM1","pwm"),F("TIN3","o"),F("UCC2","usb"),F("AIN2","a")])]),
    pin(3,[],[pad("P1.6",[F("P1.6","g"),F("MISO","s"),F("RXD1","u"),F("TIN4","o")])]),
    pin(4,[],[pad("P1.7",[F("P1.7","g"),F("SCK","s"),F("TXD1","u"),F("TIN5","o")])]),
    pin(5,[],[pad("Reset",[F("Reset","r"),F("T2EX_","t"),F("CAP2_","c")])]),
    pin(6,[],[pad("P3.6",[F("P3.6","g"),F("UD+","usb")])],{note:"3.3V I/O"}),
    pin(7,[],[pad("P3.7",[F("P3.7","g"),F("UD-","usb")])],{note:"3.3V I/O"}),
    pin(8,[],[pad("GND",[F("GND","n")])]),
    pin(9,[],[pad("VCC",[F("VCC","p")])],{note:"3.7-5.5V"}),
    pin(10,[],[pad("V33",[F("V33","p")])],{note:"3.0-3.6V"}),
  ],
},
{
  part:"74HC00", pkg:"DIP-14", marking:["74HC00"], logo:"",
  spec:"Quad 2-input NAND / 2-6V / 4 gates",
  pins:[
    pin(1,[],[pad("1A",[F("1A","in")])]), pin(2,[],[pad("1B",[F("1B","in")])]),
    pin(3,[],[pad("1Y",[F("1Y","out")])]), pin(4,[],[pad("2A",[F("2A","in")])]),
    pin(5,[],[pad("2B",[F("2B","in")])]), pin(6,[],[pad("2Y",[F("2Y","out")])]),
    pin(7,["G"],[pad("GND",[F("GND","n")])]),
    pin(8,[],[pad("3Y",[F("3Y","out")])]), pin(9,[],[pad("3A",[F("3A","in")])]),
    pin(10,[],[pad("3B",[F("3B","in")])]), pin(11,[],[pad("4Y",[F("4Y","out")])]),
    pin(12,[],[pad("4A",[F("4A","in")])]), pin(13,[],[pad("4B",[F("4B","in")])]),
    pin(14,["P"],[pad("VCC",[F("VCC","p")])],{note:"2-6V"}),
  ],
},
];

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part:"NEW-PART", pkg:pkgId, marking:["NEW-PART"], logo:"",
    spec:"", pins:Array.from({length:p.pins},(_,i)=>pin(i+1,[],[pad("",[])])) };
}
