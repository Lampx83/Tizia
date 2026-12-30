// ─────────────────────────────────────────────────────────────────────────
// Thư viện vẽ các cấu trúc vi học của bột dược liệu.
//
// Đây là HÌNH VẼ SƠ ĐỒ KHOA HỌC do máy dựng theo mô tả trong chuyên luận, không
// phải ảnh chụp tiêu bản. Mục tiêu là nét rõ, dễ phân biệt loại này với loại kia
// — đúng kiểu hình vẽ trong atlas dược liệu, chứ không cố giả ảnh thật.
//
// Mỗi hàm nhận hệ toạ độ ĐÃ dịch về tâm mảnh và ĐÃ xoay sẵn, với `r` là nửa kích
// thước mảnh tính bằng pixel. Nội dung học (tên, kích thước thật, mô tả) nằm ở
// public/js/scenarios/_data/pharm-kinh-hien-vi.js — file này chỉ lo hình học.
// ─────────────────────────────────────────────────────────────────────────

export type Reagent = 'nuoc' | 'cloral' | 'iod';

type C = CanvasRenderingContext2D;

const INK = '#263445';
const INK_SOFT = '#64748b';
const WALL = '#334155';

/** Các loại cấu trúc là hạt tinh bột — cloral hydrat hoà tan, iod nhuộm xanh tím. */
export const STARCH_KINDS = ['starch-simple', 'starch-compound', 'starch-gel'];
/** Mô mềm và bần bị dung dịch cloral hydrat làm trong, mờ hẳn đi. */
const CLEARED_KINDS = ['parenchyma', 'cork', 'pigment-cell'];

/** Độ mờ của một mảnh theo thuốc thử đang dùng (0 = tan hết, không còn thấy). */
export function reagentAlpha(kind: string, reagent: Reagent): number {
  if (reagent === 'cloral') {
    if (STARCH_KINDS.includes(kind)) return 0.22;
    if (CLEARED_KINDS.includes(kind)) return 0.3;
    return 1;
  }
  if (reagent === 'iod' && CLEARED_KINDS.includes(kind)) return 0.85;
  return 1;
}

function poly(c: C, pts: [number, number][], close = true) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}

function tube(c: C, w: number, h: number) {
  // Khung một đoạn mạch dẫn: hai thành song song, hai đầu cắt ngang.
  c.fillStyle = 'rgba(255,255,255,0.72)';
  c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = WALL;
  c.strokeRect(-w / 2, -h / 2, w, h);
}

// ── tinh thể ───────────────────────────────────────────────────────────────

function cluster(c: C, r: number, rnd: () => number) {
  // Cầu gai: khối nhiều mặt, rìa lởm chởm gai nhọn toả đều.
  const n = 13;
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rad = r * (i % 2 ? 0.58 + rnd() * 0.12 : 0.97);
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  poly(c, pts);
  c.fillStyle = 'rgba(226,232,240,0.86)';
  c.fill();
  c.strokeStyle = INK;
  c.stroke();
  // các mặt tinh thể bên trong
  c.strokeStyle = 'rgba(100,116,139,0.75)';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
    c.stroke();
  }
}

function prism(c: C, r: number) {
  // Hình khối: hai chóp úp nhau nhìn nghiêng thành lục giác dẹt, có cạnh sáng.
  poly(c, [
    [-r, 0], [-r * 0.45, -r * 0.62], [r * 0.45, -r * 0.62],
    [r, 0], [r * 0.45, r * 0.62], [-r * 0.45, r * 0.62],
  ]);
  c.fillStyle = 'rgba(241,245,249,0.92)';
  c.fill();
  c.strokeStyle = INK;
  c.stroke();
  c.strokeStyle = 'rgba(100,116,139,0.8)';
  c.beginPath();
  c.moveTo(-r * 0.45, -r * 0.62);
  c.lineTo(-r * 0.45, r * 0.62);
  c.moveTo(r * 0.45, -r * 0.62);
  c.lineTo(r * 0.45, r * 0.62);
  c.stroke();
}

function raphide(c: C, r: number, rnd: () => number) {
  // Hình kim: bó kim mảnh, dài ngắn không đều.
  c.strokeStyle = INK;
  for (let i = 0; i < 5; i++) {
    const off = (i - 2) * r * 0.16;
    const len = r * (0.55 + rnd() * 0.45);
    c.beginPath();
    c.moveTo(-len, off);
    c.lineTo(len, off + (rnd() - 0.5) * r * 0.1);
    c.stroke();
  }
}

