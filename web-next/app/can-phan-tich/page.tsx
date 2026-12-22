'use client';

// ─────────────────────────────────────────────────────────────────────────
// Phòng mô phỏng: CÂN PHÂN TÍCH VÀ PHA DUNG DỊCH CHUẨN
// Toà PTN Kiểm nghiệm, trường Dược.
//
// Hai chặng: (1) cân chính xác chất chuẩn gốc trên cân 4 số lẻ, (2) chuyển
// định lượng sang bình định mức rồi tính nồng độ thực và sai số.
//
// Nội dung học (chất chuẩn, dung sai bình định mức, thao tác, đề bài) nằm ở
// DB — collection 'pharm-can-phan-tich', nguồn seed là
// public/js/scenarios/_data/pharm-can-phan-tich.js. Chỉ công thức toán và mô
// hình sai số nằm trong file này.
// ─────────────────────────────────────────────────────────────────────────

import * as React from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast,
} from '@/components/sim/SimShell';
import { clamp, fetchContent, fmt, gauss, markSpaceDone, round, rngOf, submitAttempt } from '@/lib/sim';
import s from './can-phan-tich.module.css';

const ALIAS = 'can-phan-tich';
const COLLECTION = 'pharm-can-phan-tich';

// ── Kiểu dữ liệu nội dung ───────────────────────────────────────────────
type Can = {
  id: string; kind: 'can'; ten: string; moTa: string;
  buocChiaMg: number; doLapLaiMg: number; taiToiDaG: number;
  ghiChuGioiHan: string; nguon: string;
};
type ChatChuan = {
  id: string; kind: 'chat-chuan'; ten: string; dang: string; doTinhKhiet: number;
  hutAmMgPhut: number; khoiLuongCanMg: number; binhDinhMucMl: number;
  dungMoi: string; nongDoDanhNghia: number; donViNongDo: string; ghiChu: string;
};
type Binh = {
  id: string; kind: 'binh-dinh-muc'; dungTichMl: number; dungSaiMl: number;
  dungSaiPhanTram: number; duongKinhCoMm: number; nguon: string;
};
type ThaoTac = { id: string; kind: 'thao-tac'; nhom: string; nhan: string; moTa: string; hauQuaNeuSai: string };
type BaiLuyen = {
  id: string; kind: 'bai-luyen'; chatChuanId: string; de: string; nongDoYeuCau: number;
  donVi: string; theTichMl: number; saiSoChoPhepPhanTram: number; ghiChu: string;
};
type Item = Can | ChatChuan | Binh | ThaoTac | BaiLuyen;

// Bộ dự phòng tối thiểu — dùng khi DB chưa seed collection này. Giữ đúng một
// chất chuẩn, một bình và một đề để trang vẫn chạy được, không hơn.
const DU_PHONG: Item[] = [
  {
    id: 'can-4-so', kind: 'can', ten: 'Cân phân tích 4 số lẻ',
    moTa: 'Cân hiển thị tới 0,1 mg, có cửa chắn gió và bọt thuỷ chỉnh thăng bằng.',
    buocChiaMg: 0.1, doLapLaiMg: 0.035, taiToiDaG: 220,
    ghiChuGioiHan: 'USP <41>: m_min = 2000 × s; nếu s < 0,41 × d thì m_min = 820 × d.',
    nguon: 'USP General Chapter <41> Balances',
  },
  {
    id: 'cc-paracetamol', kind: 'chat-chuan', ten: 'Paracetamol chuẩn',
    dang: 'Bột kết tinh trắng', doTinhKhiet: 99.7, hutAmMgPhut: 0.02,
    khoiLuongCanMg: 100, binhDinhMucMl: 100, dungMoi: 'Methanol',
    nongDoDanhNghia: 1, donViNongDo: 'mg/mL', ghiChu: 'Ít hút ẩm.',
  },
  {
    id: 'bdm-100', kind: 'binh-dinh-muc', dungTichMl: 100, dungSaiMl: 0.08,
    dungSaiPhanTram: 0.08, duongKinhCoMm: 12, nguon: 'USP <31> — bình định mức loại A',
  },
  {
    id: 'bl-para-1', kind: 'bai-luyen', chatChuanId: 'cc-paracetamol',
    de: 'Pha 100 mL dung dịch chuẩn gốc paracetamol nồng độ 1,000 mg/mL trong methanol.',
    nongDoYeuCau: 1, donVi: 'mg/mL', theTichMl: 100, saiSoChoPhepPhanTram: 1,
    ghiChu: 'Ngưỡng sai số 1,0 % là ngưỡng bài tập, không phải giới hạn dược điển.',
  },
];

// ── Mô hình sai số ──────────────────────────────────────────────────────
// Khối lượng bì (mg) của vật đựng.
const BI = { giay: 320, coc: 14_500 };

