'use client';

// ─────────────────────────────────────────────────────────────────────────
// Phòng mô phỏng: NGHIÊN CỨU ĐỘ ỔN ĐỊNH VÀ TUỔI THỌ THUỐC
// Toà Xưởng Bào chế – GMP, trường Dược.
//
// Đặt mẫu vào buồng vi khí hậu ở từng chế độ bảo quản, tua thời gian, xem hàm
// lượng giảm và tạp chất phân huỷ tăng, rồi suy tuổi thọ bằng cận dưới khoảng
// tin cậy 95 % một phía của đường hồi quy.
//
// Nội dung học (chế độ bảo quản, lịch lấy mẫu, hồ sơ chế phẩm, bao bì, câu
// ghi nhãn, quy tắc, đề luyện tập) nằm ở DB — collection 'pharm-do-on-dinh',
// nguồn seed là public/js/scenarios/_data/pharm-do-on-dinh.js. Ở file này chỉ
// có động học phân huỷ, phương trình Arrhenius, hồi quy và phần vẽ.
// ─────────────────────────────────────────────────────────────────────────

import * as React from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast,
} from '@/components/sim/SimShell';
import { fetchContent, fmt, gauss, markSpaceDone, round, rngOf, submitAttempt } from '@/lib/sim';
import s from './do-on-dinh.module.css';

const ALIAS = 'do-on-dinh';
const COLLECTION = 'pharm-do-on-dinh';

// ── Kiểu dữ liệu nội dung ───────────────────────────────────────────────
type DieuKien = {
  id: string; kind: 'dieu-kien'; nhom: 'asean' | 'ich'; ma: 'dai-han' | 'trung-gian' | 'cap-toc';
  ten: string; nhietDoC: number; nhietDoDungSaiC: number; rh: number; rhDungSai: number;
  thangToiThieu: number; lichLayMauThang: number[]; ghiChu: string; nguon: string;
};
type BaoBi = {
  id: string; kind: 'bao-bi'; ten: string; thamHoiNuoc: string;
  heSoAm: number; heSoSang: number; ghiChu: string;
};
type ChePham = {
  id: string; kind: 'che-pham'; maLo: string; ten: string; hoatChat: string;
  hamLuongNhanMg: number; hamLuongBanDau: number; specDuoi: number; specTren: number;
  tapChatGioiHan: number;
  moPhong: { kRef30: number; EaKjMol: number; nhayAm: number; nhayAnhSang: number; nhieuSd: number };
  ghiChu: string;
};
type Nhan = { id: string; kind: 'nhan'; text: string; hop: string[]; ghiChu: string };
type QuyTac = {
  id: string; kind: 'quy-tac'; ten: string; buoc: string[];
  ngoaiSuy?: { coPhanTichThongKe: { heSo: number; toiDaThangVuot: number }; khongPhanTichThongKe: { heSo: number; toiDaThangVuot: number } };
  nguon: string;
};
type BaiLuyen = {
  id: string; kind: 'bai-luyen'; chePhamId: string; baoBiId: string; de: string;
  thangCoSoLieu: number; nhanDungId: string;
};
type Item = DieuKien | BaoBi | ChePham | Nhan | QuyTac | BaiLuyen | { id: string; kind: string };

// Bộ dự phòng tối thiểu khi DB chưa seed.
const DU_PHONG: Item[] = [
  {
    id: 'dk-asean-dai-han', kind: 'dieu-kien', nhom: 'asean', ma: 'dai-han',
    ten: 'Dài hạn (ASEAN, vùng khí hậu IVb)', nhietDoC: 30, nhietDoDungSaiC: 2, rh: 75, rhDungSai: 5,
    thangToiThieu: 12, lichLayMauThang: [0, 3, 6, 9, 12, 18, 24, 36],
    ghiChu: 'Điều kiện chung cho thử dài hạn trong khu vực ASEAN.',
    nguon: 'Hướng dẫn nghiên cứu độ ổn định của ASEAN (ACTD)',
  } as DieuKien,
  {
    id: 'dk-asean-cap-toc', kind: 'dieu-kien', nhom: 'asean', ma: 'cap-toc',
    ten: 'Lão hoá cấp tốc (ASEAN)', nhietDoC: 40, nhietDoDungSaiC: 2, rh: 75, rhDungSai: 5,
    thangToiThieu: 6, lichLayMauThang: [0, 3, 6],
    ghiChu: 'Tối thiểu 3 mốc kể cả mốc đầu và mốc cuối.',
    nguon: 'Hướng dẫn nghiên cứu độ ổn định của ASEAN (ACTD)',
  } as DieuKien,
  {
    id: 'bb-vi-pvc', kind: 'bao-bi', ten: 'Vỉ PVC – nhôm', thamHoiNuoc: 'Thấm vừa',
    heSoAm: 1, heSoSang: 0.8, ghiChu: 'Mặt PVC cho hơi nước và ánh sáng qua một phần.',
  } as BaoBi,
  {
    id: 'cp-para-vien', kind: 'che-pham', maLo: 'STB-PCM-03', ten: 'Paracetamol 500 mg, viên nén',
    hoatChat: 'Paracetamol', hamLuongNhanMg: 500, hamLuongBanDau: 99.8,
    specDuoi: 95, specTren: 105, tapChatGioiHan: 0.5,
    moPhong: { kRef30: 0.0008, EaKjMol: 95, nhayAm: 0.7, nhayAnhSang: 0.2, nhieuSd: 0.4 },
    ghiChu: 'Chế phẩm rất bền.',
  } as ChePham,
];

// ── Động học phân huỷ ───────────────────────────────────────────────────
const R_KHI = 8.314;         // J/(mol·K)
const T_CHUAN_K = 303.15;    // 30 °C

