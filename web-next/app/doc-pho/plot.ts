// ─────────────────────────────────────────────────────────────────────────
// Vẽ phổ cho phòng "Đọc phổ".
//
// Ba loại phổ, ba hệ trục khác nhau:
//   · Hồng ngoại  — trục ngang là SỐ SÓNG giảm dần từ trái sang phải, trục dọc là
//                   độ truyền qua (%T), nên đỉnh hấp thụ chúc XUỐNG.
//   · Tử ngoại    — trục ngang là bước sóng tăng dần, trục dọc là độ hấp thụ, đỉnh
//                   hướng LÊN.
//   · Cộng hưởng từ — trục ngang là độ dịch chuyển hoá học giảm dần sang phải
//                   (TMS = 0 nằm sát mép phải), kèm đường tích phân.
//
// Toàn bộ số liệu phổ (vị trí đỉnh, khoảng tra bảng, λmax, δ) nằm ở DB —
// public/js/scenarios/_data/pharm-doc-pho.js. File này chỉ có hình học và công
// thức đường cong.
// ─────────────────────────────────────────────────────────────────────────

export const CW = 760;
export const CH = 400;
const M = { l: 54, r: 22, t: 18, b: 48 };
const X0 = M.l, X1 = CW - M.r, Y0 = M.t, Y1 = CH - M.b;

type C = CanvasRenderingContext2D;

export type IrPeak = {
  id: string;
  wn: number;
  band: string;
  range: [number, number];
  shape: 'sharp' | 'med' | 'broad' | 'veryBroad';
  depth: number;
};
export type IrRegion = { from: number; to: number; label: string; desc: string };
export type NmrSignal = {
  id: string;
  shift: number;
  h: number;
  mult: string;
  j: number;
  assign: string;
  why: string;
};
export type UvRow = {
  key: string;
  sub: string;
  name: string;
  e2: number;
  e2eps: number;
  b: number;
  beps: number;
  say: string;
};

// ── hồng ngoại ─────────────────────────────────────────────────────────────

const WN_HI = 4000, WN_LO = 400;
const HALF_WIDTH: Record<IrPeak['shape'], number> = {
  sharp: 13, med: 38, broad: 95, veryBroad: 240,
};
const BASELINE = 96;   // đường nền %T của một phổ sạch

export const irX = (wn: number) => X0 + ((WN_HI - wn) / (WN_HI - WN_LO)) * (X1 - X0);
export const irWn = (x: number) => WN_HI - ((x - X0) / (X1 - X0)) * (WN_HI - WN_LO);
const irY = (t: number) => Y1 - (t / 100) * (Y1 - Y0);

/** Độ truyền qua tại một số sóng: nền trừ đi tổng các đỉnh dạng Lorentz. */
export function transmittance(wn: number, peaks: IrPeak[]): number {
  let t = BASELINE;
  for (const p of peaks) {
    const hw = HALF_WIDTH[p.shape];
    const u = (wn - p.wn) / hw;
    t -= p.depth * 92 / (1 + u * u);
  }
  return Math.max(2, t);
}

function axes(c: C, xLabel: string, yLabel: string) {
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(X0, Y0);
  c.lineTo(X0, Y1);
  c.lineTo(X1, Y1);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.font = '12px TiziaIcon,system-ui';
  c.textAlign = 'center';
  c.fillText(xLabel, (X0 + X1) / 2, CH - 8);
  c.save();
  c.translate(14, (Y0 + Y1) / 2);
  c.rotate(-Math.PI / 2);
  c.fillText(yLabel, 0, 0);
  c.restore();
}