function hesperidin(c: C, r: number) {
  // Tinh thể hesperidin hình quạt, vân toả tia từ gốc.
  c.beginPath();
  c.moveTo(0, r * 0.75);
  c.arc(0, r * 0.75, r * 1.25, -Math.PI * 0.82, -Math.PI * 0.18);
  c.closePath();
  c.fillStyle = 'rgba(253,230,138,0.6)';
  c.fill();
  c.strokeStyle = '#a16207';
  c.stroke();
  c.strokeStyle = 'rgba(161,98,7,0.6)';
  for (let i = 1; i < 7; i++) {
    const a = -Math.PI * 0.82 + (i / 7) * Math.PI * 0.64;
    c.beginPath();
    c.moveTo(0, r * 0.75);
    c.lineTo(Math.cos(a) * r * 1.2, r * 0.75 + Math.sin(a) * r * 1.2);
    c.stroke();
  }
}

// ── hạt tinh bột ───────────────────────────────────────────────────────────

function starchFill(c: C, reagent: Reagent) {
  c.fillStyle = reagent === 'iod' ? 'rgba(91,33,182,0.78)' : 'rgba(248,250,252,0.95)';
}

function starchSimple(c: C, r: number, rnd: () => number, reagent: Reagent, beaked: boolean) {
  const ry = beaked ? r * 0.62 : r * (0.82 + rnd() * 0.18);
  c.save();
  c.beginPath();
  if (beaked) {
    // hình trứng dài, một đầu thót lại thành mỏ nhọn
    c.moveTo(-r, 0);
    c.bezierCurveTo(-r * 0.6, -ry, r * 0.35, -ry, r * 0.95, -ry * 0.22);
    c.lineTo(r * 1.1, 0);
    c.lineTo(r * 0.95, ry * 0.22);
    c.bezierCurveTo(r * 0.35, ry, -r * 0.6, ry, -r, 0);
  } else {
    c.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
  }
  c.closePath();
  starchFill(c, reagent);
  c.fill();
  c.strokeStyle = reagent === 'iod' ? '#4c1d95' : INK;
  c.stroke();
  // vân đồng tâm quanh rốn
  const hx = beaked ? r * 0.62 : (rnd() - 0.5) * r * 0.5;
  c.strokeStyle = reagent === 'iod' ? 'rgba(237,233,254,0.75)' : 'rgba(100,116,139,0.55)';
  for (let i = 1; i <= 3; i++) {
    c.beginPath();
    c.ellipse(hx * (1 - i * 0.18), 0, r * (0.22 + i * 0.22), ry * (0.22 + i * 0.22), 0, 0, Math.PI * 2);
    c.stroke();
  }
  // rốn hạt
  c.strokeStyle = reagent === 'iod' ? '#ede9fe' : INK;
  c.lineWidth = Math.max(1, r * 0.08);
  c.beginPath();
  c.moveTo(hx - r * 0.12, -r * 0.1);
  c.lineTo(hx + r * 0.12, r * 0.1);
  c.moveTo(hx + r * 0.1, -r * 0.12);
  c.lineTo(hx - r * 0.1, r * 0.12);
  c.stroke();
  c.restore();
}

function starchCompound(c: C, r: number, rnd: () => number, reagent: Reagent) {
  const n = 3 + Math.floor(rnd() * 4);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  starchFill(c, reagent);
  c.fill();
  c.strokeStyle = reagent === 'iod' ? '#4c1d95' : INK;
  c.stroke();
  c.strokeStyle = reagent === 'iod' ? 'rgba(237,233,254,0.8)' : 'rgba(71,85,105,0.85)';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.42, 0, Math.PI * 2);
    c.stroke();
  }
}