/** Hằng số tốc độ phân huỷ bậc nhất (1/tháng) ở nhiệt độ, độ ẩm và bao bì đã cho. */
function hangSoTocDo(cp: ChePham, bb: BaoBi, nhietDoC: number, rh: number): number {
  const T = nhietDoC + 273.15;
  const Ea = cp.moPhong.EaKjMol * 1000;
  // Arrhenius: k(T) = k(T0) · exp[ −Ea/R · (1/T − 1/T0) ]
  const fNhiet = Math.exp((-Ea / R_KHI) * (1 / T - 1 / T_CHUAN_K));
  // Ẩm: bao bì chắn ẩm tốt thì phần đóng góp của độ ẩm nhỏ đi.
  const fAm = 1 + cp.moPhong.nhayAm * bb.heSoAm * ((rh - 40) / 40);
  // Ánh sáng: chỉ phụ thuộc bao bì, coi như không đổi theo thời gian.
  const fSang = 1 + cp.moPhong.nhayAnhSang * bb.heSoSang * 0.35;
  return cp.moPhong.kRef30 * fNhiet * Math.max(0.05, fAm) * fSang;
}

/** Hàm lượng còn lại theo mô hình phân huỷ bậc nhất (% so với hàm lượng ghi nhãn). */
function hamLuongTai(cp: ChePham, k: number, thang: number): number {
  return cp.hamLuongBanDau * Math.exp(-k * thang);
}

/** Hồi quy tuyến tính bình phương tối thiểu + thống kê để dựng khoảng tin cậy. */
function hoiQuy(pts: { x: number; y: number }[]) {
  const n = pts.length;
  if (n < 3) return null;
  const xBar = pts.reduce((t, p) => t + p.x, 0) / n;
  const yBar = pts.reduce((t, p) => t + p.y, 0) / n;
  let Sxx = 0, Sxy = 0;
  for (const p of pts) { Sxx += (p.x - xBar) ** 2; Sxy += (p.x - xBar) * (p.y - yBar); }
  if (Sxx === 0) return null;
  const a = Sxy / Sxx;             // độ dốc (%/tháng)
  const b = yBar - a * xBar;       // tung độ gốc
  let sse = 0;
  for (const p of pts) sse += (p.y - (a * p.x + b)) ** 2;
  const se = Math.sqrt(sse / (n - 2));
  return { a, b, n, xBar, Sxx, se, df: n - 2 };
}

// Phân vị t một phía mức 95 % theo bậc tự do.
const T95: Record<number, number> = {
  1: 6.314, 2: 2.920, 3: 2.353, 4: 2.132, 5: 2.015, 6: 1.943, 7: 1.895, 8: 1.860,
  9: 1.833, 10: 1.812, 11: 1.796, 12: 1.782, 13: 1.771, 14: 1.761, 15: 1.753,
  16: 1.746, 17: 1.740, 18: 1.734, 19: 1.729, 20: 1.725, 21: 1.721, 22: 1.717,
  23: 1.714, 24: 1.711, 25: 1.708, 26: 1.706, 27: 1.703, 28: 1.701, 29: 1.699, 30: 1.697,
};
function t95(df: number): number {
  return T95[df] ?? 1.645;
}

type HQ = NonNullable<ReturnType<typeof hoiQuy>>;
/** Cận dưới khoảng tin cậy 95 % một phía của giá trị trung bình tại thời điểm t. */
function canDuoi(hq: HQ, t: number): number {
  const nua = t95(hq.df) * hq.se * Math.sqrt(1 / hq.n + (t - hq.xBar) ** 2 / hq.Sxx);
  return hq.a * t + hq.b - nua;
}

/** Thời điểm sớm nhất cận dưới cắt ngưỡng chấp nhận (tháng), hoặc null nếu không cắt trong 120 tháng. */
function tuoiThoTho(hq: HQ, nguong: number): number | null {
  for (let t = 0; t <= 120; t += 0.1) {
    if (canDuoi(hq, t) <= nguong) return round(t, 1);
  }
  return null;
}

// ── Vẽ ──────────────────────────────────────────────────────────────────
const CW = 470;

function veBuong(
  c: CanvasRenderingContext2D,
  o: { nhietDoC: number; rh: number; thang: number; baoBi: string; dangChay: boolean },
) {
  const H = 210;
  c.clearRect(0, 0, CW, H);

  // vỏ buồng
  c.fillStyle = '#111c33';
  c.strokeStyle = 'rgba(255,255,255,0.2)';
  c.lineWidth = 2;
  c.beginPath(); c.roundRect(18, 18, CW - 36, H - 36, 14); c.fill(); c.stroke();

  // cửa kính
  c.fillStyle = 'rgba(20,184,166,0.07)';
  c.beginPath(); c.roundRect(34, 54, CW - 190, H - 86, 8); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.stroke();

  // giá và mẫu
  for (let k = 0; k < 2; k++) {
    const y = 92 + k * 42;
    c.strokeStyle = 'rgba(255,255,255,0.25)';
    c.beginPath(); c.moveTo(44, y + 16); c.lineTo(CW - 166, y + 16); c.stroke();
    for (let i = 0; i < 5; i++) {
      const x = 58 + i * 46;
      c.fillStyle = k === 0 ? '#e2e8f0' : '#cbd5e1';
      c.beginPath(); c.roundRect(x, y - 2, 26, 18, 3); c.fill();
    }
  }

  // bảng điều khiển
  const px = CW - 150;
  c.fillStyle = '#0b1220';
  c.beginPath(); c.roundRect(px, 54, 118, H - 86, 8); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.15)'; c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#5eead4';
  c.font = 'bold 22px Inter, system-ui, sans-serif';
  c.fillText(`${o.nhietDoC}°C`, px + 59, 92);
  c.fillStyle = '#7dd3fc';
  c.fillText(`${o.rh}%`, px + 59, 124);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.font = '10px Inter, system-ui, sans-serif';
  c.fillText('nhiệt độ · độ ẩm tương đối', px + 59, 142);
  c.fillStyle = '#fbbf24';
  c.font = 'bold 14px Inter, system-ui, sans-serif';
  c.fillText(`${o.thang.toFixed(0)} tháng`, px + 59, 166);

  // đèn chạy
  c.fillStyle = o.dangChay ? '#34d399' : '#475569';
  c.beginPath(); c.arc(px + 12, 66, 5, 0, Math.PI * 2); c.fill();

  c.textAlign = 'left';
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.font = '11px Inter, system-ui, sans-serif';
  c.fillText(`Bao bì: ${o.baoBi}`, 34, 42);
}

