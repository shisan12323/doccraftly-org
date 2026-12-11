// Pure TypeScript EPC069-12 GiroCode (SEPA QR) builder + ISO/IEC 18004 QR SVG encoder
// Zero external dependencies — produces real, scannable QR codes for EU/German banking apps.

export interface GiroCodeParams {
  beneficiaryName: string;
  iban: string;
  bic?: string;
  amountEur: number;
  remittanceText: string;
}

export function buildEpcGiroCodePayload(params: GiroCodeParams): string {
  const name = (params.beneficiaryName || "Beneficiary").trim().slice(0, 70);
  const iban = (params.iban || "").replace(/\s+/g, "").toUpperCase().slice(0, 34);
  const bic = (params.bic || "").replace(/\s+/g, "").toUpperCase().slice(0, 11);
  const amount = Math.max(0.01, Math.round((params.amountEur || 0) * 100) / 100).toFixed(2);
  const ref = (params.remittanceText || "").trim().slice(0, 140);

  return [
    "BCD",
    "002",
    "1",
    "SCT",
    bic,
    name,
    iban,
    `EUR${amount}`,
    "",
    "",
    ref,
  ].join("\n");
}

// --- Minimal ISO/IEC 18004 QR Code Generator (Byte mode, EC Level M, Versions 1..10) ---

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: [number, number][]; // [count, dataWordsPerBlock]
  align: number[];
}

// EC Level M specs for Versions 1..15 (supports up to 412 bytes — covers GiroCode, Swiss QR-Bill & ZATCA TLV)
const QR_SPECS_M: QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
  { version: 2, size: 25, dataCodewords: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { version: 6, size: 41, dataCodewords: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { version: 7, size: 45, dataCodewords: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  { version: 9, size: 53, dataCodewords: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  { version: 10, size: 57, dataCodewords: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
  { version: 11, size: 61, dataCodewords: 254, ecPerBlock: 30, blocks: [[1, 50], [4, 51]], align: [6, 30, 54] },
  { version: 12, size: 65, dataCodewords: 290, ecPerBlock: 22, blocks: [[6, 36], [2, 37]], align: [6, 32, 58] },
  { version: 13, size: 69, dataCodewords: 334, ecPerBlock: 22, blocks: [[8, 37], [1, 38]], align: [6, 34, 62] },
  { version: 14, size: 73, dataCodewords: 365, ecPerBlock: 24, blocks: [[4, 40], [5, 41]], align: [6, 26, 46, 66] },
  { version: 15, size: 77, dataCodewords: 415, ecPerBlock: 24, blocks: [[5, 41], [5, 42]], align: [6, 26, 48, 70] },
];

function selectVersion(byteLen: number): QrVersionSpec {
  for (const spec of QR_SPECS_M) {
    const countBits = spec.version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + byteLen * 8;
    if (neededBits <= spec.dataCodewords * 8) return spec;
  }
  return QR_SPECS_M[QR_SPECS_M.length - 1];
}

function encodeCodewords(payloadBytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Mode indicator 0100 (Byte)
  pushBits(0b0100, 4);
  const countBits = spec.version <= 9 ? 8 : 16;
  const maxBytes = Math.floor((spec.dataCodewords * 8 - 4 - countBits) / 8);
  const slice = payloadBytes.slice(0, maxBytes);
  pushBits(slice.length, countBits);
  for (const b of slice) pushBits(b, 8);

  // Terminator
  const totalBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, totalBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(spec.dataCodewords);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dataWords[idx++] = v;
  }
  let padByte = 0xec;
  while (idx < spec.dataCodewords) {
    dataWords[idx++] = padByte;
    padByte = padByte === 0xec ? 0x11 : 0xec;
  }

  // Split into RS blocks
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [count, len] of spec.blocks) {
    for (let c = 0; c < count; c++) {
      const blk = dataWords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEcc(blk, spec.ecPerBlock));
    }
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      interleaved.push(blk[i]);
    }
  }
  return new Uint8Array(interleaved);
}