function starchGel(c: C, r: number, rnd: () => number, reagent: Reagent) {
  // Khối hồ hoá: mảng xám trắng, mép nham nhở, KHÔNG còn vân đồng tâm hay rốn.
  const pts: [number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const rad = r * (0.7 + rnd() * 0.42);
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  poly(c, pts);
  c.fillStyle = reagent === 'iod' ? 'rgba(109,40,217,0.5)' : 'rgba(226,232,240,0.9)';
  c.fill();
  c.strokeStyle = INK_SOFT;
  c.stroke();
}

// ── mạch dẫn ───────────────────────────────────────────────────────────────

function vesselSpiral(c: C, r: number) {
  const w = r * 0.8, h = r * 2;
  c.save();
  tube(c, w, h);
  c.beginPath();
  c.rect(-w / 2, -h / 2, w, h);
  c.clip();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.2, r * 0.1);
  for (let y = -h / 2 - w; y < h / 2; y += r * 0.34) {
    c.beginPath();
    c.moveTo(-w / 2, y);
    c.lineTo(w / 2, y + w);
    c.stroke();
  }
  c.restore();
}

function vesselScalariform(c: C, r: number) {
  const w = r * 0.9, h = r * 2;
  c.save();
  tube(c, w, h);
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1, r * 0.07);
  for (let y = -h / 2 + r * 0.2; y < h / 2; y += r * 0.26) {
    c.beginPath();
    c.moveTo(-w / 2 + w * 0.12, y);
    c.lineTo(w / 2 - w * 0.12, y);
    c.stroke();
  }
  c.restore();
}

function vesselReticulate(c: C, r: number) {
  const w = r * 1.05, h = r * 2;
  c.save();
  tube(c, w, h);
  c.beginPath();
  c.rect(-w / 2, -h / 2, w, h);
  c.clip();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1, r * 0.07);
  const s = r * 0.32;
  for (let y = -h / 2; y < h / 2 + s; y += s) {
    for (let x = -w / 2; x < w / 2 + s; x += s) {
      c.beginPath();
      c.moveTo(x, y + s / 2);
      c.lineTo(x + s / 2, y);
      c.lineTo(x + s, y + s / 2);
      c.lineTo(x + s / 2, y + s);
      c.closePath();
      c.stroke();
    }
  }
  c.restore();
}

function vesselPitted(c: C, r: number) {
  const w = r * 1.1, h = r * 2;
  c.save();
  tube(c, w, h);
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1, r * 0.05);
  const d = r * 0.22;
  for (let y = -h / 2 + d * 1.4; y < h / 2 - d * 0.4; y += d * 2.1) {
    for (let x = -w / 2 + d * 1.3; x < w / 2 - d * 0.5; x += d * 2.2) {
      c.beginPath();
      c.arc(x, y, d, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(x, y, d * 0.42, 0, Math.PI * 2);
      c.fillStyle = 'rgba(51,65,85,0.75)';
      c.fill();
    }
  }
  c.restore();
}

function sieve(c: C, r: number) {
  const w = r * 1.1, h = r * 2;
  tube(c, w, h);
  // vách ngăn xếp nghiêng kiểu mái nhà, mang tấm rây kép
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.3, r * 0.09);
  c.beginPath();
  c.moveTo(-w / 2, -r * 0.1);
  c.lineTo(w / 2, -r * 0.6);
  c.moveTo(-w / 2, r * 0.6);
  c.lineTo(w / 2, r * 0.1);
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(37,52,69,0.7)';
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(i * w * 0.18, -r * 0.1 - i * r * 0.12);
    c.lineTo(i * w * 0.18, r * 0.12);
    c.stroke();
  }
}

// ── sợi, tế bào đá ─────────────────────────────────────────────────────────

function fibre(c: C, r: number) {
  // Sợi hình thoi dài, thành rất dày, lòng chỉ còn một khe hẹp.
  const w = r * 0.26, h = r * 2;
  c.beginPath();
  c.moveTo(0, -h / 2);
  c.bezierCurveTo(w, -h / 4, w, h / 4, 0, h / 2);
  c.bezierCurveTo(-w, h / 4, -w, -h / 4, 0, -h / 2);
  c.fillStyle = 'rgba(203,213,225,0.9)';
  c.fill();
  c.strokeStyle = INK;
  c.stroke();
  c.strokeStyle = 'rgba(37,52,69,0.9)';
  c.beginPath();
  c.moveTo(0, -h / 2 + h * 0.12);
  c.lineTo(0, h / 2 - h * 0.12);
  c.stroke();
}