function veDoThi(
  c: CanvasRenderingContext2D,
  o: {
    diem: { x: number; y: number }[];
    hq: HQ | null;
    nguong: number;
    tuoiTho: number | null;
    tranThang: number;
    tapChat: { x: number; y: number }[];
    tapChatGioiHan: number;
  },
) {
  const W = CW, H = 310;
  const M = { l: 44, r: 44, t: 16, b: 34 };
  c.clearRect(0, 0, W, H);

  const xMax = Math.max(12, o.tranThang);
  const yMin = Math.min(o.nguong - 2, 88);
  const yMax = 103;
  const X = (m: number) => M.l + (m / xMax) * (W - M.l - M.r);
  const Y = (v: number) => (H - M.b) - ((v - yMin) / (yMax - yMin)) * (H - M.b - M.t);
  const Y2 = (v: number) => (H - M.b) - (v / (o.tapChatGioiHan * 2.2)) * (H - M.b - M.t);

  // lưới
  c.strokeStyle = 'rgba(255,255,255,0.07)';
  c.fillStyle = 'rgba(255,255,255,0.5)';
  c.font = '10px Inter, system-ui, sans-serif';
  c.lineWidth = 1;
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let v = Math.ceil(yMin); v <= yMax; v += 2) {
    const y = Y(v);
    c.beginPath(); c.moveTo(M.l, y); c.lineTo(W - M.r, y); c.stroke();
    c.fillText(String(v), M.l - 5, y);
  }
  c.textAlign = 'center'; c.textBaseline = 'top';
  const buoc = xMax > 48 ? 12 : xMax > 24 ? 6 : 3;
  for (let m = 0; m <= xMax; m += buoc) c.fillText(String(m), X(m), H - M.b + 5);

  // trục
  c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(M.l, M.t); c.lineTo(M.l, H - M.b); c.lineTo(W - M.r, H - M.b);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.65)';
  c.fillText('Thời gian (tháng)', W / 2, H - 14);
  c.save(); c.translate(12, H / 2); c.rotate(-Math.PI / 2);
  c.textAlign = 'center'; c.fillText('Hàm lượng (% so với nhãn)', 0, 0); c.restore();
  c.save(); c.translate(W - 11, H / 2); c.rotate(Math.PI / 2);
  c.fillStyle = 'rgba(251,146,60,0.8)';
  c.textAlign = 'center'; c.fillText('Tạp chất phân huỷ (%)', 0, 0); c.restore();

  // ngưỡng chấp nhận
  c.strokeStyle = '#f87171'; c.lineWidth = 1.6; c.setLineDash([6, 4]);
  c.beginPath(); c.moveTo(M.l, Y(o.nguong)); c.lineTo(W - M.r, Y(o.nguong)); c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#f87171'; c.textAlign = 'left'; c.textBaseline = 'bottom';
  c.fillText(`ngưỡng ${o.nguong.toFixed(1)} %`, M.l + 4, Y(o.nguong) - 3);

  // giới hạn tạp chất
  c.strokeStyle = 'rgba(251,146,60,0.5)'; c.setLineDash([3, 3]);
  c.beginPath(); c.moveTo(M.l, Y2(o.tapChatGioiHan)); c.lineTo(W - M.r, Y2(o.tapChatGioiHan)); c.stroke();
  c.setLineDash([]);

  // đường tạp chất
  if (o.tapChat.length > 1) {
    c.strokeStyle = 'rgba(251,146,60,0.85)'; c.lineWidth = 2;
    c.beginPath();
    o.tapChat.forEach((p, i) => { const y = Y2(p.y); if (i === 0) c.moveTo(X(p.x), y); else c.lineTo(X(p.x), y); });
    c.stroke();
  }

  // hồi quy + cận dưới
  if (o.hq) {
    c.strokeStyle = '#14b8a6'; c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(X(0), Y(o.hq.b));
    c.lineTo(X(xMax), Y(o.hq.a * xMax + o.hq.b));
    c.stroke();

    c.strokeStyle = 'rgba(20,184,166,0.55)'; c.lineWidth = 1.6; c.setLineDash([4, 3]);
    c.beginPath();
    for (let m = 0; m <= xMax; m += 0.5) {
      const y = Y(canDuoi(o.hq, m));
      if (m === 0) c.moveTo(X(m), y); else c.lineTo(X(m), y);
    }
    c.stroke();
    c.setLineDash([]);
  }

  // điểm đo
  c.fillStyle = '#fbbf24';
  for (const p of o.diem) { c.beginPath(); c.arc(X(p.x), Y(p.y), 4.2, 0, Math.PI * 2); c.fill(); }

  // vạch tuổi thọ
  if (o.tuoiTho != null && o.tuoiTho <= xMax) {
    c.strokeStyle = '#a78bfa'; c.lineWidth = 2; c.setLineDash([2, 3]);
    c.beginPath(); c.moveTo(X(o.tuoiTho), M.t); c.lineTo(X(o.tuoiTho), H - M.b); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#a78bfa'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText(`${o.tuoiTho.toFixed(1)} th.`, X(o.tuoiTho), M.t + 2);
  }
}

