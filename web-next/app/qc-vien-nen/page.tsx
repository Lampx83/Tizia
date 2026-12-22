'use client';

// ─────────────────────────────────────────────────────────────────────────
// Phòng mô phỏng: KIỂM NGHIỆM VIÊN NÉN
// Toà PTN Kiểm nghiệm, trường Dược.
//
// Chạy trọn bộ chỉ tiêu của một lô viên nén — độ đồng đều khối lượng, độ rã,
// độ cứng, độ mài mòn, độ đồng đều hàm lượng — rồi tổng hợp phiếu kiểm nghiệm.
// Mỗi mã lô là một hạt giống: cùng mã lô thì mọi sinh viên nhận cùng bộ số,
// giảng viên chấm lại được.
//
// Nội dung học (danh mục lô, bảng giới hạn dược điển, nguyên nhân bào chế)
// nằm ở DB — collection 'pharm-qc-vien-nen', nguồn seed là
// public/js/scenarios/_data/pharm-qc-vien-nen.js. Ở file này chỉ có công thức
// thống kê, luật đọc bảng giới hạn và bảng số liệu; hình 3D ở public/sim3d/qc-lab.js
// (nối qua Ban3D.tsx), máy không có WebGL thì dùng hình 2D trong HoatAnh.tsx.
// ─────────────────────────────────────────────────────────────────────────

import * as React from 'react';
import {
  SimShell, SimPanel, SimReadout, SimButton, useSimToast,
} from '@/components/sim/SimShell';
import { fetchContent, fmt as fmtSo, gauss, markSpaceDone, round, rngOf, stats, submitAttempt } from '@/lib/sim';
import { Ban3D, type Ban, type DuLieu3D, type Tram } from './Ban3D';
import { GioRa, KepDoCung, TrongMaiMon } from './HoatAnh';
import s from './qc-vien-nen.module.css';

const fmt = (x: number, d = 2) => fmtSo(x, d).replace('.', ',');
const ALIAS = 'qc-vien-nen';
const COLLECTION = 'pharm-qc-vien-nen';

// ── Kiểu dữ liệu nội dung ───────────────────────────────────────────────
type Band = { id: string; mo: string; max: number | null; bao: 'duoi-bang' | 'giua' | 'tu-bang'; phanTram: number };
type GhKhoiLuong = {
  id: string; kind: 'gioi-han-khoi-luong'; ten: string; soVien: number;
  bang: Band[]; quyTacDat: string; nguon: string;
};
type DongRa = {
  id: string; loaiVien: string; ten: string; moiTruong: string; phutToiDa: number;
  giaiDoan: { acidPhut: number; acidMoiTruong: string; demPhut: number; demMoiTruong: string } | null;
};
type GhRa = {
  id: string; kind: 'gioi-han-ra'; ten: string; soOng: number; nhietDoC: number;
  nhietDoDungSaiC: number; chuKyMoiPhut: [number, number]; hanhTrinhMm: number;
  bang: DongRa[]; quyTacDat: string; nguon: string;
};
type GhMaiMon = {
  id: string; kind: 'gioi-han-mai-mon'; ten: string; soVongQuay: number; tocDoVongPhut: number;
  khoiLuongMauG: number; nguongKhoiLuongVienMg: number; soVienNeuVienNang: number;
  gioiHanPhanTram: number; quyTacDat: string; nguon: string;
};
type GhHamLuong = {
  id: string; kind: 'gioi-han-ham-luong'; ten: string; congThuc: string;
  kGiaiDoan1: number; kGiaiDoan2: number; nGiaiDoan1: number; nGiaiDoan2: number;
  L1: number; L2: number; mocDuoi: number; mocTren: number; quyTacM: string; quyTacDat: string; nguon: string;
};
type GhDoCung = {
  id: string; kind: 'gioi-han-do-cung'; ten: string; soVien: number; donVi: string;
  coGioiHanDuocDien: boolean; ghiChuDuocDien: string; nguon: string;
};
type NguyenNhan = { id: string; text: string; dung: boolean };
type Lo = {
  id: string; kind: 'lo'; maLo: string; ten: string; loaiVien: string;
  khoiLuongTbMg: number; hamLuongNhanMg: number; T: number;
  loiChiTieu: string | null;
  moPhong: {
    khoiLuongRsd: number; soVienLech: number; raPhutTb: number; raPhutSd: number;
    raGiaiDoanAcidDat?: boolean; doCungTbN: number; doCungSdN: number;
    maiMonPhanTram: number; hamLuongTb: number; hamLuongSd: number;
  };
  tieuChuanCoSoDoCungN: [number, number];
  nguyenNhan?: NguyenNhan[];
  ghiChu: string;
};
type Item = GhKhoiLuong | GhRa | GhMaiMon | GhHamLuong | GhDoCung | Lo | { id: string; kind: string };

// Bộ dự phòng tối thiểu khi DB chưa seed.
const DU_PHONG: Item[] = [
  {
    id: 'gh-khoi-luong', kind: 'gioi-han-khoi-luong',
    ten: 'Độ đồng đều khối lượng — viên nén (không bao và bao phim)', soVien: 20,
    bang: [
      { id: 'kl-1', mo: 'Từ 80 mg trở xuống', max: 80, bao: 'duoi-bang', phanTram: 10 },
      { id: 'kl-2', mo: 'Trên 80 mg và dưới 250 mg', max: 250, bao: 'giua', phanTram: 7.5 },
      { id: 'kl-3', mo: 'Từ 250 mg trở lên', max: null, bao: 'tu-bang', phanTram: 5 },
    ],
    quyTacDat: 'Không quá 2 viên lệch quá tỷ lệ trong bảng, không viên nào lệch quá gấp đôi tỷ lệ đó.',
    nguon: 'Ph.Eur. 2.9.5, Bảng 2.9.5.-1',
  } as GhKhoiLuong,
  {
    id: 'gh-ra', kind: 'gioi-han-ra', ten: 'Độ rã theo loại viên', soOng: 6,
    nhietDoC: 37, nhietDoDungSaiC: 2, chuKyMoiPhut: [29, 32], hanhTrinhMm: 55,
    bang: [{ id: 'ra-khong-bao', loaiVien: 'khong-bao', ten: 'Viên nén không bao', moiTruong: 'Nước, có đĩa đè', phutToiDa: 15, giaiDoan: null }],
    quyTacDat: 'Cả 6 viên phải rã hết trong thời gian quy định.',
    nguon: 'Ph.Eur. 2.9.1 và chuyên luận Tablets',
  } as GhRa,
  {
    id: 'gh-mai-mon', kind: 'gioi-han-mai-mon', ten: 'Độ mài mòn viên nén không bao',
    soVongQuay: 100, tocDoVongPhut: 25, khoiLuongMauG: 6.5, nguongKhoiLuongVienMg: 650,
    soVienNeuVienNang: 10, gioiHanPhanTram: 1,
    quyTacDat: 'Mất khối lượng không quá 1,0 %.', nguon: 'Ph.Eur. 2.9.7',
  } as GhMaiMon,
  {
    id: 'gh-ham-luong', kind: 'gioi-han-ham-luong', ten: 'Độ đồng đều hàm lượng — giá trị chấp nhận (AV)',
    congThuc: 'AV = |M − X̄| + k × s', kGiaiDoan1: 2.4, kGiaiDoan2: 2, nGiaiDoan1: 10, nGiaiDoan2: 30,
    L1: 15, L2: 25, mocDuoi: 98.5, mocTren: 101.5,
    quyTacM: 'X̄ trong 98,5–101,5 % thì M = X̄; thấp hơn thì M = 98,5 %; cao hơn thì M = 101,5 % (hoặc T).',
    quyTacDat: 'Giai đoạn 1 (10 đơn vị) đạt khi AV ≤ 15,0.', nguon: 'USP <905>',
  } as GhHamLuong,
  {
    id: 'gh-do-cung', kind: 'gioi-han-do-cung', ten: 'Độ cứng (lực làm vỡ viên)', soVien: 10, donVi: 'N',
    coGioiHanDuocDien: false,
    ghiChuDuocDien: 'Ph.Eur. 2.9.8 chỉ yêu cầu báo cáo lực trung bình, nhỏ nhất và lớn nhất; không đặt ngưỡng.',
    nguon: 'Ph.Eur. 2.9.8',
  } as GhDoCung,
  {
    id: 'lo-para-500', kind: 'lo', maLo: 'PCM-2601', ten: 'Paracetamol 500 mg',
    loaiVien: 'khong-bao', khoiLuongTbMg: 560, hamLuongNhanMg: 500, T: 100, loiChiTieu: null,
    moPhong: {
      khoiLuongRsd: 1.6, soVienLech: 0, raPhutTb: 6.5, raPhutSd: 1.1,
      doCungTbN: 92, doCungSdN: 8, maiMonPhanTram: 0.42, hamLuongTb: 99.6, hamLuongSd: 1.9,
    },
    tieuChuanCoSoDoCungN: [60, 140], ghiChu: 'Lô đối chứng.',
  } as Lo,
];