function crystalFibre(c: C, r: number) {
  // Bó sợi + hai hàng tinh thể hình khối ôm hai bên = "sợi tinh thể".
  const w = r * 0.5, h = r * 2;
  c.fillStyle = 'rgba(254,249,195,0.75)';
  c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = INK;
  c.strokeRect(-w / 2, -h / 2, w, h);
  c.beginPath();
  c.moveTo(-w * 0.16, -h / 2);
  c.lineTo(-w * 0.16, h / 2);
  c.moveTo(w * 0.16, -h / 2);
  c.lineTo(w * 0.16, h / 2);
  c.stroke();
  const d = r * 0.17;
  for (let y = -h / 2 + d * 1.5; y < h / 2 - d; y += d * 2.5) {
    for (const sx of [-1, 1]) {
      c.save();
      c.translate(sx * (w / 2 + d * 1.1), y);
      prism(c, d);
      c.restore();
    }
  }
}

function stoneCell(c: C, r: number, rnd: () => number, branched: boolean) {
  const pts: [number, number][] = [];
  const n = branched ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rad = branched && i % 3 === 0 ? r * 1.25 : r * (0.76 + rnd() * 0.2);
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  poly(c, pts);
  c.fillStyle = 'rgba(226,232,240,0.95)';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(2, r * 0.22); // thành RẤT dày — nét riêng của tế bào đá
  c.stroke();
  c.lineWidth = 1;
  // vân lớp đồng tâm trên thành
  c.strokeStyle = 'rgba(100,116,139,0.6)';
  poly(c, pts.map(([x, y]) => [x * 0.68, y * 0.68] as [number, number]));
  c.stroke();
  // ống trao đổi xuyên thành
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
    c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
    c.stroke();
  }
  // lòng tế bào thu nhỏ
  c.beginPath();
  c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  c.fillStyle = 'rgba(148,163,184,0.5)';
  c.fill();
}

// ── tế bào mô, tế bào tiết ─────────────────────────────────────────────────