/** Số đọc trên màn hình cân, đã gộp mọi nguồn sai số rồi làm tròn theo bước chia. */
function soDocCan(opts: {
  thuc: number;          // khối lượng chất thật (mg)
  bi: number;            // khối lượng bì còn trên đĩa sau khi trừ bì (mg)
  can: Can;
  thangBang: boolean;
  cuaDong: boolean;
  chamTay: boolean;
  hutAmMg: number;
  onDinh: boolean;
  seed: string;
}): number {
  const { thuc, bi, can, thangBang, cuaDong, chamTay, hutAmMg, onDinh, seed } = opts;
  const rnd = rngOf(seed);
  // Cân nghiêng: lực không thẳng đứng → số đọc thấp đi một lượng gần như cố định.
  const lechThangBang = thangBang ? 0 : -0.55;
  // Tay trần chạm vào cốc: vân tay, hơi ẩm và tĩnh điện đều cộng thêm.
  const lechChamTay = chamTay ? 0.38 : 0;
  // Cửa chắn gió mở: nhiễu tăng gần chục lần so với độ lặp lại công bố.
  const sd = can.doLapLaiMg * (cuaDong ? 1 : 9);
  const nhieu = gauss(rnd, 0, sd);
  // Chưa ổn định: giá trị còn đang hội tụ, thường thấp hơn giá trị thật.
  const tong = thuc + bi + hutAmMg + lechThangBang + lechChamTay + nhieu;
  const hienThi = onDinh ? tong : tong * 0.985 - 0.4;
  return Math.round(hienThi / can.buocChiaMg) * can.buocChiaMg;
}

/** Khối lượng cân tối thiểu theo USP <41>. */
function khoiLuongToiThieu(can: Can): { mMin: number; sDung: number; theoSan: boolean } {
  const san = 0.41 * can.buocChiaMg;
  const theoSan = can.doLapLaiMg < san;
  const sDung = theoSan ? san : can.doLapLaiMg;
  return { mMin: 2000 * sDung, sDung, theoSan };
}

// ── Vẽ canvas ───────────────────────────────────────────────────────────
const CW = 460;