export function drawIR(c: C, o: {
  peaks: IrPeak[];
  regions: IrRegion[];
  showRegions: boolean;
  assigned: Record<string, string | null>;
  verdict: Record<string, boolean>;
  bandLabel: (key: string) => string;
  selected: string | null;
  hoverX: number | null;
}) {
  c.clearRect(0, 0, CW, CH);
  c.fillStyle = '#071019';
  c.fillRect(0, 0, CW, CH);

  // vùng phổ
  if (o.showRegions) {
    const tints = ['rgba(34,211,238,0.10)', 'rgba(167,139,250,0.10)', 'rgba(251,191,36,0.10)', 'rgba(248,113,113,0.08)'];
    o.regions.forEach((r, i) => {
      const xa = irX(Math.max(r.from, WN_LO)), xb = irX(Math.min(r.to, WN_HI));
      c.fillStyle = tints[i % tints.length];
      c.fillRect(Math.min(xa, xb), Y0, Math.abs(xb - xa), Y1 - Y0);
      c.fillStyle = 'rgba(226,232,240,0.6)';
      c.font = 'bold 10.5px TiziaIcon,system-ui';
      c.textAlign = 'center';
      c.fillText(r.label, (xa + xb) / 2, Y0 + 13);
    });
  }

  // lưới + vạch trục
  c.font = '10px TiziaIcon,system-ui';
  c.textAlign = 'center';
  for (let wn = 4000; wn >= 400; wn -= 400) {
    const x = irX(wn);
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.beginPath();
    c.moveTo(x, Y0);
    c.lineTo(x, Y1);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillText(String(wn), x, Y1 + 15);
  }
  c.textAlign = 'right';
  for (let t = 0; t <= 100; t += 25) {
    const y = irY(t);
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.beginPath();
    c.moveTo(X0, y);
    c.lineTo(X1, y);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillText(String(t), X0 - 6, y + 3);
  }
  axes(c, 'Số sóng (cm⁻¹) — giảm dần sang phải', 'Độ truyền qua (%T)');

  // đường phổ
  c.strokeStyle = '#22d3ee';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = X0; x <= X1; x += 1) {
    const y = irY(transmittance(irWn(x), o.peaks));
    if (x === X0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // mốc từng đỉnh
  for (const p of o.peaks) {
    const x = irX(p.wn);
    const y = irY(transmittance(p.wn, o.peaks));
    const done = !!o.assigned[p.id];
    const right = o.verdict[p.id];
    const colour = !done ? '#f8fafc' : right ? '#34d399' : '#f87171';
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x, y - 7);
    c.lineTo(x - 5, y - 16);
    c.lineTo(x + 5, y - 16);
    c.closePath();
    c.fill();
    if (p.id === o.selected) {
      c.strokeStyle = colour;
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.beginPath();
      c.moveTo(x, Y0);
      c.lineTo(x, Y1);
      c.stroke();
      c.setLineDash([]);
    }
    if (done) {
      c.fillStyle = colour;
      c.font = 'bold 9.5px TiziaIcon,system-ui';
      c.textAlign = x > X1 - 90 ? 'right' : 'left';
      c.fillText(o.bandLabel(o.assigned[p.id]!), x + (x > X1 - 90 ? -6 : 6), y - 20);
    }
  }

  // con trỏ rê chuột / chạm
  if (o.hoverX != null && o.hoverX >= X0 && o.hoverX <= X1) {
    const wn = irWn(o.hoverX);
    const t = transmittance(wn, o.peaks);
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(o.hoverX, Y0);
    c.lineTo(o.hoverX, Y1);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(o.hoverX, irY(t), 4, 0, Math.PI * 2);
    c.fill();
    const txt = `${Math.round(wn)} cm⁻¹ · ${t.toFixed(0)} %T`;
    c.font = 'bold 12px TiziaIcon,system-ui';
    const w = c.measureText(txt).width + 16;
    const bx = Math.min(Math.max(o.hoverX - w / 2, X0), X1 - w);
    c.fillStyle = 'rgba(2,6,23,0.9)';
    c.fillRect(bx, Y0 + 24, w, 22);
    c.strokeStyle = '#22d3ee';
    c.strokeRect(bx, Y0 + 24, w, 22);
    c.fillStyle = '#e0f2fe';
    c.textAlign = 'left';
    c.fillText(txt, bx + 8, Y0 + 39);
  }
}

/** Đỉnh gần vị trí bấm nhất (trả về id), trong phạm vi 18 px. */
export function peakAt(x: number, peaks: IrPeak[]): string | null {
  // Ngưỡng rộng tay một chút: trên điện thoại canvas co lại gần một nửa.
  let best: string | null = null, bestD = 26;
  for (const p of peaks) {
    const d = Math.abs(irX(p.wn) - x);
    if (d < bestD) { best = p.id; bestD = d; }
  }
  return best;
}

// ── cộng hưởng từ hạt nhân proton ──────────────────────────────────────────

const PPM_MAX = 10;
/** Khoảng cách giữa các vạch trong một bội vạch, PHÓNG TO cho dễ nhìn. */
const SPLIT_PPM = 0.055;
export const LINES_OF: Record<string, number> = { s: 1, d: 2, t: 3, q: 4, quint: 5, sext: 6, sept: 7 };
export const MULT_VI: Record<string, string> = {
  s: 'đơn vạch (singlet)',
  d: 'hai vạch (doublet)',
  t: 'ba vạch (triplet)',
  q: 'bốn vạch (quartet)',
  quint: 'năm vạch (quintet)',
  sext: 'sáu vạch (sextet)',
  sept: 'bảy vạch (septet)',
};