// ── Công thức và luật đọc bảng ──────────────────────────────────────────

/** Chọn dòng giới hạn khối lượng ứng với khối lượng trung bình của viên. */
function dongGioiHan(trungBinh: number, bang: Band[]): Band {
  for (const b of bang) {
    if (b.max == null) return b;
    if (b.bao === 'duoi-bang' && trungBinh <= b.max) return b;
    if (b.bao === 'giua' && trungBinh < b.max) return b;
  }
  return bang[bang.length - 1];
}

/** Giá trị chấp nhận AV theo USP <905>. */
function tinhAV(xs: number[], T: number, k: number, mocDuoi: number, mocTren: number) {
  const { mean: X, sd } = stats(xs);
  const tren = T > mocTren ? T : mocTren;
  const M = X < mocDuoi ? mocDuoi : X > tren ? tren : X;
  return { X, sd, M, av: Math.abs(M - X) + k * sd };
}

/**
 * Hoạt ảnh chạy trong `ms` mili giây, trả về tiến độ 0→1.
 * Cảnh 3D nhận tiến độ mỗi khung hình qua `moi`; React chỉ vẽ lại khoảng 8 lần mỗi giây,
 * vì đổi DOM 60 lần mỗi giây làm iPhone/iPad bỏ mất cú chạm.
 */
function useChay(moi: (p: number) => void) {
  const [tienDo, setTienDo] = React.useState(0);
  const [dangChay, setDangChay] = React.useState(false);
  const raf = React.useRef<number | null>(null);
  const goi = React.useRef(moi);
  React.useEffect(() => { goi.current = moi; });

  const dung = React.useCallback(() => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);
  const dat = React.useCallback((p: number) => { setTienDo(p); goi.current(p); }, []);

  const bat = React.useCallback((ms: number) => {
    dung();
    setDangChay(true);
    dat(0);
    const t0 = performance.now();
    let ve = 0;
    const buoc = () => {
      const nay = performance.now(), p = Math.min(1, (nay - t0) / ms);
      goi.current(p);
      if (p >= 1 || nay - ve > 120) { ve = nay; setTienDo(p); }
      if (p < 1) raf.current = requestAnimationFrame(buoc);
      else { setDangChay(false); raf.current = null; }
    };
    raf.current = requestAnimationFrame(buoc);
  }, [dung, dat]);

  const datXong = React.useCallback(() => { dung(); setDangChay(false); dat(1); }, [dung, dat]);
  const datLai = React.useCallback(() => { dung(); setDangChay(false); dat(0); }, [dung, dat]);

  React.useEffect(() => dung, [dung]);
  return { tienDo, dangChay, xong: tienDo >= 1, bat, datXong, datLai };
}

/** Thời gian chạy hình của từng phép thử (ms) — chỉ là nhịp trình chiếu, không phải thời gian thử thật. */
const MS: Record<Tram, number> = { kl: 9000, ra: 9000, dc: 9000, mm: 7000, hl: 8000 };
/** Phần đầu hoạt ảnh độ rã dành cho giai đoạn acid của viên bao tan trong ruột. */
const P_ACID = 0.3;

/** Hình viên để nhìn (không phải dữ liệu chuyên môn): cỡ theo khối lượng, dáng theo loại viên. */
function hinhVien(lo: Lo): DuLieu3D['vien'] {
  const r = Math.min(0.2, 0.115 * Math.cbrt(lo.khoiLuongTbMg / 560));
  if (lo.loaiVien === 'sui') return { r, kieu: 'sui', mau: '#f4e2a2', bong: false };
  if (lo.loaiVien === 'khong-bao') return { r, kieu: 'tron', mau: '#fbfaf5', bong: false };
  if (lo.loaiVien === 'tan-trong-ruot') return { r, kieu: 'tron', mau: '#e3b79d', bong: true };
  return { r, kieu: lo.khoiLuongTbMg >= 600 ? 'dai' : 'tron', mau: '#f4efe4', bong: true };
}