function oilCell(c: C, r: number) {
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(251,191,36,0.78)';
  c.fill();
  c.strokeStyle = '#b45309';
  c.stroke();
  c.beginPath();
  c.ellipse(-r * 0.28, -r * 0.24, r * 0.26, r * 0.18, -0.5, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fill();
}

function pigmentCell(c: C, r: number) {
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.52, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(161,98,7,0.62)';
  c.fill();
  c.strokeStyle = '#78350f';
  c.stroke();
}

function parenchyma(c: C, r: number, rnd: () => number) {
  // Mảng tế bào mô mềm thành mỏng, chỗ dày lên như chuỗi hạt.
  const s = r * 0.52;
  for (let gy = -1; gy <= 1; gy++) {
    for (let gx = -1; gx <= 1; gx++) {
      const cx = gx * s * 1.7 + (rnd() - 0.5) * s * 0.3;
      const cy = gy * s * 1.6 + (rnd() - 0.5) * s * 0.3;
      poly(c, [
        [cx - s, cy], [cx - s * 0.5, cy - s * 0.8], [cx + s * 0.5, cy - s * 0.8],
        [cx + s, cy], [cx + s * 0.5, cy + s * 0.8], [cx - s * 0.5, cy + s * 0.8],
      ]);
      c.fillStyle = 'rgba(248,250,252,0.6)';
      c.fill();
      c.strokeStyle = 'rgba(71,85,105,0.85)';
      c.stroke();
    }
  }
}

function cork(c: C, r: number) {
  // Bần nhìn từ trên xuống: lát đá đa giác đều, trong chứa khối nâu đỏ.
  const s = r * 0.5;
  for (let gy = -1; gy <= 1; gy++) {
    for (let gx = -1; gx <= 1; gx++) {
      const cx = gx * s * 1.8 + (gy % 2 ? s * 0.9 : 0);
      const cy = gy * s * 1.6;
      poly(c, [
        [cx - s, cy - s * 0.7], [cx + s, cy - s * 0.7],
        [cx + s, cy + s * 0.7], [cx - s, cy + s * 0.7],
      ]);
      c.fillStyle = 'rgba(180,83,9,0.3)';
      c.fill();
      c.strokeStyle = '#92400e';
      c.stroke();
    }
  }
}

function epidermisStoma(c: C, r: number) {
  // Mảnh biểu bì + một lỗ khí kiểu toả tròn: tế bào kèm xếp vòng quanh.
  const s = r * 0.46;
  c.strokeStyle = 'rgba(71,85,105,0.8)';
  c.fillStyle = 'rgba(248,250,252,0.55)';
  for (let gy = -1; gy <= 1; gy++) {
    for (let gx = -1; gx <= 1; gx++) {
      if (!gx && !gy) continue;
      poly(c, [
        [gx * s * 2 - s, gy * s * 1.8 - s * 0.8], [gx * s * 2 + s, gy * s * 1.8 - s * 0.8],
        [gx * s * 2 + s * 0.8, gy * s * 1.8 + s * 0.8], [gx * s * 2 - s * 0.8, gy * s * 1.8 + s * 0.8],
      ]);
      c.fill();
      c.stroke();
    }
  }
  // vòng tế bào kèm toả tròn
  const nk = 7;
  for (let i = 0; i < nk; i++) {
    const a0 = (i / nk) * Math.PI * 2, a1 = ((i + 1) / nk) * Math.PI * 2;
    c.beginPath();
    c.moveTo(Math.cos(a0) * r * 0.45, Math.sin(a0) * r * 0.45);
    c.lineTo(Math.cos(a0) * r * 0.92, Math.sin(a0) * r * 0.92);
    c.arc(0, 0, r * 0.92, a0, a1);
    c.lineTo(Math.cos(a1) * r * 0.45, Math.sin(a1) * r * 0.45);
    c.arc(0, 0, r * 0.45, a1, a0, true);
    c.fillStyle = 'rgba(226,232,240,0.7)';
    c.fill();
    c.strokeStyle = 'rgba(71,85,105,0.9)';
    c.stroke();
  }
  // hai tế bào hạt đậu và khe lỗ khí
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(sx * r * 0.17, 0, r * 0.16, r * 0.4, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(134,239,172,0.5)';
    c.fill();
    c.strokeStyle = INK;
    c.stroke();
  }
  c.beginPath();
  c.ellipse(0, 0, r * 0.05, r * 0.3, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(15,23,42,0.75)';
  c.fill();
}

// ── lông, hạt phấn ─────────────────────────────────────────────────────────

function hairCover(c: C, r: number) {
  // Lông che chở thành dày: hình nón dài, hai thành đậm, lòng hẹp dần về đỉnh.
  const h = r * 2, w = r * 0.34;
  c.beginPath();
  c.moveTo(-w, h / 2);
  c.quadraticCurveTo(-w * 0.5, 0, 0, -h / 2);
  c.quadraticCurveTo(w * 0.5, 0, w, h / 2);
  c.closePath();
  c.fillStyle = 'rgba(226,232,240,0.9)';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.8, r * 0.14);
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(100,116,139,0.8)';
  c.beginPath();
  c.moveTo(-w * 0.35, h / 2);
  c.quadraticCurveTo(0, 0, 0, -h * 0.34);
  c.moveTo(w * 0.35, h / 2);
  c.quadraticCurveTo(0, 0, 0, -h * 0.34);
  c.stroke();
}

function hairCoverThin(c: C, r: number, rnd: () => number) {
  // Lông thành mỏng: rất dài, cong queo, bề mặt lấm tấm mụn nhỏ.
  const h = r * 2.2;
  c.strokeStyle = INK;
  c.beginPath();
  c.moveTo(0, h / 2);
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    c.quadraticCurveTo((i % 2 ? 1 : -1) * r * 0.3, h / 2 - t * h + h * 0.08, 0, h / 2 - t * h);
  }
  c.stroke();
  c.fillStyle = 'rgba(71,85,105,0.65)';
  for (let i = 0; i < 12; i++) {
    c.beginPath();
    c.arc((rnd() - 0.5) * r * 0.45, (rnd() - 0.5) * h * 0.92, Math.max(0.8, r * 0.05), 0, Math.PI * 2);
    c.fill();
  }
}

function hairGland(c: C, r: number, conical: boolean) {
  // Lông tiết: cuống nhiều tế bào + đầu chia ô.
  const stalk = r * 1.1, hw = r * 0.68;
  c.strokeStyle = INK;
  c.fillStyle = 'rgba(226,232,240,0.85)';
  c.beginPath();
  c.rect(-r * 0.17, 0, r * 0.34, stalk);
  c.fill();
  c.stroke();
  for (let i = 1; i < 3; i++) {
    c.beginPath();
    c.moveTo(-r * 0.17, (stalk * i) / 3);
    c.lineTo(r * 0.17, (stalk * i) / 3);
    c.stroke();
  }
  c.beginPath();
  if (conical) {
    // đầu hình nón ngược, đỉnh bằng
    c.moveTo(-hw, -r * 0.62);
    c.lineTo(hw, -r * 0.62);
    c.lineTo(hw * 0.42, 0);
    c.lineTo(-hw * 0.42, 0);
    c.closePath();
  } else {
    c.ellipse(0, -r * 0.3, hw, r * 0.38, 0, 0, Math.PI * 2);
  }
  c.fillStyle = 'rgba(254,240,138,0.7)';
  c.fill();
  c.strokeStyle = INK;
  c.stroke();
  c.strokeStyle = 'rgba(71,85,105,0.85)';
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(i * hw * 0.38, -r * 0.62);
    c.lineTo(i * hw * 0.22, 0);
    c.stroke();
  }
  if (conical) {
    c.beginPath();
    c.moveTo(-hw * 0.78, -r * 0.31);
    c.lineTo(hw * 0.78, -r * 0.31);
    c.stroke();
  }
}