// Precomputed 15-bit format strings for EC Level M (00) with masks 0..7
const FORMAT_STRINGS_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// Precomputed 18-bit BCH(18,6) version info strings for Versions 7..15
const VERSION_STRINGS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
  11: 0x0bbf6,
  12: 0x0c762,
  13: 0x0d847,
  14: 0x0e60d,
  15: 0x0f928,
};

export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = selectVersion(bytes.length);
  const size = spec.size;
  const codewords = encodeCodewords(bytes, spec);

  // -1 = unset, 0 = light, 1 = dark; isFunc marks function modules
  const grid: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = dark ? 1 : 0;
    isFunc[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCore));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns (skip ONLY centers overlapping the three Finder corners — NEVER skip row 6 / col 6 timing coordinates!)
  for (const rCenter of spec.align) {
    for (const cCenter of spec.align) {
      const overlapsFinder =
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(rCenter + dr, cCenter + dc, dark);
        }
      }
    }
  }

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  // Dark module
  setFunc(size - 8, 8, true);

  // Version info for >= 7
  if (spec.version >= 7 && VERSION_STRINGS[spec.version]) {
    const vBits = VERSION_STRINGS[spec.version];
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[row][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          // Apply Mask 0: (row + c) % 2 === 0
          const masked = (row + c) % 2 === 0 ? bit ^ 1 : bit;
          grid[row][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Write format string for EC Level M, Mask 0
  const fmt = FORMAT_STRINGS_M[0];
  for (let i = 0; i < 6; i++) setFunc(8, i, ((fmt >>> (14 - i)) & 1) === 1);
  setFunc(8, 7, ((fmt >>> 8) & 1) === 1);
  setFunc(8, 8, ((fmt >>> 7) & 1) === 1);
  setFunc(7, 8, ((fmt >>> 6) & 1) === 1);
  for (let i = 0; i < 6; i++) setFunc(5 - i, 8, ((fmt >>> (5 - i)) & 1) === 1);

  // Top-right horizontal copy: bits 0..7 from right edge inward
  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, ((fmt >>> i) & 1) === 1);
  // Bottom-left vertical copy: bits 14..8 from bottom edge upward (ISO/IEC 18004 Fig. 25)
  for (let i = 0; i < 7; i++) setFunc(size - 1 - i, 8, ((fmt >>> (14 - i)) & 1) === 1);

  return grid.map((row) => row.map((v) => v === 1));
}

export function renderGiroCodeSvg(params: GiroCodeParams, pixelSize = 160): {
  payload: string;
  svg: string;
  matrix: boolean[][];
} {
  const payload = buildEpcGiroCodePayload(params);
  const matrix = encodeQrMatrix(payload);
  const count = matrix.length;
  const quiet = 4;
  const total = count + quiet * 2;
  const rects: string[] = [];

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#0f172a"/>`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="EPC GiroCode SEPA QR"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects.join("")}</svg>`;
  return { payload, svg, matrix };
}

/** Official SIX Swiss QR-Bill (ISO 20022 SPC v0200) payload builder */
export interface SwissQrBillParams {
  iban: string;
  creditorName: string;
  creditorStreet: string;
  creditorPostal: string;
  creditorCity: string;
  creditorCountry?: string;
  amount: number;
  currency: "CHF" | "EUR";
  debtorName?: string;
  debtorPostal?: string;
  debtorCity?: string;
  reference?: string;
  unstructuredMessage?: string;
}

export function buildSwissQrBillPayload(p: SwissQrBillParams): string {
  const cleanIban = (p.iban || "CH9300762011623852957").replace(/\s+/g, "").toUpperCase().slice(0, 21);
  const amt = Number.isFinite(p.amount) && p.amount > 0 ? p.amount.toFixed(2) : "";
  const cur = p.currency === "EUR" ? "EUR" : "CHF";
  const ref = (p.reference || "").trim().slice(0, 27);
  const refType = /^\d{27}$/.test(ref) ? "QRR" : ref.startsWith("RF") ? "SCOR" : "NON";
  return [
    "SPC",
    "0200",
    "1",
    cleanIban,
    "S",
    (p.creditorName || "Creditor AG").trim().slice(0, 70),
    (p.creditorStreet || "").trim().slice(0, 70),
    "",
    (p.creditorPostal || "8001").trim().slice(0, 16),
    (p.creditorCity || "Zuerich").trim().slice(0, 35),
    (p.creditorCountry || "CH").toUpperCase().slice(0, 2),
    "", "", "", "", "", "", "",
    amt,
    cur,
    p.debtorName ? "S" : "",
    (p.debtorName || "").trim().slice(0, 70),
    "",
    "",
    (p.debtorPostal || "").trim().slice(0, 16),
    (p.debtorCity || "").trim().slice(0, 35),
    p.debtorName ? "CH" : "",
    refType,
    refType === "NON" ? "" : ref,
    (p.unstructuredMessage || "").trim().slice(0, 140),
    "EPD",
  ].join("\n");
}

export function renderSwissQrBillSvg(params: SwissQrBillParams, pixelSize = 180): {
  payload: string;
  svg: string;
} {
  const payload = buildSwissQrBillPayload(params);
  const matrix = encodeQrMatrix(payload);
  const count = matrix.length;
  const quiet = 4;
  const total = count + quiet * 2;
  const rects: string[] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#000000"/>`);
      }
    }
  }
  // Official SIX Swiss Cross center overlay (~14% of QR width, safe under EC Level M)
  const mid = total / 2;
  const box = Math.max(6, Math.round(count * 0.14));
  const half = box / 2;
  const cross = [
    `<rect x="${mid - half - 1}" y="${mid - half - 1}" width="${box + 2}" height="${box + 2}" fill="#ffffff"/>`,
    `<rect x="${mid - half}" y="${mid - half}" width="${box}" height="${box}" fill="#000000"/>`,
    `<rect x="${mid - half * 0.62}" y="${mid - half * 0.22}" width="${box * 0.62}" height="${box * 0.22}" fill="#ffffff"/>`,
    `<rect x="${mid - half * 0.22}" y="${mid - half * 0.62}" width="${box * 0.22}" height="${box * 0.62}" fill="#ffffff"/>`,
  ].join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="Swiss QR-Bill ISO 20022"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects.join("")}${cross}</svg>`;
  return { payload, svg };
}

/** Official Saudi ZATCA Fatoora Phase 1/2 TLV Base64 QR encoder (Tags 1..5) */
export interface ZatcaQrParams {
  sellerName: string;
  vatNumber: string; // 15-digit Saudi VAT number (3xxxxxxxxxxxxx3)
  timestampIso: string;
  invoiceTotal: number;
  vatTotal: number;
}

export function buildZatcaTlvBase64(p: ZatcaQrParams): string {
  const enc = new TextEncoder();
  const fields: [number, string][] = [
    [1, (p.sellerName || "Seller Co.").trim()],
    [2, (p.vatNumber || "300000000000003").replace(/[^0-9]/g, "").slice(0, 15)],
    [3, p.timestampIso || new Date().toISOString()],
    [4, (Number.isFinite(p.invoiceTotal) ? p.invoiceTotal : 0).toFixed(2)],
    [5, (Number.isFinite(p.vatTotal) ? p.vatTotal : 0).toFixed(2)],
  ];
  const chunks: number[] = [];
  for (const [tag, val] of fields) {
    const bytes = enc.encode(val);
    const len = Math.min(255, bytes.length);
    chunks.push(tag, len);
    for (let i = 0; i < len; i++) chunks.push(bytes[i]);
  }
  let bin = "";
  for (let i = 0; i < chunks.length; i++) bin += String.fromCharCode(chunks[i]);
  return btoa(bin);
}

export function renderZatcaQrSvg(params: ZatcaQrParams, pixelSize = 180): {
  tlvBase64: string;
  svg: string;
} {
  const tlvBase64 = buildZatcaTlvBase64(params);
  const matrix = encodeQrMatrix(tlvBase64);
  const count = matrix.length;
  const quiet = 4;
  const total = count + quiet * 2;
  const rects: string[] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#064e3b"/>`);
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="Saudi ZATCA Fatoora TLV QR Code"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects.join("")}</svg>`;
  return { tlvBase64, svg };
}
