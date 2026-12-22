// Package metadata + catalogue data. Dimensions: KiCad footprint libraries /
// footprint-generator conventions, cross-checked against vendor drawings.
export const PACKAGES = [
  // SOIC / SOP
  { id:"SOP-8",  type:"SOIC", aliases:["SOIC-8","SO-8"], pins:8,  sides:2, body:"3.9 × 5.0 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.45 mm" },
  { id:"SOP-14", type:"SOIC", aliases:["SOIC-14"], pins:14, sides:2, body:"3.9 × 8.7 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-16", type:"SOIC", aliases:["SOIC-16"], pins:16, sides:2, body:"3.9 × 9.9 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-20W",type:"SOIC", aliases:["SOIC-20W"], pins:20, sides:2, body:"7.5 × 12.8 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-28W",type:"SOIC", aliases:["SOIC-28W"], pins:28, sides:2, body:"7.5 × 17.9 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  // SSOP / TSSOP / MSOP
  { id:"SSOP-20", type:"SSOP", aliases:[], pins:20, sides:2, body:"5.3 × 7.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SSOP-28", type:"SSOP", aliases:[], pins:28, sides:2, body:"5.3 × 10.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"TSSOP-14",type:"TSSOP",aliases:[], pins:14, sides:2, body:"4.4 × 5.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-16",type:"TSSOP",aliases:[], pins:16, sides:2, body:"4.4 × 5.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-20",type:"TSSOP",aliases:["TSSOP20"], pins:20, sides:2, body:"4.4 × 6.5 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-24",type:"TSSOP",aliases:[], pins:24, sides:2, body:"4.4 × 7.8 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-28",type:"TSSOP",aliases:[], pins:28, sides:2, body:"4.4 × 9.7 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"MSOP-8",  type:"MSOP", aliases:[], pins:8,  sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"MSOP-10", type:"MSOP", aliases:["MSOP10"], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  // DIP
  { id:"DIP-8",  type:"DIP", aliases:["PDIP-8"], pins:8,  sides:2, body:"6.35 × 9.8 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-14", type:"DIP", aliases:["PDIP-14"], pins:14, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-16", type:"DIP", aliases:["PDIP-16"], pins:16, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-18", type:"DIP", aliases:[], pins:18, sides:2, body:"6.35 × 22.9 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-20", type:"DIP", aliases:[], pins:20, sides:2, body:"6.35 × 25.4 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24", type:"DIP", aliases:[], pins:24, sides:2, body:"15.24 × 30.5 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-28", type:"DIP", aliases:[], pins:28, sides:2, body:"15.24 × 35.6 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-40", type:"DIP", aliases:[], pins:40, sides:2, body:"15.24 × 50.8 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  // QFN / DFN (4-sided)
  { id:"QFN-16", type:"QFN", aliases:[], pins:16, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-20", type:"QFN", aliases:[], pins:20, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-24", type:"QFN", aliases:[], pins:24, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-28", type:"QFN", aliases:["QFN28"], pins:28, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.4 mm", lead:"0.2 mm", note:"45° diamond layout" },
  { id:"QFN-32", type:"QFN", aliases:[], pins:32, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-48", type:"QFN", aliases:[], pins:48, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  // SOT
  { id:"SOT-23-6",type:"SOT", aliases:["SOT23-6"], pins:6, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-223", lr:[3,1], leadPos:[[0,1,2],[1]], chartL:[1,2,3], chartR:[4], tabW:3.0, type:"SOT", aliases:[], pins:4, sides:2, body:"3.5 × 6.5 mm", span:"7.0 mm", pitch:"2.3 mm", lead:"0.7 mm" },
  { id:"SOT-23-3", lr:[2,1], leadPos:[[0,2],[1]],type:"SOT", aliases:["SOT23"], pins:3, sides:2, body:"1.3 × 2.9 mm", span:"2.3 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-23-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], chartL:[1,2,3], chartR:[5,null,4],type:"SOT", aliases:["SOT23-5"], pins:5, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SC-70-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], chartL:[1,2,3], chartR:[5,null,4], type:"SOT", aliases:["SOT-353"], pins:5, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SC-70-6", type:"SOT", aliases:["SOT-363"], pins:6, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SOT-89", lr:[2,1], leadPos:[[0,2],[1]], chartL:[1,3], chartR:[2],  type:"SOT", aliases:[], pins:3, sides:2, body:"2.5 × 4.5 mm", span:"4.1 mm", pitch:"1.5 mm", lead:"0.45 mm" },
  { id:"DFN-6",   type:"QFN", aliases:["DFN6"], pins:6, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-8",   type:"QFN", aliases:["DFN8"], pins:8, sides:2, body:"2.0 × 3.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-10",  type:"QFN", aliases:[], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"WSON-8",  type:"QFN", aliases:[], pins:8, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"VSSOP-8", type:"MSOP", aliases:["DGK"], pins:8, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"VSSOP-10",type:"MSOP", aliases:[], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.5 mm", lead:"0.2 mm" },
  { id:"SOP-24W", type:"SOIC", aliases:["SOIC-24W"], pins:24, sides:2, body:"7.5 × 15.4 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SSOP-16", type:"SSOP", aliases:[], pins:16, sides:2, body:"5.3 × 6.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SSOP-24", type:"SSOP", aliases:[], pins:24, sides:2, body:"5.3 × 8.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"TSSOP-8", type:"TSSOP", aliases:[], pins:8, sides:2, body:"4.4 × 3.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-38",type:"TSSOP", aliases:[], pins:38, sides:2, body:"4.4 × 9.7 mm", span:"6.4 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"DIP-6",   type:"DIP", aliases:[], pins:6, sides:2, body:"6.35 × 7.6 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24N", type:"DIP", aliases:[], pins:24, sides:2, body:"6.35 × 30.5 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"QFN-40",  type:"QFN", aliases:[], pins:40, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-64",  type:"QFN", aliases:[], pins:64, sides:4, body:"9.0 × 9.0 mm", span:"9.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
];
// Function sets: name -> block/text colors. Fully user-defined in the editor;
// the renderer makes no assumption about any label (T1, T2, ... treated equal).
export const DEFAULT_SETS = [
  { name:"GPIO", bg:"#1e9bf0", fg:"#ffffff" }, { name:"Power", bg:"#ff0000", fg:"#ffffff" },
  { name:"Ground", bg:"#424242", fg:"#ffffff" }, { name:"Debug", bg:"#ff7043", fg:"#ffffff" },
  { name:"XTAL", bg:"#bbdefb", fg:"#0d2a6b" }, { name:"ADC", bg:"#ffc400", fg:"#111111" },
  { name:"I2C", bg:"#c04df0", fg:"#ffffff" }, { name:"SPI", bg:"#0d2a6b", fg:"#ffffff" },
  { name:"USART", bg:"#ec008c", fg:"#ffffff" }, { name:"Timer", bg:"#00796b", fg:"#ffffff" },
  { name:"OPAMP", bg:"#b6f000", fg:"#111111" }, { name:"Reset", bg:"#ff0000", fg:"#ffffff" },
  { name:"PWM", bg:"#00bcd4", fg:"#ffffff" }, { name:"CAP", bg:"#00bfa5", fg:"#ffffff" },
  { name:"USB", bg:"#90a4ae", fg:"#ffffff" }, { name:"Input", bg:"#607d8b", fg:"#ffffff" },
  { name:"Output", bg:"#37474f", fg:"#ffffff" }, { name:"LCD", bg:"#9e9d24", fg:"#111111" },
  { name:"Default", bg:"#78909c", fg:"#ffffff" }, { name:"ANT", bg:"#b6f000", fg:"#111111" },
];
export const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];
// Pins beyond the package count are kept greyed out in the editor in case
// the user reverts to a bigger package; they must not affect the chart.
export const pkgPinCount = state => state.pkg === "Custom"
  ? state.pkgCustom?.pins : pkgById(state.pkg)?.pins;
export const activePins = state => {
  const count = pkgPinCount(state);
  return (state.pins || []).filter(p => p.n === 0 || count == null || p.n <= count);
};

// fn: [label, category, kind?, column?, line?]  kind "r" = remap (dashed + _)
const F = (label, cat, kind, col, line) => ({ label, cat, kind, col, line });
const pad = (name, fns) => ({ name, fns });
const pin = (n, badges, pads, extra={}) => ({ n, badges, pads, ...extra });

export const CATALOGUE = [
{
  part:"CH32V003J4M6", setsOrder:["GPIO","Power","Debug","XTAL","ADC","I2C","SPI","USART","Timer","OPAMP"], pkg:"SOP-8", marking:["CH32V003","J4M6  E49"], logo:"WCH",
  spec:"32-bit RISC-V 48MHz / 16kB Flash / 2kB SRAM / SWIO / ADC / OPAMP / USART / I2C / SPI",
  pins:[
    pin(1,["A","IO"],[ pad("PD6",[F("PD6","GPIO",null,0,0),F("A6","ADC",null,1,0),F("URX","USART",null,2,0),F("T2CH3_","Timer","r",3,0),F("UTX_","USART","r",4,0)]),
                       pad("PA1",[F("PA1","GPIO",null,0,0),F("OSCI","XTAL",null,1,0),F("A1","ADC",null,2,0),F("T1CH2","Timer",null,3,0),F("OPA0-","OPAMP",null,4,0)]) ],{leadLine:1}),
    pin(2,["G"],[ pad("VSS",[F("VSS","Ground",null,0,0)]) ]),
    pin(3,["A","IO"],[ pad("PA2",[F("AETR2_","ADC","r",2,-1),F("PA2","GPIO",null,0,0),F("OSCO","XTAL",null,1,0),F("A0","ADC",null,2,0),F("T1CH2N","Timer",null,3,0),F("OPA0+","OPAMP",null,4,0)]) ]),
    pin(4,["P"],[ pad("VDD",[F("VDD","Power",null,0,0)]) ],{note:"2.7-5.5V"}),
    pin(5,["5V","IO"],[ pad("PC1",[F("PC1","GPIO",null,0,0),F("SDA","I2C",null,1,0),F("NSS","SPI",null,2,0),F("T1BKIN_","Timer","r",3,0),F("T2CH1_","Timer","r",4,0),F("T2CH4_","Timer","r",5,0),F("T2ETR_","Timer","r",4,1),F("URX_","USART","r",5,1)]) ]),
    pin(6,["5V","IO"],[ pad("PC2",[F("PC2","GPIO",null,0,0),F("SCL","I2C",null,1,0),F("URTS","USART",null,2,0),F("T1BKIN","Timer",null,3,0),F("T2CH2_","Timer","r",4,0),F("AETR_","ADC","r",2,1),F("T1ETR_","Timer","r",3,1)]) ]),
    pin(7,["A","IO"],[ pad("PC4",[F("PC4","GPIO",null,0,0),F("A2","ADC",null,1,0),F("T1CH4","Timer",null,2,0),F("T1CH1_","Timer","r",3,0),F("MCO","XTAL",null,4,0),F("T1CH2N_","Timer","r",3,1)]) ]),
    pin(8,["A","IO"],[ pad("PD5",[F("PD5","GPIO",null,0,0),F("A5","ADC",null,1,0),F("UTX","USART",null,2,0),F("T2CH4_","Timer","r",3,0),F("URX_","USART","r",4,0)]),
                       pad("PD4",[F("T1ETR_","Timer","r",3,-1),F("T2CH1","Timer",null,4,-1),F("PD4","GPIO",null,0,0),F("A7","ADC",null,1,0),F("UCK","USART",null,2,0),F("T1CH4_","Timer","r",3,0),F("T2ETR","Timer",null,4,0),F("OPA0","OPAMP",null,5,0)]),
                       pad("PD1",[F("PD1","GPIO",null,0,0),F("AETR2","ADC",null,1,0),F("SWIO","Debug",null,2,0),F("T1CH3N","Timer",null,3,0),F("SCL_","I2C","r",4,0),F("URX_","USART","r",5,0)]) ],{leadLine:2}),
  ],
},
{
  part:"CH552/4E", pkg:"MSOP-10", marking:["552ED42"], logo:"WCH",
  spec:"8-bit E8051 24MHz / 16kB Flash / 1kB+256 RAM / USB Type-C / Touch Key / ADC / Timer / CAP / PWM / UART / SPI",
  pins:[
    pin(1,[],[pad("P1.4",[F("P1.4","GPIO"),F("T2_","Timer"),F("CAP1_","CAP"),F("SCS","SPI"),F("TIN2","OPAMP"),F("UCC1","USB"),F("AIN1","ADC")])]),
    pin(2,[],[pad("P1.5",[F("P1.5","GPIO"),F("MOSI","SPI"),F("PWM1","PWM"),F("TIN3","OPAMP"),F("UCC2","USB"),F("AIN2","ADC")])]),
    pin(3,[],[pad("P1.6",[F("P1.6","GPIO"),F("MISO","SPI"),F("RXD1","USART"),F("TIN4","OPAMP")])]),
    pin(4,[],[pad("P1.7",[F("P1.7","GPIO"),F("SCK","SPI"),F("TXD1","USART"),F("TIN5","OPAMP")])]),
    pin(5,[],[pad("Reset",[F("Reset","Reset"),F("T2EX_","Timer"),F("CAP2_","CAP")])]),
    pin(6,[],[pad("P3.6",[F("P3.6","GPIO"),F("UD+","USB")])],{note:"3.3V I/O"}),
    pin(7,[],[pad("P3.7",[F("P3.7","GPIO"),F("UD-","USB")])],{note:"3.3V I/O"}),
    pin(8,[],[pad("GND",[F("GND","Ground")])]),
    pin(9,[],[pad("VCC",[F("VCC","Power")])],{note:"3.7-5.5V"}),
    pin(10,[],[pad("V33",[F("V33","Power")])],{note:"3.0-3.6V"}),
  ],
},
{
  part:"74HC00", pkg:"DIP-14", marking:["74HC00"], logo:"",
  spec:"Quad 2-input NAND / 2-6V / 4 gates",
  pins:[
    pin(1,[],[pad("1A",[F("1A","Input")])]), pin(2,[],[pad("1B",[F("1B","Input")])]),
    pin(3,[],[pad("1Y",[F("1Y","Output")])]), pin(4,[],[pad("2A",[F("2A","Input")])]),
    pin(5,[],[pad("2B",[F("2B","Input")])]), pin(6,[],[pad("2Y",[F("2Y","Output")])]),
    pin(7,["G"],[pad("GND",[F("GND","Ground")])]),
    pin(8,[],[pad("3Y",[F("3Y","Output")])]), pin(9,[],[pad("3A",[F("3A","Input")])]),
    pin(10,[],[pad("3B",[F("3B","Input")])]), pin(11,[],[pad("4Y",[F("4Y","Output")])]),
    pin(12,[],[pad("4A",[F("4A","Input")])]), pin(13,[],[pad("4B",[F("4B","Input")])]),
    pin(14,["P"],[pad("VCC",[F("VCC","Power")])],{note:"2-6V"}),
  ],
},
{
  part:"CH592F", pkg:"QFN-28", marking:["CH592F","1251TE08"], logo:"WCH",
  spec:"32-bit RISC-V4C 20MHz / BLE 5.4 / 512kB Flash / 26kB SRAM / USB Host & Device SPI / PWM / I2C / UART / ADC / Segment LCD",
  pins:[
    pin(1,["A","IO"],[pad("PA11",[F("PA11","GPIO",null,0),F("X32KO","XTAL",null,1),F("TMR2","Timer",null,2),F("SEG10","LCD",null,6)])]),
    pin(2,["A","IO"],[pad("PA10",[F("PA10","GPIO",null,0),F("X32KI","XTAL",null,1),F("TMR1","Timer",null,2),F("SEG11","LCD",null,6)])]),
    pin(3,["P"],[pad("VDCID",[F("VDCID","Power")])]),
    pin(4,["P"],[pad("VSW",[F("VSW","Power")])]),
    pin(5,["P"],[pad("VIO33",[F("VIO33","Power"),F("VDD33","Power"),F("VBAT","Power")])],{note:"1.7-3.6V"}),
    pin(6,["A","IO"],[pad("PA8",[F("PA8","GPIO",null,0),F("RXD1","USART",null,3),F("AIN12","ADC",null,5),F("SEG12","LCD",null,6)])]),
    pin(7,["A","IO"],[pad("PA9",[F("PA9","GPIO",null,0),F("TMR0","Timer",null,2),F("TXD1","USART",null,3),F("AIN13","ADC",null,5),F("SEG13","LCD",null,6)])]),
    pin(8,["5V","IO"],[pad("PB15",[F("PB15","GPIO",null,0),F("TCK","Debug",null,1),F("MISO_","SPI","r",2),F("SCL","I2C",null,3),F("DTR","USART",null,5),F("COM3","LCD",null,6)])]),
    pin(9,["5V","IO"],[pad("PB14",[F("PB14","GPIO",null,0),F("TIO","Debug",null,1),F("MOSI_","SPI","r",2),F("SDA","I2C",null,3),F("PWM10","PWM",null,4),F("DSR","USART",null,5),F("COM2","LCD",null,6)])]),
    pin(10,["5V","IO"],[pad("PB13",[F("PB13","GPIO",null,0),F("SCK0_","SPI","r",2),F("TXD1_","USART","r",3),F("DCD_","USART","r",5),F("COM1","LCD",null,6)])]),
    pin(11,["5V","IO"],[pad("PB12",[F("PB12","GPIO",null,0),F("SCS_","SPI","r",2),F("RXD1_","USART","r",3),F("RI_","USART","r",5),F("COM0","LCD",null,6)])]),
    pin(12,["A","IO"],[pad("PB11",[F("PB11","GPIO",null,0),F("UD+","USB",null,1),F("TMR2_","Timer","r",2),F("SEG14","LCD",null,6)])]),
    pin(13,["A","IO"],[pad("PB10",[F("PB10","GPIO",null,0),F("UD-","USB",null,1),F("TMR1_","Timer","r",2),F("SEG15","LCD",null,6)])]),
    pin(14,["IO"],[pad("PB7",[F("PB7","GPIO",null,0),F("TXD0","USART",null,3),F("PWM9","PWM",null,4),F("SEG00","LCD",null,6)])]),
    pin(15,["IO"],[pad("PB4",[F("PB4","GPIO",null,0),F("RXD0","USART",null,3),F("PWM7","PWM",null,4),F("SEG01","LCD",null,6)])]),
    pin(16,["IO"],[pad("PB23",[F("PB23","GPIO",null,0),F("RST","Reset",null,1),F("TMR0_","Timer","r",2),F("TXD2","USART",null,3),F("PWM11","PWM",null,4),F("SEG02","LCD",null,6)])]),
    pin(17,["IO"],[pad("PB22",[F("PB22","GPIO",null,0),F("TMR3","Timer",null,2),F("RXD2","USART",null,3),F("SEG03","LCD",null,6)])]),
    pin(18,["A"],[pad("X32MO",[F("X32MO","XTAL",null,0)])]),
    pin(19,["A"],[pad("X32MI",[F("X32MI","XTAL",null,0)])]),
    pin(20,["P"],[pad("VINTA",[F("VINTA","Power",null,0)])]),
    pin(21,["A"],[pad("ANT",[F("ANT","ANT",null,0)])]),
    pin(22,["P"],[pad("VDCIA",[F("VDCIA","Power")])],{note:"← VDCID"}),
    pin(23,["A","IO"],[pad("PA4",[F("PA4","GPIO",null,0),F("RXD3","USART",null,3),F("AIN0","ADC",null,5),F("SEG04","LCD",null,6)])]),
    pin(24,["A","IO"],[pad("PA5",[F("PA5","GPIO",null,0),F("TXD3","USART",null,3),F("AIN1","ADC",null,5),F("SEG05","LCD",null,6)])]),
    pin(25,["A","IO"],[pad("PA15",[F("PA15","GPIO",null,0),F("MISO","SPI",null,2),F("RXD0_","USART","r",3),F("AIN5","ADC",null,5),F("SEG06","LCD",null,6)])]),
    pin(26,["A","IO"],[pad("PA14",[F("PA14","GPIO",null,0),F("MOSI","SPI",null,2),F("TXD0_","USART","r",3),F("AIN4","ADC",null,5),F("SEG07","LCD",null,6)])]),
    pin(27,["A","IO"],[pad("PA13",[F("PA13","GPIO",null,0),F("SCK0","SPI",null,2),F("PWM5","PWM",null,4),F("AIN3","ADC",null,5),F("SEG08","LCD",null,6)])]),
    pin(28,["A","IO"],[pad("PA12",[F("PA12","GPIO",null,0),F("SCS","SPI",null,2),F("PWM4","PWM",null,4),F("AIN2","ADC",null,5),F("SEG09","LCD",null,6)])]),
    pin(0,["G"],[pad("GND",[F("GND","Ground")])]),
  ],
},
];

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part:"", pkg:pkgId, marking:[], logo:"",
    spec:"", pins:Array.from({length:p.pins},(_,i)=>pin(i+1,[],[pad("",[])])) };
}

// Generic starter example shown on first load: no specific part,
// just enough to show every element (sets, shared pad, badges).
export const GENERIC_EXAMPLE = {
  part:"EXAMPLE", pkg:"SOP-8", marking:["EXAMPLE","SOP-8"], logo:"",
  spec:"Generic example — edit anything, or open an example above",
  pins:[
    pin(1,["IO"],[pad("PA0",[F("PA0","GPIO",null,0,0),F("ADC0","ADC",null,1,0),F("TX","USART",null,2,0)])]),
    pin(2,["IO"],[pad("PA1",[F("PA1","GPIO",null,0,0),F("OSCI","XTAL",null,1,0)])]),
    pin(3,["IO"],[pad("PA2",[F("PA2","GPIO",null,0,0),F("OSCO","XTAL",null,1,0)])]),
    pin(4,["P"],[pad("VDD",[F("VDD","Power",null,0,0)])],{note:"3.3V"}),
    pin(5,["G"],[pad("GND",[F("GND","Ground",null,0,0)])]),
    pin(6,["IO"],[pad("PB0",[F("PB0","GPIO",null,0,0),F("SDA","I2C",null,1,0),F("PWM0","PWM",null,2,0)])]),
    pin(7,["IO"],[pad("PB1",[F("PB1","GPIO",null,0,0),F("SCL","I2C",null,1,0),F("RX_","USART","r",2,0)])]),
    pin(8,["IO"],[pad("PB2",[F("PB2","GPIO",null,0,0),F("SWIO","Debug",null,1,0)])]),
  ],
};

// Rows model: a pin is a list of rows of blocks, like lines in a text
// editor. A block is a function {label,cat,kind} or a spacer {spacer:true}
// occupying one block slot. Old pad-based data converts: each pad line
// becomes a row, column gaps become spacers.

// Each part carries only the function sets it uses; the rest stay in the
// predefined library (DEFAULT_SETS) for the user to add when needed.
function usedSets(part) {
  const cats = new Set();
  JSON.stringify(part.pins, (k, v) => { if (k === "cat") cats.add(v); return v; });
  const ORDER = part.setsOrder || ["GPIO","Power","XTAL","ANT","USB","Timer","Debug","SPI","I2C","PWM","USART","ADC","LCD"];
  const sets = DEFAULT_SETS.filter(s => cats.has(s.name))
    .sort((a,b) => (ORDER.indexOf(a.name)+99*(ORDER.indexOf(a.name)<0)) -
                   (ORDER.indexOf(b.name)+99*(ORDER.indexOf(b.name)<0)));
  return sets.length ? structuredClone(sets)
    : structuredClone(DEFAULT_SETS.filter(s =>
        ["GPIO", "Power", "Ground", "Default"].includes(s.name)));
}
for (const part of [...CATALOGUE, GENERIC_EXAMPLE])
  if (!part.sets) part.sets = usedSets(part);

export function normalizeState(state) {
  for (const pin of state.pins || []) {
    if (pin.rows) continue;
    pin.rows = [];
    for (const pad of pin.pads || []) {
      const byLine = {};
      for (const f of pad.fns) (byLine[f.line || 0] ||= []).push(f);
      const keys = Object.keys(byLine).map(Number).sort((a,b) => a-b);
      if (!keys.length) { pin.rows.push([]); continue; }
      for (const k of keys) {
        const row = [];
        for (const f of byLine[k].sort((a,b) => (a.col||0)-(b.col||0))) {
          while (row.length < (f.col || 0)) row.push({ spacer:true });
          row.push({ label:f.label, cat:f.cat, kind:f.kind });
        }
        pin.rows.push(row);
      }
    }
    if (!pin.rows.length) pin.rows = [[]];
    delete pin.pads;
  }
  for (const pin of state.pins || []) {
    // legacy lead rows merge into the following function row:
    // badges lead the row, comment ends it
    for (let i = pin.rows.length - 1; i >= 0; i--) {
      if (!pin.rows[i].lead) continue;
      const [leadRow] = pin.rows.splice(i, 1);
      const target = pin.rows[i] || pin.rows[i - 1] || (pin.rows[0] = []);
      target.unshift(...leadRow.filter(b => b.badge));
      target.push(...leadRow.filter(b => b.comment));
    }
    if (pin.badges?.length || pin.note || pin.leadLine) {
      const target = pin.rows[Math.min(pin.leadLine || 0, pin.rows.length - 1)];
      target.unshift(...(pin.badges || []).map(label => ({ badge: label })));
      if (pin.note) target.push({ comment: pin.note });
      delete pin.badges; delete pin.note; delete pin.leadLine;
    }
    if (!pin.rows.length) pin.rows = [[]];
    // badge colour is defined by its function set, everywhere
    const badgeCat = { IO:"GPIO", A:"ADC", "5V":"Power", P:"Power", G:"Ground" };
    for (const row of pin.rows) for (const b of row)
      if (b.badge && !b.cat && badgeCat[b.badge]) b.cat = badgeCat[b.badge];
  }
  // CH592F column corrections for drafts saved before the audit
  if (state.part === "CH592F") for (const pin of state.pins || [])
    for (const row of pin.rows) {
      const fns = row.filter(b => b.label);
      const setCol = (label, col) => { const f = fns.find(b => b.label === label);
        if (f) f.col = col; };
      for (const f of fns) {
        if (/^(SEG|COM)/.test(f.label)) f.col = 6;
        if (/^AIN/.test(f.label)) f.col = 5;
      }
      setCol("RI_",5); setCol("DCD_",5);
      setCol("TXD0",3); setCol("RXD0",3); setCol("PWM9",4); setCol("PWM7",4);
      setCol("PWM5",2); setCol("PWM4",2);
      for (const f of fns) if (/^P[AB]\d+$/.test(f.label)) f.col = 0;
      setCol("ANT",0); setCol("VINTA",0); setCol("X32MO",0); setCol("X32MI",0);
      setCol("VDCID",0); setCol("VSW",0); setCol("VDCIA",0); setCol("GND",0);
      const rx = fns.find(b => b.label === "RXD1" && pin.n === 11);
      if (rx) { rx.label = "RXD1_"; rx.kind = "r"; }
    }
  // definition order is outward from the IC: A/5V first, IO second
  for (const pin of state.pins || []) for (const row of pin.rows) {
    const bi = row.findIndex(b => b.badge === "IO");
    if (bi >= 0 && row[bi + 1]?.badge) [row[bi], row[bi + 1]] = [row[bi + 1], row[bi]];
  }
  // badge spacers are real, visible blocks: pad short badge runs at the
  // front so every row shows its slots (user can drag them anywhere)
  const active = activePins(state);
  const reserve = Math.max(state.badgeReserve || 0, ...active.flatMap(p =>
    p.rows.map(r => r.filter(b => b.badge || b.badgeSpacer).length)));
  state.badgeReserve = reserve;
  for (const pin of active) for (const row of pin.rows) {
    // every row keeps the full badge reserve, even after deleting a badge
    let run = row.filter(b => b.badge || b.badgeSpacer).length;
    const firstCol = row.some(b => b.badge === "A" || b.badge === "5V") &&
                     !row.some(b => b.badge === "IO" || b.badge === "P");
    while (run++ < reserve)
      if (firstCol) row.splice(run - 1, 0, { badgeSpacer: true });
      else row.unshift({ badgeSpacer: true });
  }
  return state;
}
export const pinFns = pin => (pin.rows || []).flat().filter(b => !b.spacer);