function pollen(c: C, r: number, rnd: () => number) {
  c.beginPath();
  c.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  c.fillStyle = 'rgba(250,204,21,0.72)';
  c.fill();
  c.strokeStyle = '#a16207';
  c.stroke();
  // gai ngắn và hạt lấm tấm trên màng ngoài
  c.strokeStyle = '#854d0e';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    c.lineTo(Math.cos(a) * r * (0.99 + rnd() * 0.08), Math.sin(a) * r * (0.99 + rnd() * 0.08));
    c.stroke();
  }
  c.fillStyle = 'rgba(133,77,14,0.5)';
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, rad = rnd() * r * 0.7;
    c.beginPath();
    c.arc(Math.cos(a) * rad, Math.sin(a) * rad, Math.max(0.8, r * 0.05), 0, Math.PI * 2);
    c.fill();
  }
  // 3 lỗ nảy mầm
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.17, 0, Math.PI * 2);
    c.fillStyle = 'rgba(120,53,15,0.55)';
    c.fill();
    c.strokeStyle = '#78350f';
    c.stroke();
  }
}

// ── bộ điều phối ───────────────────────────────────────────────────────────

/**
 * Vẽ một mảnh. Gọi khi hệ toạ độ đã dịch về tâm mảnh và xoay sẵn.
 * @param r nửa kích thước mảnh, pixel
 */
export function drawFeature(c: C, kind: string, r: number, rnd: () => number, reagent: Reagent) {
  c.lineWidth = Math.max(1, r * 0.055);
  c.lineJoin = 'round';
  switch (kind) {
    case 'cluster': return cluster(c, r, rnd);
    case 'prism': return prism(c, r);
    case 'raphide': return raphide(c, r, rnd);
    case 'hesperidin': return hesperidin(c, r);
    case 'starch-simple': return starchSimple(c, r, rnd, reagent, rnd() > 0.5);
    case 'starch-compound': return starchCompound(c, r, rnd, reagent);
    case 'starch-gel': return starchGel(c, r, rnd, reagent);
    case 'vessel-spiral': return vesselSpiral(c, r);
    case 'vessel-scalariform': return vesselScalariform(c, r);
    case 'vessel-reticulate': return vesselReticulate(c, r);
    case 'vessel-pitted': return vesselPitted(c, r);
    case 'sieve': return sieve(c, r);
    case 'fibre': return fibre(c, r);
    case 'crystal-fibre': return crystalFibre(c, r);
    case 'stone-cell': return stoneCell(c, r, rnd, rnd() > 0.55);
    case 'oil-cell': return oilCell(c, r);
    case 'pigment-cell': return pigmentCell(c, r);
    case 'parenchyma': return parenchyma(c, r, rnd);
    case 'cork': return cork(c, r);
    case 'epidermis-stoma': return epidermisStoma(c, r);
    case 'hair-cover': return hairCover(c, r);
    case 'hair-cover-thin': return hairCoverThin(c, r, rnd);
    case 'hair-gland': return hairGland(c, r, rnd() > 0.5);
    case 'pollen': return pollen(c, r, rnd);
    default: {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.strokeStyle = INK_SOFT;
      c.stroke();
    }
  }
}

/** Mảnh nào vẽ dạng ống dài thì cần khung bao dài hơn khi bắt chạm. */
export function aspectOf(kind: string): number {
  if (kind.startsWith('vessel-') || kind === 'sieve' || kind === 'fibre' || kind === 'crystal-fibre') return 2;
  if (kind.startsWith('hair-')) return 2.2;
  return 1;
}
