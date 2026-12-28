import { useMemo } from 'react';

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

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function buildQrMatrix(text) {
  const size = 25; // QR Version 2 (25x25), ECC Level L (34 data + 10 EC codewords)
  const raw = Array.from(new TextEncoder().encode(text)).slice(0, 32);

  // Mã hóa Byte mode
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(raw.length, 8);
  raw.forEach((b) => pushBits(b, 8));
  pushBits(0, 4);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataBytes.push(byte);
  }
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (dataBytes.length < 34) {
    dataBytes.push(pads[padIdx % 2]);
    padIdx++;
  }

  // Tính 10 byte sửa lỗi Reed-Solomon
  let gen = [1];
  for (let i = 0; i < 10; i++) {
    const next = new Array(gen.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], factor);
    }
    gen = next;
  }
  const msg = [...dataBytes, ...new Array(10).fill(0)];
  for (let i = 0; i < 34; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], coef);
    }
  }
  const allCodewords = [...dataBytes, ...msg.slice(34)];
  const streamBits = [];
  allCodewords.forEach((b) => pushBitsTo(streamBits, b, 8));
  for (let i = 0; i < 7; i++) streamBits.push(0);

  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const isDark =
          r >= 0 && r <= 6 && c >= 0 && c <= 6 &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        grid[rr][cc] = isDark ? 1 : 0;
        reserved[rr][cc] = true;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern tại (18, 18)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = 18 + r;
      const cc = 18 + c;
      grid[rr][cc] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0;
      reserved[rr][cc] = true;
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    reserved[6][i] = true;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
    reserved[i][6] = true;
  }

  // Dành vùng Format Info & Dark module
  for (let i = 0; i <= 8; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }
  grid[size - 8][8] = 1;
  reserved[size - 8][8] = true;

  // Đổ dữ liệu zig-zag + Mask 0
  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!reserved[r][c]) {
          const bit = bitIndex < streamBits.length ? streamBits[bitIndex++] : 0;
          grid[r][c] = (r + c) % 2 === 0 ? bit ^ 1 : bit;
        }
      }
    }
    upward = !upward;
  }

  // Format bits cho ECC L + Mask 0 (0x77C4)
  const fmt = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  for (let i = 0; i <= 5; i++) grid[8][i] = fmt[i];
  grid[8][7] = fmt[6];
  grid[8][8] = fmt[7];
  grid[7][8] = fmt[8];
  for (let i = 9; i < 15; i++) grid[14 - i][8] = fmt[i];
  for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = fmt[i];
  for (let i = 7; i < 15; i++) grid[8][size - 15 + i] = fmt[i];

  return grid;
}

function pushBitsTo(arr, val, len) {
  for (let i = len - 1; i >= 0; i--) arr.push((val >> i) & 1);
}

export default function QrCodeSvg({ value = 'DOFLORIST', size = 84 }) {
  const matrix = useMemo(() => buildQrMatrix(value), [value]);
  const dim = matrix.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${dim + 4} ${dim + 4}`}
      shapeRendering="crispEdges"
      className="bg-white border border-[#d6ccb9] rounded-md"
    >
      <rect x="-2" y="-2" width={dim + 4} height={dim + 4} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell === 1 ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#1f1e12" /> : null
        )
      )}
    </svg>
  );
}