export const nmrX = (d: number) => X0 + ((PPM_MAX - d) / PPM_MAX) * (X1 - X0);
export const nmrPpm = (x: number) => PPM_MAX - ((x - X0) / (X1 - X0)) * PPM_MAX;

function binomial(n: number): number[] {
  const row = [1];
  for (let i = 1; i <= n; i++) row.push((row[i - 1] * (n - i + 1)) / i);
  return row;
}

export function drawNMR(c: C, o: { signals: NmrSignal[]; totalH: number; selected: string | null; showIntegral: boolean }) {
  c.clearRect(0, 0, CW, CH);
  c.fillStyle = '#071019';
  c.fillRect(0, 0, CW, CH);

  c.font = '10px TiziaIcon,system-ui';
  c.textAlign = 'center';
  for (let d = 0; d <= PPM_MAX; d += 1) {
    const x = nmrX(d);
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.beginPath();
    c.moveTo(x, Y0);
    c.lineTo(x, Y1);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillText(String(d), x, Y1 + 15);
  }
  axes(c, 'Độ dịch chuyển hoá học δ (ppm) — giảm dần sang phải, TMS = 0', 'Cường độ');

  // đường tích phân: bậc thang cộng dồn từ trái sang phải
  if (o.showIntegral) {
    // Bậc thang đi LÊN từ trái sang phải: mỗi bậc cao bằng số proton của tín hiệu.
    const sorted = [...o.signals].sort((a, b) => b.shift - a.shift);
    const foot = Y1 - 34, rise = Y1 - Y0 - 80;
    const yOf = (acc: number) => foot - (acc / o.totalH) * rise;
    let acc = 0;
    c.strokeStyle = 'rgba(251,191,36,0.85)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(X0, foot);
    for (const sg of sorted) {
      const x = nmrX(sg.shift);
      c.lineTo(x - 14, yOf(acc));
      acc += sg.h;
      c.lineTo(x + 14, yOf(acc));
    }
    c.lineTo(X1, yOf(acc));
    c.stroke();
    // nhãn số proton của từng bậc
    acc = 0;
    c.fillStyle = 'rgba(251,191,36,0.95)';
    c.font = 'bold 10.5px TiziaIcon,system-ui';
    c.textAlign = 'left';
    for (const sg of sorted) {
      const x = nmrX(sg.shift);
      c.fillText(`${sg.h}H`, x + 17, (yOf(acc) + yOf(acc + sg.h)) / 2 + 4);
      acc += sg.h;
    }
    c.fillText('đường tích phân', X0 + 6, foot - 8);
  }

  // TMS
  c.strokeStyle = 'rgba(148,163,184,0.8)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(nmrX(0), Y1);
  c.lineTo(nmrX(0), Y1 - 42);
  c.stroke();
  c.fillStyle = 'rgba(148,163,184,0.85)';
  c.font = '10px TiziaIcon,system-ui';
  c.textAlign = 'center';
  c.fillText('TMS', nmrX(0), Y1 - 48);

  // từng tín hiệu
  const maxH = Math.max(...o.signals.map((sg) => sg.h));
  for (const sg of o.signals) {
    const n = LINES_OF[sg.mult] || 1;
    const w = binomial(n - 1);
    const wMax = Math.max(...w);
    const tall = ((sg.h / maxH) * 0.72 + 0.2) * (Y1 - Y0 - 60);
    const on = sg.id === o.selected;
    c.strokeStyle = on ? '#fbbf24' : '#22d3ee';
    c.lineWidth = on ? 3 : 2.2;
    for (let i = 0; i < n; i++) {
      const d = sg.shift + (i - (n - 1) / 2) * SPLIT_PPM;
      const x = nmrX(d);
      const hgt = tall * (w[i] / wMax);
      c.beginPath();
      c.moveTo(x, Y1);
      c.lineTo(x, Y1 - hgt);
      c.stroke();
    }
    c.fillStyle = on ? '#fde68a' : 'rgba(226,232,240,0.85)';
    c.font = 'bold 11px TiziaIcon,system-ui';
    c.textAlign = 'center';
    c.fillText(sg.shift.toFixed(2).replace('.', ','), nmrX(sg.shift), Y1 - tall - 16);
    c.fillStyle = on ? '#fbbf24' : 'rgba(148,163,184,0.9)';
    c.font = '10px TiziaIcon,system-ui';
    c.fillText(`${sg.h}H · ${sg.mult}`, nmrX(sg.shift), Y1 - tall - 4);
  }
}