// ── Trang ───────────────────────────────────────────────────────────────
export default function QcVienNenPage() {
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

  const ghKl = items.find((i) => i.kind === 'gioi-han-khoi-luong') as GhKhoiLuong;
  const ghRa = items.find((i) => i.kind === 'gioi-han-ra') as GhRa;
  const ghMm = items.find((i) => i.kind === 'gioi-han-mai-mon') as GhMaiMon;
  const ghHl = items.find((i) => i.kind === 'gioi-han-ham-luong') as GhHamLuong;
  const ghDc = items.find((i) => i.kind === 'gioi-han-do-cung') as GhDoCung;
  const dsLo = items.filter((i): i is Lo => i.kind === 'lo');

  const [loId, setLoId] = React.useState('');
  const lo = dsLo.find((l) => l.id === loId) || dsLo[0];

  // ── Sinh số liệu, cố định theo mã lô ─────────────────────────────────
  const sl = React.useMemo(() => {
    if (!lo || !ghKl || !ghRa || !ghMm) return null;
    const mp = lo.moPhong;

    // Độ đồng đều khối lượng: 20 viên quanh khối lượng trung bình danh nghĩa.
    const rKl = rngOf(`${ALIAS}:${lo.maLo}:kl`);
    const sdKl = (lo.khoiLuongTbMg * mp.khoiLuongRsd) / 100;
    const khoiLuong: number[] = [];
    for (let i = 0; i < ghKl.soVien; i++) khoiLuong.push(round(gauss(rKl, lo.khoiLuongTbMg, sdKl), 1));
    // Ép đúng số viên lệch mà kịch bản lô yêu cầu, để bài có lỗi thì lỗi thật.
    const bandDanhNghia = dongGioiHan(lo.khoiLuongTbMg, ghKl.bang);
    for (let i = 0; i < mp.soVienLech; i++) {
      const vt = Math.floor(rKl() * ghKl.soVien);
      const dau = i % 2 === 0 ? 1 : -1;
      khoiLuong[vt] = round(lo.khoiLuongTbMg * (1 + (dau * bandDanhNghia.phanTram * 1.3) / 100), 1);
    }

    // Độ rã: 6 ống.
    const rRa = rngOf(`${ALIAS}:${lo.maLo}:ra`);
    const raPhut: number[] = [];
    for (let i = 0; i < ghRa.soOng; i++) {
      raPhut.push(round(Math.max(0.3, gauss(rRa, mp.raPhutTb, mp.raPhutSd)), 1));
    }

    // Độ cứng: 10 viên theo Ph.Eur. 2.9.8.
    const rDc = rngOf(`${ALIAS}:${lo.maLo}:dc`);
    const doCung: number[] = [];
    for (let i = 0; i < (ghDc?.soVien ?? 10); i++) {
      doCung.push(round(Math.max(5, gauss(rDc, mp.doCungTbN, mp.doCungSdN)), 0));
    }

    // Độ mài mòn: cỡ mẫu theo khối lượng viên.
    const rMm = rngOf(`${ALIAS}:${lo.maLo}:mm`);
    const soVienMm = lo.khoiLuongTbMg <= ghMm.nguongKhoiLuongVienMg
      ? Math.max(1, Math.round((ghMm.khoiLuongMauG * 1000) / lo.khoiLuongTbMg))
      : ghMm.soVienNeuVienNang;
    const mTruoc = round((soVienMm * lo.khoiLuongTbMg) / 1000, 4);
    const matPhanTram = round(Math.max(0, gauss(rMm, mp.maiMonPhanTram, mp.maiMonPhanTram * 0.08)), 3);
    const mSau = round(mTruoc * (1 - matPhanTram / 100), 4);

    // Độ đồng đều hàm lượng: 10 đơn vị giai đoạn 1, thêm 20 đơn vị giai đoạn 2.
    const rHl = rngOf(`${ALIAS}:${lo.maLo}:hl`);
    const hl1: number[] = [];
    for (let i = 0; i < (ghHl?.nGiaiDoan1 ?? 10); i++) hl1.push(round(gauss(rHl, mp.hamLuongTb, mp.hamLuongSd), 1));
    const hl2: number[] = [];
    for (let i = 0; i < 20; i++) hl2.push(round(gauss(rHl, mp.hamLuongTb, mp.hamLuongSd), 1));

    return { khoiLuong, raPhut, doCung, soVienMm, mTruoc, mSau, matPhanTram, hl1, hl2 };
  }, [lo, ghKl, ghRa, ghMm, ghDc, ghHl]);

  // ── Kết quả từng chỉ tiêu ────────────────────────────────────────────
  const kqKl = React.useMemo(() => {
    if (!sl || !ghKl) return null;
    const st = stats(sl.khoiLuong);
    const band = dongGioiHan(st.mean, ghKl.bang);
    const lech = sl.khoiLuong.map((m) => ((m - st.mean) / st.mean) * 100);
    const quaL = lech.filter((d) => Math.abs(d) > band.phanTram).length;
    const qua2L = lech.filter((d) => Math.abs(d) > band.phanTram * 2).length;
    return { st, band, lech, quaL, qua2L, dat: quaL <= 2 && qua2L === 0 };
  }, [sl, ghKl]);

  const dongRa = ghRa?.bang.find((b) => b.loaiVien === lo?.loaiVien) || ghRa?.bang[0];
  const kqRa = React.useMemo(() => {
    if (!sl || !dongRa) return null;
    const gioiHan = dongRa.giaiDoan ? dongRa.giaiDoan.demPhut : dongRa.phutToiDa;
    const acidDat = dongRa.giaiDoan ? (lo?.moPhong.raGiaiDoanAcidDat ?? true) : true;
    const soDat = sl.raPhut.filter((t) => t <= gioiHan).length;
    return { gioiHan, acidDat, soDat, dat: acidDat && soDat === sl.raPhut.length, lonNhat: Math.max(...sl.raPhut) };
  }, [sl, dongRa, lo]);

  const kqDc = React.useMemo(() => {
    if (!sl || !lo) return null;
    const st = stats(sl.doCung);
    const [lo_, hi] = lo.tieuChuanCoSoDoCungN;
    return { st, trongTcCoSo: st.mean >= lo_ && st.mean <= hi, lo: lo_, hi };
  }, [sl, lo]);

  const kqMm = React.useMemo(() => {
    if (!sl || !ghMm) return null;
    return { dat: sl.matPhanTram <= ghMm.gioiHanPhanTram };
  }, [sl, ghMm]);

  const kqHl = React.useMemo(() => {
    if (!sl || !ghHl || !lo) return null;
    const gd1 = tinhAV(sl.hl1, lo.T, ghHl.kGiaiDoan1, ghHl.mocDuoi, ghHl.mocTren);
    const dat1 = gd1.av <= ghHl.L1;
    const all30 = [...sl.hl1, ...sl.hl2];
    const gd2 = tinhAV(all30, lo.T, ghHl.kGiaiDoan2, ghHl.mocDuoi, ghHl.mocTren);
    const ngoaiL2 = all30.filter(
      (x) => x < (1 - 0.01 * ghHl.L2) * gd2.M || x > (1 + 0.01 * ghHl.L2) * gd2.M,
    ).length;
    const dat2 = gd2.av <= ghHl.L1 && ngoaiL2 === 0;
    return { gd1, dat1, gd2, dat2, ngoaiL2, canGd2: !dat1 };
  }, [sl, ghHl, lo]);

  // ── Hoạt ảnh ─────────────────────────────────────────────────────────
  const ban = React.useRef<Ban | null>(null);
  const aKl = useChay((p) => ban.current?.dat('kl', p));
  const aRa = useChay((p) => ban.current?.dat('ra', p));
  const aDc = useChay((p) => ban.current?.dat('dc', p));
  const aMm = useChay((p) => ban.current?.dat('mm', p));
  const aHl = useChay((p) => ban.current?.dat('hl', p));
  const chay: Record<Tram, ReturnType<typeof useChay>> = { kl: aKl, ra: aRa, dc: aDc, mm: aMm, hl: aHl };
  const [the, setThe] = React.useState<Tram | 'all' | 'phieu'>('all');
  const [hai, setHai] = React.useState(false);                       // true: máy không có WebGL, dùng hình 2D
  const [gd2Mo, setGd2Mo] = React.useState(false);

  React.useEffect(() => {
    aKl.datLai(); aRa.datLai(); aDc.datLai(); aMm.datLai(); aHl.datLai(); setGd2Mo(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lo?.id]);

  const soDongKl = Math.floor(aKl.tienDo * (sl?.khoiLuong.length ?? 0));
  const soDongHl = Math.floor(aHl.tienDo * (sl?.hl1.length ?? 0));
  const acidPhut = dongRa?.giaiDoan?.acidPhut ?? 0;
  const raMax = kqRa ? Math.max(kqRa.lonNhat, kqRa.gioiHan) * 1.05 : 10;
  const phutCua = React.useCallback(
    (p: number) => (acidPhut ? Math.max(0, (p - P_ACID) / (1 - P_ACID)) : p) * raMax,
    [acidPhut, raMax],
  );
  const phutRa = phutCua(aRa.tienDo);
  const lucEp = kqDc ? aDc.tienDo * kqDc.st.mean : 0;
  // Nhiệt độ môi trường lấy theo dòng của loại viên; dòng nào không ghi riêng thì theo máy (37 °C).
  const nhietDo = dongRa?.moiTruong.match(/(\d+(?:–\d+)?)\s*°C/)?.[1] ?? String(ghRa?.nhietDoC ?? 37);
  const coDia = /có đĩa/.test(`${dongRa?.moiTruong} ${dongRa?.giaiDoan?.demMoiTruong ?? ''}`);

  const duLieu = React.useMemo<DuLieu3D | null>(() => {
    if (!lo || !sl || !kqKl || !kqRa || !kqDc || !ghMm || !ghRa) return null;
    return {
      maLo: lo.maLo, vien: hinhVien(lo),
      khoiLuong: sl.khoiLuong, klTb: kqKl.st.mean,
      klMuc: kqKl.lech.map((d) => (Math.abs(d) > kqKl.band.phanTram * 2 ? 2 : Math.abs(d) > kqKl.band.phanTram ? 1 : 0)),
      raPhut: sl.raPhut, raGioiHan: kqRa.gioiHan, phut: phutCua, acid: acidPhut, pAcid: P_ACID,
      nhietDo, chuKy: ghRa.chuKyMoiPhut[1], dia: coDia,
      doCung: sl.doCung, dcTb: kqDc.st.mean, lucMax: Math.max(kqDc.hi, kqDc.st.max),
      soVienMm: sl.soVienMm, matPhanTram: sl.matPhanTram, vong: ghMm.soVongQuay, tocDo: ghMm.tocDoVongPhut,
      hl1: sl.hl1, hl2: sl.hl2,
    };
  }, [lo, sl, kqKl, kqRa, kqDc, ghMm, ghRa, phutCua, acidPhut, nhietDo, coDia]);
  React.useEffect(() => { ban.current?.gd2(gd2Mo); }, [gd2Mo, duLieu]);

  const itDong = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lam = (k: Tram) => { if (itDong()) chay[k].datXong(); else chay[k].bat(MS[k]); };
  const chayHet = () => {
    setThe('all');
    (Object.keys(chay) as Tram[]).forEach((k) => { if (itDong()) chay[k].datXong(); else chay[k].bat(9000); });
  };
  const boQua = () => (Object.keys(chay) as Tram[]).forEach((k) => { if (chay[k].dangChay) chay[k].datXong(); });
  // Chạm máy lần đầu để lại gần, chạm lần nữa để bấm chạy.
  const cham = (k: Tram) => { if (the !== k) setThe(k); else if (!chay[k].dangChay && !chay[k].xong) lam(k); };

  // Giai đoạn 1 đạt là xong. Giai đoạn 1 trượt thì phải thử tiếp 20 đơn vị mới
  // kết luận được — chưa thử thì chưa có kết luận (null), không vội phán.
  const datHamLuong: boolean | null = kqHl ? (kqHl.dat1 ? true : gd2Mo ? kqHl.dat2 : null) : null;

  const xongHet = aKl.xong && aRa.xong && aDc.xong && aMm.xong && aHl.xong && datHamLuong !== null;
  const datHet = Boolean(kqKl?.dat && kqRa?.dat && kqMm?.dat && datHamLuong);

  // ── Phần luyện tập ───────────────────────────────────────────────────
  const CHI_TIEU = [
    { id: 'khoi-luong', ten: 'Độ đồng đều khối lượng' },
    { id: 'ra', ten: 'Độ rã' },
    { id: 'mai-mon', ten: 'Độ mài mòn' },
    { id: 'ham-luong', ten: 'Độ đồng đều hàm lượng' },
    { id: 'khong-co', ten: 'Không có chỉ tiêu nào không đạt' },
  ];
  const [chonChiTieu, setChonChiTieu] = React.useState<string>('');
  const [chonNn, setChonNn] = React.useState<string[]>([]);
  const [daNop, setDaNop] = React.useState(false);

  React.useEffect(() => { setChonChiTieu(''); setChonNn([]); setDaNop(false); }, [lo?.id]);

  const dapAnChiTieu = lo?.loiChiTieu ?? 'khong-co';
  const dsNn = lo?.nguyenNhan ?? [];
  const nopBai = () => {
    if (!chonChiTieu) { say('Chọn chỉ tiêu không đạt trước đã.'); return; }
    const dungChiTieu = chonChiTieu === dapAnChiTieu;
    const dungNn = dsNn.filter((n) => n.dung === chonNn.includes(n.id)).length;
    const tong = 1 + dsNn.length;
    const dung = (dungChiTieu ? 1 : 0) + dungNn;
    const diem = Math.round((dung / tong) * 100);
    setDaNop(true);
    markSpaceDone(ALIAS);
    submitAttempt({
      version: ALIAS,
      score: diem,
      correct: dung,
      total: tong,
      details: {
        maLo: lo?.maLo,
        chonChiTieu,
        dapAnChiTieu,
        chonNguyenNhan: chonNn,
        ketQua: { khoiLuong: kqKl?.dat, ra: kqRa?.dat, maiMon: kqMm?.dat, hamLuong: datHamLuong },
      },
    });
    say(dungChiTieu ? `Đúng chỉ tiêu — ${diem} điểm.` : `Chưa đúng chỉ tiêu — ${diem} điểm.`);
  };

  if (!lo || !sl || !ghKl || !ghRa || !ghMm || !ghHl || !kqKl || !kqRa || !kqDc || !kqMm || !kqHl) {
    return (
      <SimShell accent="#0284c7" backHref="/space?b=lab_qc&domain=pharmacy" backLabel="PTN Kiểm nghiệm" title="Kiểm nghiệm viên nén">
        <SimPanel title="Chưa có nội dung">Chưa nạp được danh mục lô và bảng giới hạn.</SimPanel>
      </SimShell>
    );
  }

  const TRAM: { id: Tram; ten: string; dat: boolean | null }[] = [
    { id: 'kl', ten: 'Khối lượng', dat: aKl.xong ? kqKl.dat : null },
    { id: 'ra', ten: 'Độ rã', dat: aRa.xong ? kqRa.dat : null },
    { id: 'dc', ten: 'Độ cứng', dat: aDc.xong ? kqDc.trongTcCoSo : null },
    { id: 'mm', ten: 'Mài mòn', dat: aMm.xong ? kqMm.dat : null },
    { id: 'hl', ten: 'Hàm lượng', dat: aHl.xong ? datHamLuong : null },
  ];
  const dangChay = TRAM.some((t) => chay[t.id].dangChay);
  const nut = (k: Tram, chu: string) => (
    <div className={s.btnRow}>
      <SimButton primary={!chay[k].xong} onClick={() => (chay[k].dangChay ? chay[k].datXong() : lam(k))}>
        {chay[k].dangChay ? 'Xem kết quả ngay' : chay[k].xong ? 'Làm lại' : chu}
      </SimButton>
    </div>
  );

  return (
    <SimShell full
      accent="#38bdf8"
      backHref="/space?b=lab_qc&domain=pharmacy"
      backLabel="PTN Kiểm nghiệm"
      title="Kiểm nghiệm viên nén"
      status={
        xongHet
          ? { text: datHet ? 'Lô ĐẠT' : 'Lô KHÔNG ĐẠT', tone: datHet ? 'ok' : 'bad' }
          : undefined
      }
      hint={
        <>
          Chọn lô, chạm từng máy để thử đủ các chỉ tiêu, đọc số liệu, đối chiếu giới hạn dược điển rồi mở
          “Phiếu” để kết luận. Cùng một mã lô thì bộ số luôn giống nhau, nên bạn và giảng viên đối chiếu lại được.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Căn cứ chuyên môn.</b> Độ đồng đều khối lượng: Ph.Eur. 2.9.5 (cân riêng 20 đơn vị,
          Bảng 2.9.5.-1; không quá 2 viên lệch quá tỷ lệ trong bảng và không viên nào lệch quá gấp
          đôi tỷ lệ đó). Độ rã: Ph.Eur. 2.9.1 và chuyên luận Tablets (giỏ 6 ống, 37 ± 2 °C, 29–32
          chu kỳ/phút, hành trình 55 ± 2 mm; viên không bao 15 phút, bao phim 30 phút, bao khác 60
          phút, bao tan trong ruột 2 giờ trong acid hydrocloric 0,1 M rồi 60 phút trong đệm
          phosphat pH 6,8, viên sủi 5 phút, viên phân tán 3 phút). Độ mài mòn: Ph.Eur. 2.9.7 (viên
          ≤ 650 mg lấy mẫu gần 6,5 g, viên nặng hơn lấy 10 viên; quay 100 vòng ở 25 ± 1 vòng/phút;
          mất khối lượng không quá 1,0 %). Độ cứng: Ph.Eur. 2.9.8 (đo 10 viên, báo cáo lực trung
          bình, nhỏ nhất, lớn nhất tính bằng newton — <b>chuyên luận không đặt ngưỡng đạt/không
          đạt</b>, ngưỡng trong bài là tiêu chuẩn cơ sở của nhà máy). Độ đồng đều hàm lượng:
          USP &lt;905&gt; (AV = |M − X̄| + k·s; k = 2,4 với 10 đơn vị và 2,0 với 30 đơn vị;
          L1 = 15,0; L2 = 25,0). <b>Dược điển Việt Nam V hài hoà với các chuyên luận trên, nhưng số
          hiệu phụ lục tương ứng của DĐVN V thì chưa xác minh được</b> nên trang chỉ dẫn số hiệu
          Ph.Eur./USP. <b>Đây là mô phỏng dạy học:</b> toàn bộ số liệu do máy sinh từ mã lô, không
          thay thế dược điển, tiêu chuẩn thành phẩm hay phiếu kiểm nghiệm thật.
          {!tuDb && <> <i>(Đang dùng bộ dữ liệu dự phòng — chưa nạp được nội dung từ máy chủ.)</i></>}
        </>
      }
    >
      <div className={s.phong}>
        <div className={s.san}>
          {hai ? (
            <div className={s.hinh2d}>
              {the === 'ra' ? (
                <GioRa tienDo={aRa.tienDo} thoiGianPhut={phutRa} thoiGianRa={aRa.tienDo > 0 ? sl.raPhut : []}
                  nhietDo={nhietDo} chuKyMoiPhut={ghRa.chuKyMoiPhut[1]} />
              ) : the === 'dc' ? (
                <KepDoCung tienDo={aDc.tienDo} lucN={lucEp} lucToiDaN={Math.max(kqDc.hi, kqDc.st.max)} />
              ) : the === 'mm' ? (
                <TrongMaiMon tienDo={aMm.tienDo} soVien={sl.soVienMm} soVongTong={ghMm.soVongQuay} />
              ) : (
                <p>Máy này không chạy được hình 3D nên phòng dùng hình phẳng. Số liệu và cách chấm vẫn như nhau.</p>
              )}
            </div>
          ) : (
            <Ban3D className={s.khung3d} ban={ban} duLieu={duLieu} nhin={the === 'phieu' ? 'all' : the} onPick={cham} onLoi={() => setHai(true)} />
          )}
          <label className={s.chonLo}>
            <span>Lô</span>
            <select value={lo.id} onChange={(e) => setLoId(e.target.value)} aria-label="Chọn lô viên nén">
              {dsLo.map((l) => <option key={l.id} value={l.id}>{l.maLo} · {l.ten}</option>)}
            </select>
          </label>
          {the !== 'all' && the !== 'phieu' && !hai ? (
            <button type="button" className={s.caBan} onClick={() => setThe('all')}>Cả bàn</button>
          ) : null}
        </div>

        <nav className={s.the} aria-label="Các phép thử">
          {TRAM.map((t, i) => (
            <button key={t.id} type="button" aria-pressed={the === t.id} onClick={() => setThe(t.id)}
              data-kq={chay[t.id].dangChay ? 'chay' : !chay[t.id].xong ? '' : t.dat == null ? 'chay' : t.dat ? 'dat' : 'hong'}>
              <i aria-hidden="true">{i + 1}</i>{t.ten}
            </button>
          ))}
          <button type="button" aria-pressed={the === 'phieu'} onClick={() => setThe('phieu')} data-kq="">Phiếu</button>
        </nav>

        <div className={s.bang} key={the}>
          {the === 'all' && (
            <>
              <h2>{lo.ten}</h2>
              <div className={s.btnRow}>
                {dangChay
                  ? <SimButton primary onClick={boQua}>Xem kết quả ngay</SimButton>
                  : <SimButton primary={!xongHet} onClick={chayHet}>Chạy cả năm máy</SimButton>}
                {xongHet && <SimButton primary onClick={() => setThe('phieu')}>Mở phiếu kiểm nghiệm</SimButton>}
              </div>
              <SimReadout
                cells={[
                  { label: 'Loại viên', value: <span className={s.vua}>{dongRa?.ten ?? lo.loaiVien}</span> },
                  { label: 'Khối lượng danh nghĩa', value: `${fmt(lo.khoiLuongTbMg, 0)} mg` },
                  { label: 'Hàm lượng ghi nhãn', value: `${String(lo.hamLuongNhanMg).replace('.', ',')} mg` },
                ]}
              />
              <p className={s.dan}>Chạm một máy trên bàn để làm phép thử đó.</p>
              <div className={s.note}>{lo.ghiChu}</div>
            </>
          )}

          {the === 'kl' && (
            <>
              <h2>Độ đồng đều khối lượng</h2>
              {nut('kl', `Cân riêng ${ghKl.soVien} viên`)}
              <SimReadout
                cells={[
                  { label: 'Đã cân', value: `${soDongKl}/${ghKl.soVien}` },
                  { label: 'Trung bình', value: aKl.xong ? `${fmt(kqKl.st.mean, 1)} mg` : '—', tone: 'accent' },
                  { label: 'Độ lệch chuẩn', value: aKl.xong ? `${fmt(kqKl.st.sd, 2)} mg` : '—' },
                  { label: 'RSD', value: aKl.xong ? `${fmt(kqKl.st.rsd, 2)} %` : '—' },
                  { label: 'Giới hạn', value: aKl.xong ? `± ${fmt(kqKl.band.phanTram, 1)} %` : '—', tone: 'warn' },
                ]}
              />
              {aKl.xong && (
                <div className={`${s.ketLuan} ${kqKl.dat ? s.klOk : s.klBad}`}>
                  Trung bình {fmt(kqKl.st.mean, 1)} mg thuộc dòng “{kqKl.band.mo}”, giới hạn ± {fmt(kqKl.band.phanTram, 1)} %.
                  Có <b>{kqKl.quaL}</b> viên lệch quá giới hạn, <b>{kqKl.qua2L}</b> viên lệch quá gấp đôi
                  (± {fmt(kqKl.band.phanTram * 2, 1)} %). <b>{kqKl.dat ? '→ ĐẠT' : '→ KHÔNG ĐẠT'}.</b>
                </div>
              )}
              {soDongKl > 0 && <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr><th>Viên</th><th>Khối lượng (mg)</th><th>Chênh lệch (%)</th><th>Đánh giá</th></tr>
              </thead>
              <tbody>
                {sl.khoiLuong.slice(0, soDongKl).map((m, i) => {
                  const d = kqKl.lech[i];
                  const qua2 = Math.abs(d) > kqKl.band.phanTram * 2;
                  const qua = Math.abs(d) > kqKl.band.phanTram;
                  return (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{fmt(m, 1)}</td>
                      <td className={qua ? s.bad : s.ok}>{d > 0 ? '+' : ''}{fmt(d, 2)}</td>
                      <td className={qua2 ? s.bad : qua ? s.warn : s.ok}>
                        {qua2 ? 'quá gấp đôi' : qua ? 'quá giới hạn' : 'trong giới hạn'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
              </div>}
              <details className={s.them}><summary>Quy tắc</summary>{ghKl.quyTacDat} ({ghKl.nguon})</details>
            </>
          )}

          {the === 'ra' && (
            <>
              <h2>Độ rã</h2>
              {nut('ra', `Hạ giỏ ${ghRa.soOng} ống`)}
              <SimReadout
                cells={[
                  { label: 'Giới hạn', value: `${kqRa.gioiHan} phút`, tone: 'warn' },
                  { label: 'Rã lâu nhất', value: aRa.xong ? `${fmt(kqRa.lonNhat, 1)} phút` : '—', tone: 'accent' },
                  { label: 'Số ống đạt', value: aRa.xong ? `${kqRa.soDat}/${ghRa.soOng}` : '—' },
                ]}
              />
            {aRa.tienDo > 0 && (
              <table className={s.table} style={{ marginTop: 8 }}>
                <thead><tr><th>Ống</th>{sl.raPhut.map((_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
                <tbody>
                  <tr>
                    <td className={s.left}>Phút</td>
                    {sl.raPhut.map((t, i) => (
                      <td key={i} className={t <= kqRa.gioiHan ? s.ok : s.bad}>
                        {phutRa >= t ? fmt(t, 1) : '…'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            )}
              {aRa.xong && (
                <div className={`${s.ketLuan} ${kqRa.dat ? s.klOk : s.klBad}`}>
                  {kqRa.soDat}/{ghRa.soOng} viên rã trong {kqRa.gioiHan} phút. <b>{kqRa.dat ? '→ ĐẠT' : '→ KHÔNG ĐẠT'}.</b>
                </div>
              )}
            {dongRa?.giaiDoan && (
              <div className={s.note}>
                <b>Thử hai giai đoạn.</b> Giai đoạn acid: {dongRa.giaiDoan.acidPhut} phút trong{' '}
                {dongRa.giaiDoan.acidMoiTruong}. Giai đoạn đệm: {dongRa.giaiDoan.demPhut} phút trong{' '}
                {dongRa.giaiDoan.demMoiTruong}.{' '}
                {aRa.xong && (kqRa.acidDat
                  ? <span className={s.ok}>Sau 2 giờ trong acid viên còn nguyên — đạt giai đoạn acid.</span>
                  : <span className={s.bad}>Viên đã rã ngay trong giai đoạn acid — hỏng lớp bao tan trong ruột.</span>)}
              </div>
            )}
              <details className={s.them}><summary>Quy tắc</summary>Môi trường: {dongRa?.moiTruong}. {ghRa.quyTacDat} ({ghRa.nguon})</details>
            </>
          )}

          {the === 'dc' && (
            <>
              <h2>Độ cứng</h2>
              {nut('dc', `Ép ${ghDc?.soVien ?? 10} viên tới khi vỡ`)}
              <SimReadout
                cells={[
                  { label: 'Lực trung bình', value: aDc.xong ? `${fmt(kqDc.st.mean, 0)} N` : '—', tone: 'accent' },
                  { label: 'Nhỏ nhất', value: aDc.xong ? `${fmt(kqDc.st.min, 0)} N` : '—' },
                  { label: 'Lớn nhất', value: aDc.xong ? `${fmt(kqDc.st.max, 0)} N` : '—' },
                ]}
              />
              {aDc.xong && (
                <div className={`${s.ketLuan} ${kqDc.trongTcCoSo ? s.klOk : s.klBad}`}>
                  Báo cáo: trung bình {fmt(kqDc.st.mean, 0)} N, từ {fmt(kqDc.st.min, 0)} N đến {fmt(kqDc.st.max, 0)} N.
                  Tiêu chuẩn cơ sở của nhà máy cho lô này là {kqDc.lo}–{kqDc.hi} N
                  → <b>{kqDc.trongTcCoSo ? 'trong tiêu chuẩn cơ sở' : 'ngoài tiêu chuẩn cơ sở'}</b>.
                </div>
              )}
              <div className={s.note}>
                {ghDc?.ghiChuDuocDien} Ngưỡng {kqDc.lo}–{kqDc.hi} N là <b>tiêu chuẩn cơ sở</b> giả định của nhà máy trong
                bài tập. ({ghDc?.nguon})
              </div>
            </>
          )}

          {the === 'mm' && (
            <>
              <h2>Độ mài mòn</h2>
              {nut('mm', `Quay ${ghMm.soVongQuay} vòng`)}
              <SimReadout
                cells={[
                  { label: 'Số viên lấy mẫu', value: `${sl.soVienMm}` },
                  { label: 'Trước khi quay', value: `${fmt(sl.mTruoc, 3)} g` },
                  { label: 'Sau khi quay', value: aMm.xong ? `${fmt(sl.mSau, 3)} g` : '—' },
                  { label: 'Mất', value: aMm.xong ? `${fmt(sl.matPhanTram, 2)} %` : '—', tone: aMm.xong ? (kqMm.dat ? 'ok' : 'bad') : 'neutral' },
                ]}
              />
              {aMm.xong && (
                <div className={`${s.ketLuan} ${kqMm.dat ? s.klOk : s.klBad}`}>
                  Mất {fmt(sl.matPhanTram, 2)} % khối lượng, giới hạn {fmt(ghMm.gioiHanPhanTram, 1)} %.{' '}
                  <b>{kqMm.dat ? '→ ĐẠT' : '→ KHÔNG ĐẠT'}.</b>
                </div>
              )}
              <details className={s.them}><summary>Quy tắc</summary>
                Cỡ mẫu: viên {lo.khoiLuongTbMg <= ghMm.nguongKhoiLuongVienMg ? `≤ ${ghMm.nguongKhoiLuongVienMg} mg nên lấy số viên gần nhất với ${fmt(ghMm.khoiLuongMauG, 1)} g` : `> ${ghMm.nguongKhoiLuongVienMg} mg nên lấy ${ghMm.soVienNeuVienNang} viên`}.
                {' '}{ghMm.quyTacDat} ({ghMm.nguon})
              </details>
            </>
          )}

          {the === 'hl' && (
            <>
              <h2>Độ đồng đều hàm lượng</h2>
              {nut('hl', `Định lượng riêng ${ghHl.nGiaiDoan1} viên`)}
              <SimReadout
                cells={[
                  { label: 'Đã định lượng', value: `${soDongHl}/${ghHl.nGiaiDoan1}` },
                  { label: 'Trung bình X̄', value: aHl.xong ? `${fmt(kqHl.gd1.X, 2)} %` : '—', tone: 'accent' },
                  { label: 'Độ lệch chuẩn s', value: aHl.xong ? `${fmt(kqHl.gd1.sd, 2)}` : '—' },
                  { label: 'M', value: aHl.xong ? `${fmt(kqHl.gd1.M, 2)} %` : '—' },
                  { label: 'AV', value: aHl.xong ? `${fmt(kqHl.gd1.av, 2)}` : '—', tone: aHl.xong ? (kqHl.dat1 ? 'ok' : 'bad') : 'neutral' },
                  { label: 'Giới hạn L1', value: `${fmt(ghHl.L1, 1)}`, tone: 'warn' },
                ]}
              />
              {aHl.xong && (
                <div className={`${s.ketLuan} ${kqHl.dat1 ? s.klOk : s.klBad}`}>
                  {ghHl.congThuc} = |{fmt(kqHl.gd1.M, 2)} − {fmt(kqHl.gd1.X, 2)}| + {fmt(ghHl.kGiaiDoan1, 1)} × {fmt(kqHl.gd1.sd, 2)} = <b>{fmt(kqHl.gd1.av, 2)}</b>.{' '}
                  {kqHl.dat1
                    ? <>AV ≤ L1 = {fmt(ghHl.L1, 1)} → <b>ĐẠT ngay giai đoạn 1</b>.</>
                    : <>AV &gt; L1 = {fmt(ghHl.L1, 1)} → phải thử thêm 20 đơn vị (giai đoạn 2).</>}
                </div>
              )}
            {aHl.xong && kqHl.canGd2 && (
              <>
                <div className={s.btnRow}>
                  <SimButton primary={!gd2Mo} onClick={() => setGd2Mo(true)}>
                    Thử thêm 20 đơn vị (giai đoạn 2)
                  </SimButton>
                </div>
                {gd2Mo && (
                  <div className={`${s.ketLuan} ${kqHl.dat2 ? s.klOk : s.klBad}`}>
                    Trên 30 đơn vị: X̄ = {fmt(kqHl.gd2.X, 2)} %, s = {fmt(kqHl.gd2.sd, 2)},
                    M = {fmt(kqHl.gd2.M, 2)} %, k = {fmt(ghHl.kGiaiDoan2, 1)} →{' '}
                    AV = <b>{fmt(kqHl.gd2.av, 2)}</b>. Số đơn vị nằm ngoài khoảng
                    ± {fmt(ghHl.L2, 1)} % quanh M: <b>{kqHl.ngoaiL2}</b>.{' '}
                    <b>{kqHl.dat2 ? '→ ĐẠT' : '→ KHÔNG ĐẠT'}.</b>
                  </div>
                )}
              </>
            )}
              {soDongHl > 0 && <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>Đơn vị</th><th>Hàm lượng (% so với nhãn)</th></tr></thead>
              <tbody>
                {sl.hl1.slice(0, soDongHl).map((x, i) => (
                  <tr key={i}><td>{i + 1}</td><td>{fmt(x, 1)}</td></tr>
                ))}
                {gd2Mo && sl.hl2.map((x, i) => (
                  <tr key={`b${i}`}><td>{sl.hl1.length + i + 1}</td><td>{fmt(x, 1)}</td></tr>
                ))}
              </tbody>
            </table>
              </div>}
              <details className={s.them}><summary>Quy tắc</summary>{ghHl.quyTacM} {ghHl.quyTacDat} ({ghHl.nguon})</details>
            </>
          )}

          {the === 'phieu' && (
            <>
              <h2>Phiếu kiểm nghiệm lô {lo.maLo}</h2>
              {!xongHet && (
                <div className={s.btnRow}>
                  {dangChay
                    ? <SimButton primary onClick={boQua}>Xem kết quả ngay</SimButton>
                    : <SimButton primary onClick={chayHet}>Chạy cả năm máy</SimButton>}
                </div>
              )}
        <table className={s.phieu}>
          <thead>
            <tr><th>Chỉ tiêu</th><th>Kết quả</th><th>Giới hạn</th><th>Kết luận</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Độ đồng đều khối lượng</td>
              <td>{aKl.xong ? `TB ${fmt(kqKl.st.mean, 1)} mg · RSD ${fmt(kqKl.st.rsd, 2)} % · ${kqKl.quaL} viên quá giới hạn` : '—'}</td>
              <td>± {fmt(kqKl.band.phanTram, 1)} %, tối đa 2 viên</td>
              <td>{aKl.xong ? <span className={`${s.chip} ${kqKl.dat ? s.chipOk : s.chipBad}`}>{kqKl.dat ? 'Đạt' : 'Không đạt'}</span> : <span className={s.chip}>chưa thử</span>}</td>
            </tr>
            <tr>
              <td>Độ rã</td>
              <td>{aRa.xong ? `rã lâu nhất ${fmt(kqRa.lonNhat, 1)} phút` : '—'}</td>
              <td>≤ {kqRa.gioiHan} phút, cả 6 viên</td>
              <td>{aRa.xong ? <span className={`${s.chip} ${kqRa.dat ? s.chipOk : s.chipBad}`}>{kqRa.dat ? 'Đạt' : 'Không đạt'}</span> : <span className={s.chip}>chưa thử</span>}</td>
            </tr>
            <tr>
              <td>Độ cứng</td>
              <td>{aDc.xong ? `${fmt(kqDc.st.mean, 0)} N (${fmt(kqDc.st.min, 0)}–${fmt(kqDc.st.max, 0)} N)` : '—'}</td>
              <td>{kqDc.lo}–{kqDc.hi} N (tiêu chuẩn cơ sở)</td>
              <td>{aDc.xong ? <span className={`${s.chip} ${kqDc.trongTcCoSo ? s.chipOk : s.chipBad}`}>{kqDc.trongTcCoSo ? 'Trong TCCS' : 'Ngoài TCCS'}</span> : <span className={s.chip}>chưa thử</span>}</td>
            </tr>
            <tr>
              <td>Độ mài mòn</td>
              <td>{aMm.xong ? `mất ${fmt(sl.matPhanTram, 2)} %` : '—'}</td>
              <td>≤ {fmt(ghMm.gioiHanPhanTram, 1)} %</td>
              <td>{aMm.xong ? <span className={`${s.chip} ${kqMm.dat ? s.chipOk : s.chipBad}`}>{kqMm.dat ? 'Đạt' : 'Không đạt'}</span> : <span className={s.chip}>chưa thử</span>}</td>
            </tr>
            <tr>
              <td>Độ đồng đều hàm lượng</td>
              <td>{aHl.xong ? `AV = ${fmt(kqHl.dat1 || !gd2Mo ? kqHl.gd1.av : kqHl.gd2.av, 2)}` : '—'}</td>
              <td>AV ≤ {fmt(ghHl.L1, 1)}</td>
              <td>{!aHl.xong ? <span className={s.chip}>chưa thử</span>
                : datHamLuong == null ? <span className={s.chip}>chờ giai đoạn 2</span>
                  : <span className={`${s.chip} ${datHamLuong ? s.chipOk : s.chipBad}`}>{datHamLuong ? 'Đạt' : 'Không đạt'}</span>}</td>
            </tr>
          </tbody>
        </table>
        <div className={`${s.ketLuan} ${!xongHet ? s.klCho : datHet ? s.klOk : s.klBad}`}>
          {!xongHet
            ? 'Chạy đủ các chỉ tiêu rồi mới kết luận được cho cả lô.'
            : <>Kết luận chung lô <b>{lo.maLo}</b>: <b>{datHet ? 'ĐẠT' : 'KHÔNG ĐẠT'}</b>. Độ cứng chỉ là
              chỉ tiêu tham khảo theo tiêu chuẩn cơ sở nên không tính vào kết luận này.</>}
        </div>
              <h2>Chỉ tiêu không đạt và nguyên nhân bào chế</h2>
        {!xongHet && (
          <div className={s.note}>
            Chạy hết các chỉ tiêu ở trên rồi hãy trả lời.
            {datHamLuong == null && aHl.xong && <> Riêng độ đồng đều hàm lượng còn chờ giai đoạn 2 —
              bấm “Thử thêm 20 đơn vị” ở máy số 5 thì mới kết luận được.</>}
          </div>
        )}
        <div style={{ marginTop: 10 }}>
          <b style={{ fontSize: 13 }}>Câu 1. Lô này không đạt ở chỉ tiêu nào?</b>
          <div style={{ marginTop: 8 }}>
            {CHI_TIEU.map((ct) => {
              const chon = chonChiTieu === ct.id;
              const lop = daNop
                ? ct.id === dapAnChiTieu ? s.chonDung : chon ? s.chonSai : ''
                : chon ? s.chonDung : '';
              return (
                <label key={ct.id} className={`${s.chon} ${lop}`}>
                  <input
                    type="radio"
                    name="chi-tieu"
                    checked={chon}
                    disabled={daNop || !xongHet}
                    onChange={() => setChonChiTieu(ct.id)}
                  />
                  <span>{ct.ten}</span>
                </label>
              );
            })}
          </div>
        </div>

        {dsNn.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <b style={{ fontSize: 13 }}>Câu 2. Nguyên nhân bào chế nào có thể gây ra lỗi đó? (chọn mọi ý đúng)</b>
            <div style={{ marginTop: 8 }}>
              {dsNn.map((n) => {
                const chon = chonNn.includes(n.id);
                const lop = daNop ? (n.dung ? s.chonDung : chon ? s.chonSai : '') : chon ? s.chonDung : '';
                return (
                  <label key={n.id} className={`${s.chon} ${lop}`}>
                    <input
                      type="checkbox"
                      checked={chon}
                      disabled={daNop || !xongHet}
                      onChange={() => setChonNn((v) => (chon ? v.filter((x) => x !== n.id) : [...v, n.id]))}
                    />
                    <span>{n.text}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className={s.btnRow}>
          <SimButton primary disabled={daNop || !xongHet} onClick={nopBai}>Nộp bài</SimButton>
          {daNop && <SimButton onClick={() => { setDaNop(false); setChonChiTieu(''); setChonNn([]); }}>Làm lại</SimButton>}
        </div>
        {daNop && (
          <div className={s.note}>
            Đáp án: {CHI_TIEU.find((c) => c.id === dapAnChiTieu)?.ten}. Ô viền xanh là ý đúng, ô
            viền đỏ là ý bạn chọn nhầm.
          </div>
        )}
              <details className={s.them}><summary>Bảng tra giới hạn</summary>
        <table className={s.table}>
          <thead><tr><th className={s.left}>Khối lượng trung bình của viên</th><th>Chênh lệch cho phép</th></tr></thead>
          <tbody>
            {ghKl.bang.map((b) => (
              <tr key={b.id}>
                <td className={s.left}>{b.mo}</td>
                <td className={b.id === kqKl.band.id ? s.warn : ''}>± {fmt(b.phanTram, 1)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className={s.table} style={{ marginTop: 14 }}>
          <thead><tr><th className={s.left}>Loại viên</th><th className={s.left}>Môi trường</th><th>Thời gian tối đa</th></tr></thead>
          <tbody>
            {ghRa.bang.map((b) => (
              <tr key={b.id}>
                <td className={s.left}>{b.ten}</td>
                <td className={s.left}>{b.moiTruong}</td>
                <td className={b.loaiVien === lo.loaiVien ? s.warn : ''}>
                  {b.giaiDoan
                    ? `${b.giaiDoan.acidPhut} phút acid + ${b.giaiDoan.demPhut} phút đệm`
                    : `${b.phutToiDa} phút`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={s.note}>Nguồn: {ghKl.nguon}; {ghRa.nguon}; {ghMm.nguon}; {ghHl.nguon}; {ghDc?.nguon}.</div>
              </details>
            </>
          )}
        </div>
      </div>
    </SimShell>
  );
}