function veCan(
  c: CanvasRenderingContext2D,
  o: { thangBang: boolean; cuaDong: boolean; khoiChat: number; vatDung: 'giay' | 'coc' | null },
) {
  const H = 300;
  c.clearRect(0, 0, CW, H);

  // thân cân
  c.fillStyle = '#1e293b';
  c.strokeStyle = 'rgba(255,255,255,0.18)';
  c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(40, 40, 380, 230, 14); c.fill(); c.stroke();

  // buồng cân
  c.fillStyle = 'rgba(148,197,255,0.07)';
  c.beginPath(); c.roundRect(70, 58, 320, 150, 8); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.stroke();

  // đĩa cân
  c.fillStyle = '#94a3b8';
  c.beginPath(); c.ellipse(230, 192, 58, 11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#64748b';
  c.fillRect(226, 170, 8, 22);

  // vật đựng + chất
  if (o.vatDung === 'giay') {
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.moveTo(186, 170); c.lineTo(274, 170); c.lineTo(262, 150); c.lineTo(198, 150);
    c.closePath(); c.fill();
  } else if (o.vatDung === 'coc') {
    c.fillStyle = 'rgba(226,232,240,0.5)';
    c.strokeStyle = '#cbd5e1'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(198, 134, 64, 36, 4); c.fill(); c.stroke();
  }
  if (o.vatDung && o.khoiChat > 0) {
    const w = clamp(10 + Math.sqrt(o.khoiChat) * 2.6, 10, 52);
    const h = clamp(2 + Math.sqrt(o.khoiChat) * 0.9, 2, 20);
    const yDay = o.vatDung === 'giay' ? 160 : 168;
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.moveTo(230 - w / 2, yDay);
    c.quadraticCurveTo(230, yDay - h * 2.1, 230 + w / 2, yDay);
    c.closePath(); c.fill();
  }

  // cửa chắn gió
  c.fillStyle = o.cuaDong ? 'rgba(125,211,252,0.18)' : 'rgba(125,211,252,0.05)';
  c.strokeStyle = o.cuaDong ? '#7dd3fc' : 'rgba(248,113,113,0.8)';
  c.lineWidth = 2;
  c.setLineDash(o.cuaDong ? [] : [5, 4]);
  const cuaX = o.cuaDong ? 70 : 24;
  c.beginPath(); c.roundRect(cuaX, 58, 48, 150, 6); c.fill(); c.stroke();
  const cuaX2 = o.cuaDong ? 342 : 388;
  c.beginPath(); c.roundRect(cuaX2, 58, 48, 150, 6); c.fill(); c.stroke();
  c.setLineDash([]);

  // bọt thuỷ
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(392, 240, 15, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(392, 240, 6, 0, Math.PI * 2); c.stroke();
  c.fillStyle = o.thangBang ? '#34d399' : '#f87171';
  c.beginPath();
  c.arc(o.thangBang ? 392 : 400, o.thangBang ? 240 : 246, 5, 0, Math.PI * 2);
  c.fill();

  // nhãn
  c.fillStyle = 'rgba(255,255,255,0.65)';
  c.font = '11px Inter, system-ui, sans-serif';
  c.textAlign = 'left';
  c.fillText(o.cuaDong ? 'Cửa chắn gió: đóng' : 'Cửa chắn gió: ĐANG MỞ', 56, 288);
  c.textAlign = 'right';
  c.fillText(o.thangBang ? 'Thăng bằng' : 'CHƯA thăng bằng', 410, 288);
}

function veBinh(
  c: CanvasRenderingContext2D,
  o: { dungTichMl: number; dayLen: number; lechKhumMm: number; daThem: boolean; lacDao: number },
) {
  const H = 340;
  c.clearRect(0, 0, CW, H);
  const cx = 190;
  const vachY = 118;           // vị trí vạch mức trên canvas
  const coTop = 62, coDay = 196;
  const coW = 26;

  // cổ bình
  c.strokeStyle = '#cbd5e1'; c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(cx - coW / 2, coTop); c.lineTo(cx - coW / 2, coDay);
  c.moveTo(cx + coW / 2, coTop); c.lineTo(cx + coW / 2, coDay);
  c.stroke();
  // bầu bình
  c.beginPath();
  c.moveTo(cx - coW / 2, coDay);
  c.quadraticCurveTo(cx - 92, coDay + 16, cx - 86, 268);
  c.quadraticCurveTo(cx - 80, 300, cx, 300);
  c.quadraticCurveTo(cx + 80, 300, cx + 86, 268);
  c.quadraticCurveTo(cx + 92, coDay + 16, cx + coW / 2, coDay);
  c.stroke();

  // chất lỏng
  // lechKhumMm > 0 nghĩa là đáy mặt khum dừng CAO hơn vạch (thừa dung môi) →
  // trên canvas toạ độ y nhỏ đi.
  const mucY = o.daThem ? vachY - o.lechKhumMm * 3.2 : coDay + 26;
  c.save();
  c.beginPath();
  c.moveTo(cx - coW / 2 + 2, mucY);
  c.lineTo(cx - coW / 2 + 2, coDay);
  c.quadraticCurveTo(cx - 90, coDay + 16, cx - 84, 268);
  c.quadraticCurveTo(cx - 78, 298, cx, 298);
  c.quadraticCurveTo(cx + 78, 298, cx + 84, 268);
  c.quadraticCurveTo(cx + 90, coDay + 16, cx + coW / 2 - 2, coDay);
  c.lineTo(cx + coW / 2 - 2, mucY);
  c.closePath();
  const dam = 0.22 + Math.min(0.3, o.lacDao * 0.02);
  c.fillStyle = `rgba(56,189,248,${dam})`;
  c.fill();
  c.restore();

  // mặt khum (đáy cong lõm)
  c.strokeStyle = '#38bdf8'; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - coW / 2 + 2, mucY - 5);
  c.quadraticCurveTo(cx, mucY + 6, cx + coW / 2 - 2, mucY - 5);
  c.stroke();

  // vạch mức
  c.strokeStyle = '#fbbf24'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx - coW / 2 - 10, vachY); c.lineTo(cx + coW / 2 + 10, vachY); c.stroke();
  c.fillStyle = '#fbbf24';
  c.font = 'bold 11px Inter, system-ui, sans-serif';
  c.textAlign = 'left';
  c.fillText(`vạch ${o.dungTichMl} mL`, cx + coW / 2 + 14, vachY + 4);

  // Mắt người quan sát. Mắt CAO hơn vạch thì tia nhìn chúc xuống, bạn canh
  // nhầm và dừng khi đáy khum còn THẤP hơn vạch — nên vị trí mắt ngược dấu với
  // độ lệch của mặt khum.
  const matY = vachY + o.lechKhumMm * 4.5;
  c.fillStyle = o.lechKhumMm === 0 ? '#34d399' : '#f87171';
  c.beginPath(); c.ellipse(392, matY, 13, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0f172a';
  c.beginPath(); c.arc(392, matY, 4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = o.lechKhumMm === 0 ? 'rgba(52,211,153,0.8)' : 'rgba(248,113,113,0.8)';
  c.lineWidth = 1.5; c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(379, matY); c.lineTo(cx + coW / 2, vachY); c.stroke();
  c.setLineDash([]);

  // chú thích
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.font = '11px Inter, system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText(
    o.lechKhumMm === 0 ? 'Mắt ngang vạch — đáy mặt khum chạm đúng vạch'
      : o.lechKhumMm > 0 ? 'Mắt thấp hơn vạch — dừng khi khum đã cao hơn vạch (thừa)'
        : 'Mắt cao hơn vạch — dừng khi khum còn thấp hơn vạch (thiếu)',
    cx, 326,
  );

  // số lần tráng cốc minh hoạ
  c.textAlign = 'left';
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillText(`Đã tráng cốc cân ${o.dayLen} lần`, 20, 36);
}

// ── Trang ───────────────────────────────────────────────────────────────
export default function CanPhanTichPage() {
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

  const can = (items.find((i) => i.kind === 'can') as Can) || (DU_PHONG[0] as Can);
  const dsChuan = items.filter((i): i is ChatChuan => i.kind === 'chat-chuan');
  const dsBinh = items.filter((i): i is Binh => i.kind === 'binh-dinh-muc');
  const dsThaoTac = items.filter((i): i is ThaoTac => i.kind === 'thao-tac');
  const dsBai = items.filter((i): i is BaiLuyen => i.kind === 'bai-luyen');

  const [baiId, setBaiId] = React.useState('');
  const bai = dsBai.find((b) => b.id === baiId) || dsBai[0];
  const chuan = dsChuan.find((x) => x.id === bai?.chatChuanId) || dsChuan[0];
  const binh =
    dsBinh.find((b) => b.dungTichMl === bai?.theTichMl) ||
    dsBinh.find((b) => b.dungTichMl === chuan?.binhDinhMucMl) ||
    dsBinh[0];

  const [chang, setChang] = React.useState<'can' | 'chuyen' | 'ket-qua'>('can');

  // ── chặng cân ─────────────────────────────────────────────────────────
  const [thangBang, setThangBang] = React.useState(false);
  const [cuaDong, setCuaDong] = React.useState(false);
  const [vatDung, setVatDung] = React.useState<'giay' | 'coc' | null>(null);
  const [daTruBi, setDaTruBi] = React.useState(false);
  const [chamTay, setChamTay] = React.useState(false);
  const [khoiChat, setKhoiChat] = React.useState(0);   // khối lượng thật (mg)
  const [phoiPhut, setPhoiPhut] = React.useState(0);
  const [onDinh, setOnDinh] = React.useState(true);
  const [lanDoc, setLanDoc] = React.useState(0);
  const [soDocGhi, setSoDocGhi] = React.useState<number | null>(null);
  const [docSom, setDocSom] = React.useState(false);
  const dongHo = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const lamDong = React.useCallback(() => {
    setOnDinh(false);
    if (dongHo.current) clearTimeout(dongHo.current);
    dongHo.current = setTimeout(() => setOnDinh(true), 1100);
  }, []);
  React.useEffect(() => () => { if (dongHo.current) clearTimeout(dongHo.current); }, []);

  // Chất hút ẩm bám thêm ẩm theo thời gian để hở; cốc có nắp đỡ hơn nhiều.
  const hutAmMg = chuan
    ? chuan.hutAmMgPhut * phoiPhut * (vatDung === 'coc' ? 0.35 : 1) * (khoiChat / 100 || 0)
    : 0;
  const biConLai = daTruBi ? 0 : vatDung ? BI[vatDung] : 0;

  const soDoc = can
    ? soDocCan({
      thuc: khoiChat, bi: biConLai, can, thangBang, cuaDong, chamTay, hutAmMg, onDinh,
      seed: `${ALIAS}:${bai?.id}:${lanDoc}:${round(khoiChat, 1)}`,
    })
    : 0;

  const { mMin, sDung, theoSan } = khoiLuongToiThieu(can);
  const duoiMucToiThieu = (bai?.theTichMl ? chuan?.khoiLuongCanMg ?? 0 : 0) < mMin;

  const themChat = (mg: number) => {
    if (!vatDung) { say('⚠️ Chưa đặt giấy cân hay cốc cân lên đĩa.'); return; }
    setKhoiChat((v) => Math.max(0, round(v + mg, 2)));
    setPhoiPhut((v) => round(v + (cuaDong ? 0.35 : 0.8), 2));
    setLanDoc((v) => v + 1);
    lamDong();
  };

  const ghiSoDoc = () => {
    if (!vatDung) { say('⚠️ Chưa có gì trên đĩa cân.'); return; }
    setSoDocGhi(soDoc);
    setDocSom(!onDinh);
    if (!onDinh) say('⚠️ Bạn đọc khi số chưa ổn định — giá trị còn đang hội tụ.');
    else say(`✅ Đã ghi số đọc ${fmt(soDoc, 1)} mg.`);
  };

  // ── chặng chuyển sang bình định mức ──────────────────────────────────
  const [soLanTrang, setSoLanTrang] = React.useState(0);
  const [lechKhumMm, setLechKhumMm] = React.useState(0);
  const [daThemDungMoi, setDaThemDungMoi] = React.useState(false);
  const [lacDao, setLacDao] = React.useState(0);

  // Hạt giống cố định theo đề + chất chuẩn: cùng một bài thì bình định mức
  // luôn lệch đúng chừng ấy, chấm lại ra cùng kết quả.
  const seedBai = `${ALIAS}:${bai?.id || 'x'}:${chuan?.id || 'y'}`;
  const lechBinhMl = React.useMemo(() => {
    if (!binh) return 0;
    const r = rngOf(seedBai + ':binh');
    return clamp(gauss(r, 0, binh.dungSaiMl / 3), -binh.dungSaiMl, binh.dungSaiMl);
  }, [binh, seedBai]);

  // Nhìn lệch bao nhiêu milimét thì thừa/thiếu bấy nhiêu thể tích cổ bình.
  const dienTichCoCm2 = binh ? (Math.PI / 4) * (binh.duongKinhCoMm / 10) ** 2 : 1;
  const lechNhinMl = dienTichCoCm2 * (lechKhumMm / 10);

  const theTichThuc = (binh?.dungTichMl || 0) + lechBinhMl + (daThemDungMoi ? lechNhinMl : 0);
  // Mỗi lần tráng kéo phần chất còn sót lại xuống; không tráng thì mất ~3 %.
  const hoiThu = 1 - 0.03 * 0.18 ** soLanTrang;
  const khoiLuongTinh = (soDocGhi ?? 0) * (chuan ? chuan.doTinhKhiet / 100 : 1) * hoiThu;

  // Lắc đảo chưa đủ → dung dịch chưa đồng nhất, mẫu hút ra lệch ngẫu nhiên.
  const lechTronPhanTram = React.useMemo(() => {
    const thieu = Math.max(0, 10 - lacDao);
    if (!thieu) return 0;
    const r = rngOf(seedBai + ':tron:' + lacDao);
    return gauss(r, 0, thieu * 0.35);
  }, [lacDao, seedBai]);

  const cThuc = theTichThuc > 0
    ? (khoiLuongTinh / theTichThuc) * (1 + lechTronPhanTram / 100)
    : 0; // mg/mL
  const cThucQuyDoi = bai?.donVi === 'µg/mL' ? cThuc * 1000 : cThuc;
  const cYeuCau = bai?.nongDoYeuCau || 1;
  const saiSoPhanTram = cYeuCau ? ((cThucQuyDoi - cYeuCau) / cYeuCau) * 100 : 0;
  const datSaiSo = Math.abs(saiSoPhanTram) <= (bai?.saiSoChoPhepPhanTram ?? 1);

  // ── chấm điểm ────────────────────────────────────────────────────────
  const canCoc = (chuan?.hutAmMgPhut ?? 0) >= 0.05;
  // `ttId` trỏ sang bản ghi thao-tac trong DB để lúc chữa bài lấy đúng câu
  // "làm sai thì sao"; trước đây dò bằng chuỗi nên hay trượt.
  const muc = [
    { id: 'thang-bang', ttId: 'tt-thang-bang', nhan: 'Đã chỉnh thăng bằng trước khi cân', dat: thangBang },
    { id: 'cua', ttId: 'tt-cua-chan-gio', nhan: 'Đóng cửa chắn gió khi đọc số', dat: cuaDong },
    {
      id: 'vat-dung',
      ttId: 'tt-coc-can',
      nhan: canCoc ? 'Dùng cốc cân có nắp cho chất hút ẩm mạnh' : 'Có đặt giấy cân hoặc cốc cân',
      dat: canCoc ? vatDung === 'coc' : vatDung !== null,
    },
    { id: 'tru-bi', ttId: 'tt-tru-bi', nhan: 'Đã trừ bì trước khi xúc chất', dat: daTruBi },
    { id: 'on-dinh', ttId: 'tt-cho-on-dinh', nhan: 'Chỉ đọc số khi cân đã ổn định', dat: soDocGhi !== null && !docSom },
    { id: 'cham-tay', ttId: 'tt-khong-cham-tay', nhan: 'Không chạm tay trần vào vật đựng', dat: !chamTay },
    { id: 'phoi', ttId: 'tt-coc-can', nhan: 'Không để chất phơi ngoài không khí quá lâu', dat: phoiPhut <= 6 },
    { id: 'toi-thieu', ttId: '', nhan: 'Khối lượng cân đạt khối lượng cân tối thiểu của cân', dat: (soDocGhi ?? 0) >= mMin },
    { id: 'trang', ttId: 'tt-trang-coc', nhan: 'Tráng cốc cân ít nhất 3 lần', dat: soLanTrang >= 3 },
    { id: 'ngang-mat', ttId: 'tt-ngang-tam-mat', nhan: 'Dừng đúng vạch — đáy mặt khum chạm vạch', dat: lechKhumMm === 0 },
    { id: 'lac', ttId: 'tt-lac-dao', nhan: 'Lắc đảo ít nhất 10 lần', dat: lacDao >= 10 },
  ];
  const soDungThaoTac = muc.filter((m) => m.dat).length;
  const tong = muc.length + 1;
  const dung = soDungThaoTac + (datSaiSo ? 1 : 0);
  const diem = Math.round((dung / tong) * 100);

  const [daNop, setDaNop] = React.useState(false);
  const chamBai = () => {
    setChang('ket-qua');
    setDaNop(true);
    markSpaceDone(ALIAS);
    submitAttempt({
      version: ALIAS,
      score: diem,
      correct: dung,
      total: tong,
      details: {
        bai: bai?.id,
        chatChuan: chuan?.id,
        soDocMg: soDocGhi,
        theTichMl: round(theTichThuc, 3),
        nongDoThuc: round(cThucQuyDoi, 4),
        saiSoPhanTram: round(saiSoPhanTram, 3),
        thaoTacSai: muc.filter((m) => !m.dat).map((m) => m.id),
      },
    });
    say(datSaiSo ? `🎯 Đạt — sai số ${fmt(saiSoPhanTram, 2)} %.` : `❌ Chưa đạt — sai số ${fmt(saiSoPhanTram, 2)} %.`);
  };

  const lamLai = () => {
    setChang('can');
    setThangBang(false); setCuaDong(false); setVatDung(null); setDaTruBi(false);
    setChamTay(false); setKhoiChat(0); setPhoiPhut(0); setSoDocGhi(null); setDocSom(false);
    setSoLanTrang(0); setLechKhumMm(0); setDaThemDungMoi(false); setLacDao(0);
    setLanDoc((v) => v + 1); setDaNop(false); setOnDinh(true);
  };

  // ── canvas ───────────────────────────────────────────────────────────
  const cvCan = React.useRef<HTMLCanvasElement>(null);
  const cvBinh = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const ctx = cvCan.current?.getContext('2d');
    if (ctx) veCan(ctx, { thangBang, cuaDong, khoiChat, vatDung });
  }, [thangBang, cuaDong, khoiChat, vatDung, chang]);
  React.useEffect(() => {
    const ctx = cvBinh.current?.getContext('2d');
    if (ctx) {
      veBinh(ctx, {
        dungTichMl: binh?.dungTichMl || 100,
        dayLen: soLanTrang,
        lechKhumMm,
        daThem: daThemDungMoi,
        lacDao,
      });
    }
  }, [binh, soLanTrang, lechKhumMm, daThemDungMoi, lacDao, chang]);

  if (!bai || !chuan || !binh) {
    return (
      <SimShell dau={1} trai={[1, 2]} accent="#0ea5e9" backHref="/space?b=lab_qc&domain=pharmacy" backLabel="PTN Kiểm nghiệm" title="⚖️ Cân phân tích">
        <SimPanel title="Chưa có nội dung">Chưa nạp được danh mục chất chuẩn.</SimPanel>
      </SimShell>
    );
  }

  return (
    <SimShell dau={1} trai={[1, 2]}
      accent="#0ea5e9"
      backHref="/space?b=lab_qc&domain=pharmacy"
      backLabel="PTN Kiểm nghiệm"
      title="⚖️ Cân phân tích và pha dung dịch chuẩn"
      status={
        daNop
          ? { text: `${diem} điểm`, tone: datSaiSo ? 'ok' : 'bad' }
          : { text: chang === 'can' ? 'Đang cân' : 'Đang pha', tone: 'accent' }
      }
      hint={
        <>
          <b>Mục tiêu.</b> {bai.de} Cân chính xác chất chuẩn gốc rồi chuyển định lượng sang
          bình định mức, sao cho nồng độ thực lệch không quá{' '}
          <b>{fmt(bai.saiSoChoPhepPhanTram, 1)} %</b> so với nồng độ yêu cầu.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Căn cứ chuyên môn.</b> Khối lượng cân tối thiểu và độ lặp lại: USP General Chapter
          &lt;41&gt; Balances — độ lặp lại đạt khi 2×s chia cho khối lượng tịnh nhỏ nhất không quá
          0,10 %; m<sub>min</sub> = 2000 × s, và khi s &lt; 0,41 × d thì lấy s = 0,41 × d nên
          m<sub>min</sub> = 820 × d. Độ đúng đạt khi số đọc nằm trong 0,10 % giá trị quả cân thử,
          quả cân có khối lượng 5–100 % tải tối đa. Dung sai bình định mức loại A: USP &lt;31&gt;
          Volumetric Apparatus. <b>Đây là mô phỏng dạy học:</b> mọi số liệu cân đo do máy sinh ra
          theo mô hình sai số, không thay thế dược điển, quy trình thao tác chuẩn hay phiếu hiệu
          chuẩn của phòng kiểm nghiệm thật. Ngưỡng sai số {fmt(bai.saiSoChoPhepPhanTram, 1)} % là
          ngưỡng bài tập để chấm điểm, không phải giới hạn dược điển.
          {!tuDb && <> <i>(Đang dùng bộ dữ liệu dự phòng — chưa nạp được nội dung từ máy chủ.)</i></>}
        </>
      }
    >
      <div className={s.steps}>
        {(['can', 'chuyen', 'ket-qua'] as const).map((k, i) => (
          <div key={k} className={`${s.step} ${chang === k ? s.stepOn : ''}`}>
            {i + 1}. {k === 'can' ? 'Cân chất chuẩn' : k === 'chuyen' ? 'Chuyển sang bình định mức' : 'Kết quả'}
          </div>
        ))}
      </div>

      <SimPanel title="Đề bài">
        <select
          className={s.select}
          value={bai.id}
          onChange={(e) => { setBaiId(e.target.value); lamLai(); }}
        >
          {dsBai.map((b) => <option key={b.id} value={b.id}>{b.de}</option>)}
        </select>
        <SimReadout
          cells={[
            { label: 'Chất chuẩn', value: <span style={{ fontSize: 14 }}>{chuan.ten}</span> },
            { label: 'Khối lượng cần cân', value: `${fmt(chuan.khoiLuongCanMg, 0)} mg`, tone: 'accent' },
            { label: 'Bình định mức', value: `${binh.dungTichMl} mL` },
            { label: 'Nồng độ yêu cầu', value: `${fmt(bai.nongDoYeuCau, 3)}`, tone: 'accent' },
            { label: 'Độ tinh khiết', value: `${fmt(chuan.doTinhKhiet, 1)} %` },
          ]}
        />
        <div className={s.note}>
          {chuan.dang}. {chuan.ghiChu} Dung môi: {chuan.dungMoi}. Đơn vị nồng độ: {bai.donVi}.
        </div>
        {duoiMucToiThieu && (
          <div className={s.warn}>
            ⚠️ <b>Khối lượng cân tối thiểu.</b> Cân này có độ lặp lại s = {fmt(can.doLapLaiMg, 3)} mg,
            bước chia d = {fmt(can.buocChiaMg, 1)} mg.
            {theoSan && <> Vì s &lt; 0,41 × d = {fmt(0.41 * can.buocChiaMg, 3)} mg nên phải thay
              s = {fmt(sDung, 3)} mg.</>}{' '}
            Do đó m<sub>min</sub> = 2000 × {fmt(sDung, 3)} = <b>{fmt(mMin, 0)} mg</b>, lớn hơn khối lượng
            cần cân {fmt(chuan.khoiLuongCanMg, 0)} mg. Cân ít như vậy thì sai số tương đối quá lớn —
            trên thực tế phải cân nhiều hơn rồi pha loãng, hoặc dùng cân có độ lặp lại tốt hơn.
          </div>
        )}
      </SimPanel>

      {chang === 'can' && (
        <div className={s.grid}>
          <SimPanel title="Cân phân tích 4 số lẻ">
            <div className={s.display}>
              <div className={s.displayValue}>
                {fmt(soDoc, 1)}<span className={s.displayUnit}>mg</span>
              </div>
              <div className={s.displayFlags}>
                <span className={onDinh ? s.flagOk : s.flagBad}>
                  {onDinh ? '● ổn định' : '○ đang ổn định…'}
                </span>
                <span>{daTruBi ? 'đã trừ bì' : 'chưa trừ bì'}</span>
              </div>
            </div>
            <canvas ref={cvCan} className={s.canvas} width={CW} height={300} />
            <div className={s.btnRow}>
              <SimButton onClick={() => { setThangBang((v) => !v); lamDong(); }}>
                {thangBang ? '🔧 Bỏ thăng bằng' : '🔧 Chỉnh thăng bằng'}
              </SimButton>
              <SimButton onClick={() => { setCuaDong((v) => !v); lamDong(); }}>
                {cuaDong ? '🚪 Mở cửa chắn gió' : '🚪 Đóng cửa chắn gió'}
              </SimButton>
              <SimButton onClick={() => { setChamTay((v) => !v); lamDong(); }}>
                {chamTay ? '🧤 Dùng kẹp lại' : '✋ Chạm tay trần vào cốc'}
              </SimButton>
            </div>
          </SimPanel>

          <div>
            <SimPanel title="Thao tác">
              <div className={s.btnRow}>
                <SimButton
                  onClick={() => { setVatDung('giay'); setDaTruBi(false); setKhoiChat(0); lamDong(); }}
                  primary={vatDung === 'giay'}
                >📄 Đặt giấy cân</SimButton>
                <SimButton
                  onClick={() => { setVatDung('coc'); setDaTruBi(false); setKhoiChat(0); lamDong(); }}
                  primary={vatDung === 'coc'}
                >🥛 Đặt cốc cân có nắp</SimButton>
                <SimButton
                  onClick={() => {
                    if (!vatDung) { say('⚠️ Chưa có vật đựng trên đĩa cân.'); return; }
                    if (!onDinh) { say('⚠️ Chờ số ổn định rồi hãy trừ bì.'); return; }
                    setDaTruBi(true); say('✅ Đã trừ bì, màn hình về 0.');
                  }}
                  primary={daTruBi}
                >⊘ Trừ bì</SimButton>
              </div>
              <div className={s.btnRow}>
                <SimButton onClick={() => themChat(10)}>+10 mg</SimButton>
                <SimButton onClick={() => themChat(1)}>+1 mg</SimButton>
                <SimButton onClick={() => themChat(0.2)}>+0,2 mg</SimButton>
                <SimButton onClick={() => themChat(-1)}>−1 mg</SimButton>
                <SimButton
                  onClick={() => {
                    if (!vatDung) { say('⚠️ Chưa có vật đựng trên đĩa cân.'); return; }
                    const r = rngOf(seedBai + ':xuc:' + lanDoc);
                    setKhoiChat(round(chuan.khoiLuongCanMg + gauss(r, 0, 1.4), 2));
                    setPhoiPhut((v) => round(v + (cuaDong ? 1.2 : 2.6), 2));
                    setLanDoc((v) => v + 1); lamDong();
                  }}
                >🥄 Xúc nhanh tới gần mức cần cân</SimButton>
              </div>
              <div className={s.btnRow}>
                <SimButton primary onClick={ghiSoDoc}>📝 Đọc và ghi số</SimButton>
                <SimButton
                  disabled={soDocGhi === null}
                  onClick={() => setChang('chuyen')}
                >➡️ Chuyển sang bình định mức</SimButton>
              </div>
              {soDocGhi !== null && (
                <div className={s.note}>
                  Số đọc đã ghi: <b>{fmt(soDocGhi, 1)} mg</b>
                  {docSom && <span className={s.flagBad}> — đọc khi chưa ổn định</span>}.
                  {' '}Thời gian chất phơi ngoài không khí: {fmt(phoiPhut, 1)} phút.
                </div>
              )}
            </SimPanel>

            <SimPanel title="Khối lượng cân tối thiểu (USP &lt;41&gt;)">
              <SimReadout
                cells={[
                  { label: 'Bước chia d', value: `${fmt(can.buocChiaMg, 1)} mg` },
                  { label: 'Độ lặp lại s', value: `${fmt(sDung, 3)} mg`, tone: theoSan ? 'warn' : 'neutral' },
                  { label: 'm tối thiểu', value: `${fmt(mMin, 0)} mg`, tone: 'accent' },
                  {
                    label: 'Đang cân',
                    value: `${fmt(khoiChat, 1)} mg`,
                    tone: khoiChat >= mMin ? 'ok' : khoiChat > 0 ? 'bad' : 'neutral',
                  },
                ]}
              />
              <div className={s.note}>{can.ghiChuGioiHan} Khối lượng tối thiểu tính trên khối lượng <b>tịnh</b>, không tính bì.</div>
            </SimPanel>
          </div>
        </div>
      )}

      {chang === 'chuyen' && (
        <div className={s.grid}>
          <SimPanel title="Chuyển định lượng sang bình định mức">
            <canvas ref={cvBinh} className={s.canvas} width={CW} height={340} />
          </SimPanel>

          <div>
            <SimPanel title="Thao tác chuyển">
              <div className={s.btnRow}>
                <SimButton onClick={() => setSoLanTrang((v) => Math.min(5, v + 1))}>
                  💧 Tráng cốc cân thêm 1 lần ({soLanTrang})
                </SimButton>
                <SimButton
                  primary={daThemDungMoi}
                  onClick={() => { setDaThemDungMoi(true); say('Đã thêm dung môi tới vạch.'); }}
                >🧪 Thêm dung môi tới vạch</SimButton>
                <SimButton onClick={() => setLacDao((v) => Math.min(20, v + 5))}>
                  🔄 Lắc đảo thêm 5 lần ({lacDao})
                </SimButton>
              </div>
              <div style={{ marginTop: 12 }}>
                <SimRange
                  label="Đáy mặt khum dừng lệch so với vạch"
                  value={lechKhumMm}
                  unit="mm"
                  min={-5}
                  max={5}
                  step={1}
                  note="Mắt cao hơn vạch thì tia nhìn chúc xuống, bạn canh nhầm và dừng khi đáy khum còn thấp hơn vạch (giá trị âm, thiếu dung môi); mắt thấp hơn vạch thì ngược lại. Để 0 là nhìn đúng ngang tầm mắt."
                  onChange={setLechKhumMm}
                />
              </div>
              <div className={s.btnRow}>
                <SimButton onClick={() => setChang('can')}>⬅️ Quay lại cân</SimButton>
                <SimButton primary disabled={!daThemDungMoi} onClick={chamBai}>✅ Chấm bài</SimButton>
              </div>
              {!daThemDungMoi && <div className={s.note}>Phải thêm dung môi tới vạch rồi mới chấm được.</div>}
            </SimPanel>

            <SimPanel title="Thể tích thực của bình">
              <SimReadout
                cells={[
                  { label: 'Dung tích danh nghĩa', value: `${binh.dungTichMl} mL` },
                  { label: 'Dung sai loại A', value: `± ${fmt(binh.dungSaiMl, 2)} mL` },
                  { label: 'Lệch do dừng sai vạch', value: `${fmt(daThemDungMoi ? lechNhinMl : 0, 3)} mL`, tone: lechKhumMm === 0 ? 'ok' : 'warn' },
                  { label: 'Thể tích thực', value: `${fmt(theTichThuc, 3)} mL`, tone: 'accent' },
                ]}
              />
              <div className={s.note}>
                Cổ bình đường kính {binh.duongKinhCoMm} mm nên tiết diện khoảng{' '}
                {fmt(dienTichCoCm2, 2)} cm². Dừng lệch 1 mm là sai khoảng{' '}
                {fmt(dienTichCoCm2 / 10, 3)} mL — với bình {binh.dungTichMl} mL thì đã bằng{' '}
                {fmt((dienTichCoCm2 / 10 / binh.dungTichMl) * 100, 3)} % thể tích. Dung sai loại A
                của bình này là {fmt(binh.dungSaiPhanTram, 2)} %. ({binh.nguon})
              </div>
            </SimPanel>
          </div>
        </div>
      )}

      {chang === 'ket-qua' && (
        <>
          <SimPanel
            title="Kết quả"
            actions={<SimButton onClick={lamLai}>🔁 Làm lại</SimButton>}
          >
            <SimReadout
              cells={[
                { label: 'Số đọc trên cân', value: `${fmt(soDocGhi ?? 0, 1)} mg` },
                { label: 'Khối lượng tịnh hiệu dụng', value: `${fmt(khoiLuongTinh, 2)} mg` },
                { label: 'Thể tích thực', value: `${fmt(theTichThuc, 3)} mL` },
                { label: 'Nồng độ thực', value: `${fmt(cThucQuyDoi, 4)}`, tone: 'accent' },
                { label: 'Nồng độ danh nghĩa', value: `${fmt(cYeuCau, 4)}` },
                { label: 'Sai số tương đối', value: `${fmt(saiSoPhanTram, 2)} %`, tone: datSaiSo ? 'ok' : 'bad' },
                { label: 'Điểm', value: `${diem}`, tone: datSaiSo ? 'ok' : 'warn' },
              ]}
            />
            <div className={s.note}>
              Nồng độ thực = khối lượng tịnh × độ tinh khiết × tỷ lệ thu hồi sau khi tráng cốc,
              chia cho thể tích thực của bình. Đơn vị: {bai.donVi}. Chất chuẩn chỉ tinh khiết{' '}
              {fmt(chuan.doTinhKhiet, 1)} % nên muốn ra đúng nồng độ danh nghĩa thì khối lượng cần
              cân là <b>{fmt((cYeuCau * (bai.donVi === 'µg/mL' ? 0.001 : 1) * bai.theTichMl) / (chuan.doTinhKhiet / 100), 1)} mg</b>,
              chứ không phải tròn {fmt(chuan.khoiLuongCanMg, 0)} mg.{' '}
              {datSaiSo
                ? <b>Đạt — sai số nằm trong ngưỡng bài tập {fmt(bai.saiSoChoPhepPhanTram, 1)} %.</b>
                : <b>Chưa đạt — sai số vượt ngưỡng bài tập {fmt(bai.saiSoChoPhepPhanTram, 1)} %.</b>}
            </div>
          </SimPanel>

          <SimPanel title="Soi lại từng thao tác">
            <ul className={s.checks}>
              {muc.map((m) => {
                const tt = dsThaoTac.find((t) => t.id === m.ttId);
                return (
                  <li key={m.id} className={`${s.check} ${m.dat ? s.checkOn : ''}`}>
                    <span style={{ fontSize: 16 }}>{m.dat ? '✅' : '❌'}</span>
                    <span>
                      <b>{m.nhan}</b>
                      {!m.dat && tt && <small>{tt.hauQuaNeuSai}</small>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </SimPanel>
        </>
      )}

      <SimPanel gon title="Thao tác chuẩn và lỗi hay gặp">
        <div className={s.scroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th className={s.left}>Thao tác</th>
                <th className={s.left}>Làm đúng</th>
                <th className={s.left}>Làm sai thì sao</th>
              </tr>
            </thead>
            <tbody>
              {dsThaoTac.map((t) => (
                <tr key={t.id}>
                  <td className={s.left}><b>{t.nhan}</b></td>
                  <td className={s.left}>{t.moTa}</td>
                  <td className={s.left}>{t.hauQuaNeuSai}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SimPanel>

      <SimPanel gon title="Dung sai bình định mức loại A">
        <table className={s.table}>
          <thead>
            <tr><th>Dung tích (mL)</th><th>Dung sai (mL)</th><th>Dung sai (%)</th><th>Đường kính cổ (mm)</th></tr>
          </thead>
          <tbody>
            {dsBinh.map((b) => (
              <tr key={b.id} className={b.id === binh.id ? s.rowOn : ''}>
                <td>{b.dungTichMl}</td>
                <td>± {fmt(b.dungSaiMl, 2)}</td>
                <td>{fmt(b.dungSaiPhanTram, 2)}</td>
                <td>{b.duongKinhCoMm}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={s.note}>Nguồn: {dsBinh[0]?.nguon}. Bình càng nhỏ thì dung sai tương đối càng lớn.</div>
      </SimPanel>
    </SimShell>
  );
}