export function signalAt(x: number, signals: NmrSignal[]): string | null {
  let best: string | null = null, bestD = 26;
  for (const sg of signals) {
    const d = Math.abs(nmrX(sg.shift) - x);
    if (d < bestD) { best = sg.id; bestD = d; }
  }
  return best;
}

// ── tử ngoại – khả kiến ────────────────────────────────────────────────────

const NM_LO = 180, NM_HI = 400;
export const uvX = (nm: number) => X0 + ((nm - NM_LO) / (NM_HI - NM_LO)) * (X1 - X0);
const uvY = (a: number) => Y1 - a * (Y1 - Y0 - 30);

/** Chiều cao quy ước của một dải: lấy theo log của hệ số hấp thụ mol. */
const hOf = (eps: number) => Math.max(0.06, Math.log10(Math.max(eps, 2)) / 4.2);

function uvCurve(nm: number, row: UvRow): number {
  const g = (mu: number, sd: number, h: number) => h * Math.exp(-((nm - mu) ** 2) / (2 * sd * sd));
  return g(row.e2, 17, hOf(row.e2eps)) + g(row.b, 26, hOf(row.beps));
}

export function drawUV(c: C, o: { row: UvRow; ref: UvRow | null }) {
  c.clearRect(0, 0, CW, CH);
  c.fillStyle = '#071019';
  c.fillRect(0, 0, CW, CH);

  c.font = '10px TiziaIcon,system-ui';
  c.textAlign = 'center';
  for (let nm = NM_LO; nm <= NM_HI; nm += 20) {
    const x = uvX(nm);
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.beginPath();
    c.moveTo(x, Y0);
    c.lineTo(x, Y1);
    c.stroke();
    if (nm % 40 === 0) {
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.fillText(String(nm), x, Y1 + 15);
    }
  }
  // ranh giới vùng tử ngoại / khả kiến
  const xv = uvX(380);
  c.strokeStyle = 'rgba(167,139,250,0.6)';
  c.setLineDash([5, 4]);
  c.beginPath();
  c.moveTo(xv, Y0);
  c.lineTo(xv, Y1);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = 'rgba(167,139,250,0.75)';
  c.font = 'bold 10px TiziaIcon,system-ui';
  c.textAlign = 'right';
  c.fillText('380 nm — bắt đầu vùng khả kiến →', xv - 6, Y0 + 14);

  axes(c, 'Bước sóng λ (nm)', 'Độ hấp thụ (quy ước theo log ε)');

  // phổ benzen làm mốc so sánh
  if (o.ref && o.ref.key !== o.row.key) {
    c.strokeStyle = 'rgba(148,163,184,0.75)';
    c.lineWidth = 1.6;
    c.setLineDash([6, 4]);
    c.beginPath();
    for (let x = X0; x <= X1; x += 2) {
      const nm = NM_LO + ((x - X0) / (X1 - X0)) * (NM_HI - NM_LO);
      const y = uvY(uvCurve(nm, o.ref));
      if (x === X0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(148,163,184,0.85)';
    c.font = '10.5px TiziaIcon,system-ui';
    c.textAlign = 'left';
    c.fillText('— — benzen (mốc so sánh)', X0 + 8, Y0 + 32);
  }

  // phổ của chất đang chọn
  c.strokeStyle = '#22d3ee';
  c.lineWidth = 2.4;
  c.beginPath();
  for (let x = X0; x <= X1; x += 1) {
    const nm = NM_LO + ((x - X0) / (X1 - X0)) * (NM_HI - NM_LO);
    const y = uvY(uvCurve(nm, o.row));
    if (x === X0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // mốc λmax
  const marks: { nm: number; eps: number; tag: string }[] = [
    { nm: o.row.e2, eps: o.row.e2eps, tag: 'dải E2' },
    { nm: o.row.b, eps: o.row.beps, tag: 'dải B' },
  ];
  for (const mk of marks) {
    const x = uvX(mk.nm), y = uvY(uvCurve(mk.nm, o.row));
    c.strokeStyle = 'rgba(34,211,238,0.5)';
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, Y1);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#22d3ee';
    c.beginPath();
    c.arc(x, y, 4, 0, Math.PI * 2);
    c.fill();
    const txt = `${mk.tag}: λmax ${String(mk.nm).replace('.', ',')} nm · ε ${mk.eps.toLocaleString('vi-VN')}`;
    c.font = 'bold 11px TiziaIcon,system-ui';
    c.fillStyle = '#e0f2fe';
    c.textAlign = x > X1 - 170 ? 'right' : 'left';
    c.fillText(txt, x + (x > X1 - 170 ? -8 : 8), y - 9);
  }
}