// ── Trang ───────────────────────────────────────────────────────────────
export default function DoOnDinhPage() {
  const [items, setItems] = React.useState<Item[]>(DU_PHONG);
  const [tuDb, setTuDb] = React.useState(false);
  const [toast, say] = useSimToast();

  React.useEffect(() => {
    let huy = false;
    fetchContent<Item>(COLLECTION).then((rows) => {
      if (!huy && rows.length) { setItems(rows); setTuDb(true); }
    });
    return () => { huy = true; };
  }, []);

  const dsDk = items.filter((i): i is DieuKien => i.kind === 'dieu-kien');
  const dsBb = items.filter((i): i is BaoBi => i.kind === 'bao-bi');
  const dsCp = items.filter((i): i is ChePham => i.kind === 'che-pham');
  const dsNhan = items.filter((i): i is Nhan => i.kind === 'nhan');
  const dsQt = items.filter((i): i is QuyTac => i.kind === 'quy-tac');
  const dsBl = items.filter((i): i is BaiLuyen => i.kind === 'bai-luyen');

  const [nhomDk, setNhomDk] = React.useState<'asean' | 'ich'>('asean');
  const dkNhom = dsDk.filter((d) => d.nhom === nhomDk);
  const [dkId, setDkId] = React.useState('');
  const dk = dkNhom.find((d) => d.id === dkId) || dkNhom[0] || dsDk[0];

  const [cpId, setCpId] = React.useState('');
  const cp = dsCp.find((c) => c.id === cpId) || dsCp[0];
  const [bbId, setBbId] = React.useState('');
  const bb = dsBb.find((b) => b.id === bbId) || dsBb[0];

  const [thang, setThang] = React.useState(0);
  const [daDat, setDaDat] = React.useState(false);
  const [nguong, setNguong] = React.useState<number | null>(null);
  const nguongDung = nguong ?? cp?.specDuoi ?? 90;

  // Tua thời gian bằng hoạt ảnh.
  const raf = React.useRef<number | null>(null);
  const [dangChay, setDangChay] = React.useState(false);
  const tranThang = Math.max(...(dk?.lichLayMauThang ?? [12]));
  const tua = React.useCallback((den: number) => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    setDangChay(true);
    const t0 = performance.now();
    const batDau = thang;
    const buoc = () => {
      const p = Math.min(1, (performance.now() - t0) / 2200);
      setThang(round(batDau + (den - batDau) * p, 1));
      if (p < 1) raf.current = requestAnimationFrame(buoc);
      else { setDangChay(false); raf.current = null; }
    };
    raf.current = requestAnimationFrame(buoc);
  }, [thang]);
  React.useEffect(() => () => { if (raf.current != null) cancelAnimationFrame(raf.current); }, []);

  React.useEffect(() => { setThang(0); setDaDat(false); }, [dk?.id, cp?.id, bb?.id]);

  // ── Số liệu ──────────────────────────────────────────────────────────
  const k = cp && bb && dk ? hangSoTocDo(cp, bb, dk.nhietDoC, dk.rh) : 0;

  /** Các mốc lấy mẫu đã tới, kèm giá trị đo được (có nhiễu, cố định theo mã lô). */
  const diem = React.useMemo(() => {
    if (!cp || !dk) return [] as { x: number; y: number; tap: number }[];
    const r = rngOf(`${ALIAS}:${cp.maLo}:${dk.id}:${bb?.id}`);
    return dk.lichLayMauThang
      .filter((m) => m <= thang + 0.01)
      .map((m) => {
        const that = hamLuongTai(cp, k, m);
        const nhieu = gauss(r, 0, cp.moPhong.nhieuSd);
        const y = round(that + (m === 0 ? 0 : nhieu), 2);
        return { x: m, y, tap: round(Math.max(0, cp.hamLuongBanDau - y), 3) };
      });
  }, [cp, dk, bb, k, thang]);

  const duongTapChat = React.useMemo(() => {
    if (!cp) return [];
    const out: { x: number; y: number }[] = [];
    for (let m = 0; m <= tranThang; m += tranThang / 60) {
      out.push({ x: m, y: Math.max(0, cp.hamLuongBanDau - hamLuongTai(cp, k, m)) });
    }
    return out;
  }, [cp, k, tranThang]);

  const hq = React.useMemo(() => hoiQuy(diem.map((d) => ({ x: d.x, y: d.y }))), [diem]);
  const tuoiThoThong = hq ? tuoiThoTho(hq, nguongDung) : null;

  // Ngoại suy: tuổi thọ đề xuất không vượt quá mức cho phép so với thời gian đã có số liệu.
  const qtTuoiTho = dsQt.find((q) => q.id === 'qt-tuoi-tho') || dsQt[0];
  const thangCoSoLieu = diem.length ? diem[diem.length - 1].x : 0;
  const tranNgoaiSuy = qtTuoiTho?.ngoaiSuy
    ? Math.min(
      thangCoSoLieu * qtTuoiTho.ngoaiSuy.coPhanTichThongKe.heSo,
      thangCoSoLieu + qtTuoiTho.ngoaiSuy.coPhanTichThongKe.toiDaThangVuot,
    )
    : thangCoSoLieu;
  const tuoiThoDeXuat = tuoiThoThong == null
    ? tranNgoaiSuy
    : Math.min(tuoiThoThong, tranNgoaiSuy);
  const biChanBoiNgoaiSuy = tuoiThoThong != null && tuoiThoThong > tranNgoaiSuy;

  // Thay đổi đáng kể ở điều kiện hiện tại: hàm lượng đổi 5 % so với ban đầu,
  // hoặc tạp chất vượt mức chấp nhận.
  const hlHienTai = cp ? hamLuongTai(cp, k, thang) : 0;
  const tapHienTai = cp ? Math.max(0, cp.hamLuongBanDau - hlHienTai) : 0;
  const thayDoiDangKe = cp
    ? Math.abs(hlHienTai - cp.hamLuongBanDau) >= 5 ||
    hlHienTai < cp.specDuoi ||
    tapHienTai > cp.tapChatGioiHan
    : false;

  // ── Arrhenius ────────────────────────────────────────────────────────
  const [eaTuy, setEaTuy] = React.useState<number | null>(null);
  const [nhietTuy, setNhietTuy] = React.useState(30);
  // Đổi chế phẩm thì trả Ea và ngưỡng hàm lượng về giá trị của chế phẩm mới,
  // đừng để giá trị sinh viên kéo cho chế phẩm trước dính sang.
  React.useEffect(() => { setEaTuy(null); setNguong(null); }, [cp?.id]);
  const eaDung = eaTuy ?? cp?.moPhong.EaKjMol ?? 85;
  const kArr = cp && bb
    ? hangSoTocDo({ ...cp, moPhong: { ...cp.moPhong, EaKjMol: eaDung } }, bb, nhietTuy, dk?.rh ?? 75)
    : 0;
  const tNguongArr = cp && kArr > 0
    ? Math.log(cp.hamLuongBanDau / nguongDung) / kArr
    : Infinity;

  // ── Canvas ───────────────────────────────────────────────────────────
  const cvBuong = React.useRef<HTMLCanvasElement>(null);
  const cvDoThi = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const ctx = cvBuong.current?.getContext('2d');
    if (ctx && dk) {
      veBuong(ctx, {
        nhietDoC: dk.nhietDoC, rh: dk.rh, thang, baoBi: bb?.ten || '—', dangChay,
      });
    }
  }, [dk, thang, bb, dangChay]);
  React.useEffect(() => {
    const ctx = cvDoThi.current?.getContext('2d');
    if (ctx && cp) {
      veDoThi(ctx, {
        diem: diem.map((d) => ({ x: d.x, y: d.y })),
        hq,
        nguong: nguongDung,
        tuoiTho: tuoiThoThong,
        tranThang,
        tapChat: duongTapChat,
        tapChatGioiHan: cp.tapChatGioiHan,
      });
    }
  }, [cp, diem, hq, nguongDung, tuoiThoThong, tranThang, duongTapChat]);

  // ── Luyện tập ────────────────────────────────────────────────────────
  const [blId, setBlId] = React.useState('');
  const bl = dsBl.find((b) => b.id === blId) || dsBl[0];
  const [traLoiThang, setTraLoiThang] = React.useState('');
  const [traLoiNhan, setTraLoiNhan] = React.useState('');
  const [daNop, setDaNop] = React.useState(false);

  const dapAnBl = React.useMemo(() => {
    if (!bl) return null;
    const cpBl = dsCp.find((c) => c.id === bl.chePhamId);
    const bbBl = dsBb.find((b) => b.id === bl.baoBiId);
    const dkDh = dsDk.find((d) => d.nhom === 'asean' && d.ma === 'dai-han') || dsDk[0];
    if (!cpBl || !bbBl || !dkDh) return null;
    const kBl = hangSoTocDo(cpBl, bbBl, dkDh.nhietDoC, dkDh.rh);
    const r = rngOf(`${ALIAS}:${cpBl.maLo}:${dkDh.id}:${bbBl.id}`);
    const pts = dkDh.lichLayMauThang
      .filter((m) => m <= bl.thangCoSoLieu + 0.01)
      .map((m) => ({
        x: m,
        y: round(hamLuongTai(cpBl, kBl, m) + (m === 0 ? 0 : gauss(r, 0, cpBl.moPhong.nhieuSd)), 2),
      }));
    const h = hoiQuy(pts);
    if (!h) return null;
    const tho = tuoiThoTho(h, cpBl.specDuoi);
    const tran = Math.min(bl.thangCoSoLieu * 2, bl.thangCoSoLieu + 12);
    return {
      cp: cpBl, bb: bbBl, dk: dkDh, pts,
      tuoiTho: tho == null ? tran : Math.min(tho, tran),
      tran,
      nguong: cpBl.specDuoi,
    };
  }, [bl, dsCp, dsBb, dsDk]);

  React.useEffect(() => { setTraLoiThang(''); setTraLoiNhan(''); setDaNop(false); }, [bl?.id]);

  const nopBai = () => {
    if (!dapAnBl || !bl) return;
    const sv = parseFloat(traLoiThang.replace(',', '.'));
    if (!Number.isFinite(sv)) { say('⚠️ Nhập tuổi thọ đề xuất (tháng).'); return; }
    if (!traLoiNhan) { say('⚠️ Chọn câu ghi nhãn điều kiện bảo quản.'); return; }
    const dungThang = Math.abs(sv - dapAnBl.tuoiTho) <= 3;
    const dungNhan = traLoiNhan === bl.nhanDungId;
    const dung = (dungThang ? 1 : 0) + (dungNhan ? 1 : 0);
    const diemBai = Math.round((dung / 2) * 100);
    setDaNop(true);
    markSpaceDone(ALIAS);
    submitAttempt({
      version: ALIAS,
      score: diemBai,
      correct: dung,
      total: 2,
      details: {
        bai: bl.id,
        chePham: dapAnBl.cp.maLo,
        tuoiThoDapAn: dapAnBl.tuoiTho,
        tuoiThoTraLoi: sv,
        nhanTraLoi: traLoiNhan,
        nhanDapAn: bl.nhanDungId,
      },
    });
    say(dung === 2 ? `🎯 Đúng cả hai ý — ${diemBai} điểm.` : `Được ${dung}/2 ý — ${diemBai} điểm.`);
  };

  if (!cp || !bb || !dk) {
    return (
      <SimShell trai={[2, 3]} accent="#14b8a6" backHref="/space?b=gmp&domain=pharmacy" backLabel="Xưởng Bào chế – GMP" title="🌡️ Độ ổn định và tuổi thọ thuốc">
        <SimPanel title="Chưa có nội dung">Chưa nạp được hồ sơ chế phẩm và chế độ bảo quản.</SimPanel>
      </SimShell>
    );
  }

  return (
    <SimShell trai={[2, 3]}
      accent="#14b8a6"
      backHref="/space?b=gmp&domain=pharmacy"
      backLabel="Xưởng Bào chế – GMP"
      title="🌡️ Độ ổn định và tuổi thọ thuốc"
      status={{
        text: thayDoiDangKe ? 'Thay đổi đáng kể' : `${thang.toFixed(0)} tháng`,
        tone: thayDoiDangKe ? 'bad' : 'accent',
      }}
      hint={
        <>
          <b>Mục tiêu.</b> Đặt mẫu <b>{cp.ten}</b> vào buồng vi khí hậu, tua thời gian theo lịch
          lấy mẫu, xem hàm lượng giảm và tạp chất tăng, rồi suy tuổi thọ bằng cận dưới khoảng tin
          cậy 95 % một phía của đường hồi quy.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Căn cứ chuyên môn.</b> Điều kiện bảo quản và lịch lấy mẫu: hướng dẫn nghiên cứu độ ổn
          định của ASEAN (điều kiện chung cho thử dài hạn trong khu vực ASEAN là điều kiện vùng khí
          hậu IVb, 30 °C / 75 % RH; dài hạn 30 ± 2 °C / 75 ± 5 % RH, cấp tốc 40 ± 2 °C / 75 ± 5 %
          RH; lấy mẫu dài hạn 0, 3, 6, 9, 12, 18, 24 tháng rồi mỗi năm một lần, cấp tốc 0, 3 và 6
          tháng) và ICH Q1A(R2) mục 2.2.6–2.2.7.1 cho trường hợp chung của thành phẩm (dài hạn
          25 ± 2 °C / 60 ± 5 % RH hoặc 30 ± 2 °C / 65 ± 5 % RH, trung gian 30 ± 2 °C / 65 ± 5 % RH,
          cấp tốc 40 ± 2 °C / 75 ± 5 % RH; nếu dài hạn đã là 30 °C / 65 % RH thì không có điều kiện
          trung gian). Suy tuổi thọ: ICH Q1A(R2) mục 2.2.9 — tìm thời điểm sớm nhất mà giới hạn tin
          cậy 95 % một phía của đường hồi quy cắt mức chấp nhận; chỉ tiêu giảm dần thì lấy cận dưới.
          Ngoại suy: ICH Q1E (qua hướng dẫn ASEAN) — có phân tích thống kê thì tuổi thọ đề xuất tối
          đa gấp đôi nhưng không quá 12 tháng vượt quá thời gian đã có số liệu dài hạn. “Thay đổi
          đáng kể”: ICH Q1A(R2) mục 2.2.7.1. <b>Chưa xác minh:</b> bản hướng dẫn ASEAN tra được là
          bản dự thảo đăng lại trên trang tư vấn hồ sơ đăng ký thuốc, nên số hiệu bản hiện hành áp
          dụng ở Việt Nam chưa xác minh được; và <b>không tra được văn bản nào đặt “còn 90 % hàm
          lượng” làm ngưỡng chung</b> — ngưỡng để suy tuổi thọ là tiêu chuẩn thành phẩm của từng
          chuyên luận (ví dụ minh hoạ viên nén paracetamol của hướng dẫn ASEAN dùng 95,0–105,0 %).
          <b> Đây là mô phỏng dạy học:</b> hằng số tốc độ, năng lượng hoạt hoá và hệ số bao bì là
          tham số do máy sinh số liệu, không phải số liệu thực nghiệm của chế phẩm thật, và không
          thay thế hồ sơ độ ổn định hay hướng dẫn gốc.
          {!tuDb && <> <i>(Đang dùng bộ dữ liệu dự phòng — chưa nạp được nội dung từ máy chủ.)</i></>}
        </>
      }
    >
      <SimPanel title="Chế phẩm và bao bì">
        <div className={s.grid}>
          <div>
            <select className={s.select} aria-label="Chế phẩm" value={cp.id} onChange={(e) => setCpId(e.target.value)}>
              {dsCp.map((c) => <option key={c.id} value={c.id}>{c.maLo} — {c.ten}</option>)}
            </select>
            <div className={s.note}>{cp.hoatChat}. {cp.ghiChu}</div>
          </div>
          <div>
            <select className={s.select} aria-label="Bao bì" value={bb.id} onChange={(e) => setBbId(e.target.value)}>
              {dsBb.map((b) => <option key={b.id} value={b.id}>{b.ten}</option>)}
            </select>
            <div className={s.note}>Thấm hơi nước: {bb.thamHoiNuoc}. {bb.ghiChu}</div>
          </div>
        </div>
        <SimReadout
          cells={[
            { label: 'Hàm lượng ban đầu', value: `${fmt(cp.hamLuongBanDau, 1)} %` },
            { label: 'Tiêu chuẩn thành phẩm', value: `${fmt(cp.specDuoi, 1)}–${fmt(cp.specTren, 1)} %` },
            { label: 'Giới hạn tạp chất', value: `${fmt(cp.tapChatGioiHan, 1)} %` },
            { label: 'Năng lượng hoạt hoá', value: `${fmt(cp.moPhong.EaKjMol, 0)} kJ/mol` },
          ]}
        />
      </SimPanel>

      <SimPanel
        title="Chế độ bảo quản"
        actions={
          <SimButton onClick={() => setNhomDk(nhomDk === 'asean' ? 'ich' : 'asean')}>
            {nhomDk === 'asean' ? 'Xem bộ điều kiện ICH' : 'Xem bộ điều kiện ASEAN'}
          </SimButton>
        }
      >
        <div className={s.dkList}>
          {dkNhom.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`${s.dk} ${d.id === dk.id ? s.dkOn : ''}`}
              onClick={() => { setDkId(d.id); setThang(0); setDaDat(false); }}
            >
              <span className={s.dkTen}>{d.ten}</span>
              <span className={s.dkSo}>
                {d.nhietDoC} ± {d.nhietDoDungSaiC} °C / {d.rh} ± {d.rhDungSai} % RH
              </span>
              <span className={s.dkLich}>
                Tối thiểu {d.thangToiThieu} tháng · lấy mẫu tháng {d.lichLayMauThang.join(', ')}
              </span>
            </button>
          ))}
        </div>
        <div className={s.note}>{dk.ghiChu} ({dk.nguon})</div>
        {nhomDk === 'ich' && (
          <div className={s.note}>
            ⚠️ Hồ sơ đăng ký thuốc ở Việt Nam đi theo bộ điều kiện ASEAN (vùng khí hậu IVb). Bộ ICH
            ở đây để đối chiếu — chú ý ICH có điều kiện <b>trung gian</b> còn trường hợp chung của
            ASEAN thì không, vì điều kiện dài hạn của ASEAN đã là 30 °C.
          </div>
        )}
      </SimPanel>

      <div className={s.grid}>
        <SimPanel title="Buồng vi khí hậu">
          <canvas ref={cvBuong} className={s.canvas} width={CW} height={210} />
          <div className={s.btnRow}>
            <SimButton primary={!daDat} onClick={() => { setDaDat(true); setThang(0); say('Đã đặt mẫu vào buồng.'); }}>
              📦 Đặt mẫu vào buồng
            </SimButton>
            <SimButton disabled={!daDat || dangChay} onClick={() => tua(Math.min(tranThang, thang + 3))}>
              ⏩ Tua 3 tháng
            </SimButton>
            <SimButton disabled={!daDat || dangChay} onClick={() => tua(tranThang)}>
              ⏭️ Tới hết lịch lấy mẫu
            </SimButton>
            <SimButton disabled={!daDat} onClick={() => setThang(0)}>⏮️ Về mốc 0</SimButton>
          </div>
          <SimReadout
            cells={[
              { label: 'Thời gian', value: `${thang.toFixed(1)} th.`, tone: 'accent' },
              { label: 'Hàm lượng', value: `${fmt(hlHienTai, 2)} %`, tone: hlHienTai < cp.specDuoi ? 'bad' : 'ok' },
              { label: 'Tạp chất phân huỷ', value: `${fmt(tapHienTai, 2)} %`, tone: tapHienTai > cp.tapChatGioiHan ? 'bad' : 'neutral' },
              { label: 'Hằng số tốc độ k', value: `${k.toExponential(2)} /th.` },
            ]}
          />
          <div className={`${s.ketLuan} ${thayDoiDangKe ? s.klBad : s.klOk}`}>
            {thayDoiDangKe
              ? <>Đã có <b>thay đổi đáng kể</b> ở điều kiện này: hàm lượng lệch từ 5 % trở lên so với
                giá trị ban đầu, hoặc không đạt tiêu chuẩn, hoặc tạp chất vượt mức chấp nhận.
                {dk.ma === 'cap-toc' && <> Với thay đổi đáng kể xuất hiện ở điều kiện cấp tốc trong khoảng
                  3–6 tháng, tuổi thọ phải dựa hoàn toàn vào số liệu dài hạn.</>}</>
              : <>Chưa có thay đổi đáng kể ở điều kiện này.</>}
          </div>
        </SimPanel>

        <SimPanel title="Hàm lượng theo thời gian và tuổi thọ">
          <canvas ref={cvDoThi} className={s.canvas} width={CW} height={310} />
          <div style={{ marginTop: 10 }}>
            <SimRange
              label="Ngưỡng hàm lượng dùng để suy tuổi thọ"
              value={round(nguongDung, 1)}
              unit="%"
              min={85}
              max={98}
              step={0.5}
              note={`Mặc định lấy cận dưới của tiêu chuẩn thành phẩm (${fmt(cp.specDuoi, 1)} %). Ngưỡng này do chuyên luận quy định, không có con số chung cho mọi thuốc.`}
              onChange={(v) => setNguong(v)}
            />
          </div>
          <SimReadout
            cells={[
              { label: 'Số mốc đã đo', value: `${diem.length}` },
              { label: 'Độ dốc', value: hq ? `${fmt(hq.a, 4)} %/th.` : '—' },
              { label: 'Sai số chuẩn', value: hq ? `${fmt(hq.se, 3)}` : '—' },
              { label: 'Cận dưới cắt ngưỡng', value: tuoiThoThong != null ? `${fmt(tuoiThoThong, 1)} th.` : '> 120 th.', tone: 'accent' },
              { label: 'Tuổi thọ đề xuất', value: `${fmt(tuoiThoDeXuat, 0)} th.`, tone: 'ok' },
            ]}
          />
          <div className={`${s.ketLuan} ${hq ? s.klOk : s.klCho}`}>
            {!hq ? 'Cần ít nhất 3 mốc lấy mẫu mới hồi quy được — tua thêm thời gian.' : (
              <>
                Hồi quy trên {hq.n} mốc: hàm lượng = {fmt(hq.a, 4)} × t + {fmt(hq.b, 2)}. Cận dưới
                khoảng tin cậy 95 % một phía (t<sub>0,95; {hq.df}</sub> = {fmt(t95(hq.df), 3)}) cắt
                ngưỡng {fmt(nguongDung, 1)} % ở{' '}
                <b>{tuoiThoThong != null ? `${fmt(tuoiThoThong, 1)} tháng` : 'sau 120 tháng'}</b>.{' '}
                Đã có {fmt(thangCoSoLieu, 0)} tháng số liệu nên mức ngoại suy tối đa là{' '}
                {fmt(tranNgoaiSuy, 0)} tháng.{' '}
                {biChanBoiNgoaiSuy
                  ? <b>Tuổi thọ đề xuất bị chặn ở {fmt(tuoiThoDeXuat, 0)} tháng vì giới hạn ngoại suy.</b>
                  : <b>Tuổi thọ đề xuất: {fmt(tuoiThoDeXuat, 0)} tháng.</b>}
              </>
            )}
          </div>
        </SimPanel>
      </div>

      <SimPanel title="Số liệu từng mốc lấy mẫu">
        <div className={s.scroll}>
          <table className={s.table}>
            <thead>
              <tr><th>Tháng</th><th>Hàm lượng (%)</th><th>Tạp chất phân huỷ (%)</th><th>Đánh giá</th></tr>
            </thead>
            <tbody>
              {diem.map((d) => {
                const datHl = d.y >= cp.specDuoi && d.y <= cp.specTren;
                const datTap = d.tap <= cp.tapChatGioiHan;
                return (
                  <tr key={d.x}>
                    <td>{d.x}</td>
                    <td className={datHl ? s.ok : s.bad}>{fmt(d.y, 2)}</td>
                    <td className={datTap ? s.ok : s.bad}>{fmt(d.tap, 3)}</td>
                    <td className={datHl && datTap ? s.ok : s.bad}>{datHl && datTap ? 'Đạt' : 'Không đạt'}</td>
                  </tr>
                );
              })}
              {!diem.length && <tr><td colSpan={4}>Chưa có mốc nào — đặt mẫu vào buồng rồi tua thời gian.</td></tr>}
            </tbody>
          </table>
        </div>
      </SimPanel>

      <SimPanel gon title="Ảnh hưởng của nhiệt độ — phương trình Arrhenius">
        <div className={s.grid}>
          <div>
            <SimRange
              label="Năng lượng hoạt hoá Ea"
              value={round(eaDung, 0)}
              unit="kJ/mol"
              min={50}
              max={130}
              step={1}
              note="Ea càng lớn thì tốc độ phân huỷ càng nhạy với nhiệt độ."
              onChange={(v) => setEaTuy(v)}
            />
            <div style={{ marginTop: 12 }}>
              <SimRange
                label="Nhiệt độ bảo quản"
                value={nhietTuy}
                unit="°C"
                min={5}
                max={60}
                step={1}
                note={`Độ ẩm giữ ở ${dk.rh} % RH của chế độ đang chọn; bao bì giữ nguyên.`}
                onChange={setNhietTuy}
              />
            </div>
          </div>
          <div>
            <SimReadout
              cells={[
                { label: 'k tại nhiệt độ này', value: `${kArr.toExponential(2)} /th.`, tone: 'accent' },
                { label: 'So với 30 °C', value: `× ${fmt(kArr / Math.max(1e-12, hangSoTocDo({ ...cp, moPhong: { ...cp.moPhong, EaKjMol: eaDung } }, bb, 30, dk.rh)), 2)}` },
                {
                  label: `Thời gian tới ngưỡng ${fmt(nguongDung, 1)} %`,
                  value: Number.isFinite(tNguongArr) ? `${fmt(tNguongArr, 1)} th.` : '—',
                  tone: 'ok',
                },
              ]}
            />
            <div className={s.note}>
              k(T) = k(T₀) · exp[ −Ea/R · (1/T − 1/T₀) ], với R = 8,314 J/(mol·K) và T₀ = 303,15 K
              (30 °C). Mô hình phân huỷ bậc nhất: hàm lượng(t) = hàm lượng ban đầu × e<sup>−k·t</sup>,
              nên thời gian tới ngưỡng = ln(hàm lượng ban đầu / ngưỡng) / k. Đây là <b>ước lượng
              dạy học</b>: ICH chỉ cho dùng số liệu cấp tốc để hỗ trợ, tuổi thọ chính thức vẫn phải
              dựa vào số liệu dài hạn.
            </div>
          </div>
        </div>
      </SimPanel>

      <SimPanel gon title="Bao bì ảnh hưởng thế nào">
        <table className={s.table}>
          <thead>
            <tr>
              <th className={s.left}>Bao bì</th><th className={s.left}>Thấm hơi nước</th>
              <th>k (1/tháng) ở điều kiện đang chọn</th><th>Thời gian tới ngưỡng (tháng)</th>
            </tr>
          </thead>
          <tbody>
            {dsBb.map((b) => {
              const kb = hangSoTocDo(cp, b, dk.nhietDoC, dk.rh);
              const t = kb > 0 ? Math.log(cp.hamLuongBanDau / nguongDung) / kb : Infinity;
              return (
                <tr key={b.id} className={b.id === bb.id ? s.warn : ''}>
                  <td className={s.left}>{b.ten}</td>
                  <td className={s.left}>{b.thamHoiNuoc}</td>
                  <td>{kb.toExponential(2)}</td>
                  <td>{Number.isFinite(t) ? fmt(t, 0) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className={s.note}>
          Hệ số thấm ẩm và chắn sáng của từng loại bao bì là <b>tham số dạy học</b> để thấy xu hướng,
          không phải số đo thấm hơi nước thật của vật liệu.
        </div>
      </SimPanel>

      {bl && dapAnBl && (
        <SimPanel title="Luyện tập — kết luận hạn dùng và điều kiện bảo quản ghi nhãn">
          <select className={s.select} aria-label="Lô luyện tập" value={bl.id} onChange={(e) => setBlId(e.target.value)}>
            {dsBl.map((b) => <option key={b.id} value={b.id}>{b.de}</option>)}
          </select>
          <SimReadout
            cells={[
              { label: 'Chế phẩm', value: <span style={{ fontSize: 13 }}>{dapAnBl.cp.ten}</span> },
              { label: 'Bao bì', value: <span style={{ fontSize: 13 }}>{dapAnBl.bb.ten}</span> },
              { label: 'Số liệu dài hạn', value: `${bl.thangCoSoLieu} tháng` },
              { label: 'Ngưỡng chấp nhận', value: `${fmt(dapAnBl.nguong, 1)} %` },
            ]}
          />
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>Tháng</th>{dapAnBl.pts.map((p) => <th key={p.x}>{p.x}</th>)}</tr></thead>
              <tbody>
                <tr>
                  <td className={s.left}>Hàm lượng (%)</td>
                  {dapAnBl.pts.map((p) => <td key={p.x}>{fmt(p.y, 2)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 12 }}>
            <b style={{ fontSize: 13 }}>Câu 1. Tuổi thọ đề xuất của lô này là bao nhiêu tháng?</b>
            <div className={s.btnRow}>
              <input
                className={s.input}
                type="number"
                inputMode="decimal"
                placeholder="tháng"
                aria-label="Tuổi thọ đề xuất, tính bằng tháng"
                value={traLoiThang}
                disabled={daNop}
                onChange={(e) => setTraLoiThang(e.target.value)}
              />
            </div>
            <div className={s.note}>
              Chấp nhận lệch ± 3 tháng. Nhớ áp giới hạn ngoại suy: với {bl.thangCoSoLieu} tháng số
              liệu thì tối đa là {fmt(dapAnBl.tran, 0)} tháng.
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <b style={{ fontSize: 13 }}>Câu 2. Ghi điều kiện bảo quản trên nhãn thế nào?</b>
            <div style={{ marginTop: 8 }}>
              {dsNhan.map((n) => {
                const chon = traLoiNhan === n.id;
                const lop = daNop
                  ? n.id === bl.nhanDungId ? s.chonDung : chon ? s.chonSai : ''
                  : chon ? s.chonDung : '';
                return (
                  <label key={n.id} className={`${s.chon} ${lop}`}>
                    <input
                      type="radio"
                      name="nhan"
                      checked={chon}
                      disabled={daNop}
                      onChange={() => setTraLoiNhan(n.id)}
                    />
                    <span>
                      {n.text}
                      {daNop && <><br /><small style={{ opacity: 0.75 }}>{n.ghiChu}</small></>}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className={s.btnRow}>
            <SimButton primary disabled={daNop} onClick={nopBai}>✅ Nộp bài</SimButton>
            {daNop && (
              <SimButton onClick={() => { setDaNop(false); setTraLoiThang(''); setTraLoiNhan(''); }}>
                🔁 Làm lại
              </SimButton>
            )}
          </div>
          {daNop && (
            <div className={s.ketLuan + ' ' + s.klOk}>
              Đáp án: tuổi thọ đề xuất <b>{fmt(dapAnBl.tuoiTho, 0)} tháng</b> (cận dưới khoảng tin cậy
              95 % một phía cắt ngưỡng {fmt(dapAnBl.nguong, 1)} %, rồi chặn theo giới hạn ngoại suy{' '}
              {fmt(dapAnBl.tran, 0)} tháng); câu ghi nhãn đúng là “
              {dsNhan.find((n) => n.id === bl.nhanDungId)?.text}”.
            </div>
          )}
        </SimPanel>
      )}

      <SimPanel gon title="Quy tắc cần nhớ">
        {dsQt.map((q) => (
          <div key={q.id} style={{ marginBottom: 12 }}>
            <b style={{ fontSize: 13 }}>{q.ten}</b>
            <ol style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 12.5, lineHeight: 1.7 }}>
              {q.buoc.map((b, i) => <li key={i}>{b}</li>)}
            </ol>
            <div className={s.note}>Nguồn: {q.nguon}</div>
          </div>
        ))}
      </SimPanel>
    </SimShell>
  );
}
