'use client';

// ─────────────────────────────────────────────────────────────────────────
// Buồng pha thuốc tiêm của khoa Dược bệnh viện.
//
// Sinh viên hoàn nguyên một lọ bột đông khô, pha loãng vào chai dịch truyền,
// đặt tốc độ truyền, rồi kiểm tra tương kỵ: tương kỵ với dung môi, tương kỵ khi
// truyền cùng đường (chạc chữ Y), vượt nồng độ giới hạn, vượt thời gian ổn
// định sau pha. Chai dịch trên canvas đổi theo cảnh báo: tủa, vẩn đục, đổi màu.
//
// Nội dung chuyên môn (thuốc, dung môi, cặp tương kỵ) nằm ở DB — collection
// `pharm-tuong-ky-tiem`, nguồn gốc ở public/js/scenarios/_data/pharm-tuong-ky-tiem.js.
// Trang chỉ giữ một bộ dự phòng tối thiểu để còn chạy được khi DB chưa seed.
// ─────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, submitAttempt, markSpaceDone, fmt, round } from '@/lib/sim';
import s from './tuong-ky-tiem.module.css';

const COLLECTION = 'pharm-tuong-ky-tiem';
const ALIAS = 'tuong-ky-tiem';
const ACCENT = '#f97316';

type Sign = 'tua' | 'duc' | 'mau';
type Level = 'bad' | 'warn';

type Alert = { diluent: string; level: Level; sign: Sign; text: string; source: string };
type YSite = { with: string; level: Level; sign: Sign; text: string; source: string };

type Drug = {
  id: string;
  name: string;
  short: string;
  form: string;
  doseMg: number;
  doseLabel: string;
  reconOk: string[];
  reconBest: string | null;
  reconVolMl: number;
  reconVolRange: [number, number];
  infusionOk: string[];
  infusionBest: string | null;
  maxConcMgMl: number | null;
  minInfusionMin: number;
  maxRateMgMin: number | null;
  stability: { roomH: number | null; fridgeH: number | null; note: string } | null;
  storageAfter: string;
  alerts: Alert[];
  ysite: YSite[];
  sources: string[];
};

type Diluent = { id: string; name: string; short: string; color: string; note: string; hasCalcium?: boolean };

// Danh mục dung môi dự phòng — bản chính nằm cùng collection với danh mục thuốc
// (phân biệt bằng trường `kind`), xem useEffect nạp nội dung bên dưới.
const FALLBACK_DILUENTS: Diluent[] = [
  { id: 'wfi', name: 'Nước cất pha tiêm', short: 'Nước cất', color: '#e2e8f0', note: 'Không chất bảo quản. Dùng để hoàn nguyên, không truyền trực tiếp.' },
  { id: 'nacl', name: 'Natri clorid 0,9%', short: 'NaCl 0,9%', color: '#bae6fd', note: 'Đẳng trương, pH gần trung tính.' },
  { id: 'glucose', name: 'Glucose 5%', short: 'Glucose 5%', color: '#fde68a', note: 'pH acid nhẹ. Một số thuốc kém ổn định hoặc tủa.' },
  { id: 'ringer', name: 'Ringer lactat', short: 'Ringer lactat', color: '#fbcfe8', hasCalcium: true, note: 'CÓ CALCI — cẩn thận với thuốc tạo tủa với calci.' },
];

const ASEPTIC = [
  { id: 've-sinh-tay', text: 'Vệ sinh tay và mang găng trước khi pha' },
  { id: 'sat-khuan-nut', text: 'Sát khuẩn nút cao su của lọ thuốc và cổng chai dịch bằng cồn, để khô tự nhiên' },
  { id: 'kim-moi', text: 'Dùng bơm kim tiêm vô khuẩn, mỗi lọ một kim; không chọc đi chọc lại' },
  { id: 'kiem-cam-quan', text: 'Soi cảm quan dung dịch sau pha: trong, không vẩn đục, không tủa, không đổi màu' },
];

const LABEL_FIELDS = [
  { id: 'ten-thuoc', text: 'Tên thuốc và dịch pha loãng' },
  { id: 'nong-do', text: 'Nồng độ (hoặc tổng liều trong tổng thể tích)' },
  { id: 'gio-pha', text: 'Ngày giờ pha và tên người pha' },
  { id: 'han-dung', text: 'Hạn dùng sau pha và điều kiện bảo quản' },
];

// Bộ dự phòng tối thiểu — dùng khi DB chưa có collection. Hai thuốc này đủ để
// chạy trọn một lượt (một cặp tương kỵ dung môi, một cặp tương kỵ cùng đường).
const FALLBACK: Drug[] = [
  {
    id: 'ceftriaxon',
    name: 'Ceftriaxon 1 g — bột pha tiêm',
    short: 'Ceftriaxon',
    form: 'Bột đông khô',
    doseMg: 1000,
    doseLabel: '1 g',
    reconOk: ['wfi', 'nacl', 'glucose'],
    reconBest: 'wfi',
    reconVolMl: 10,
    reconVolRange: [5, 20],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: 40,
    minInfusionMin: 30,
    maxRateMgMin: null,
    stability: { roomH: 6, fridgeH: 24, note: 'Theo tờ HDSD của một chế phẩm; chế phẩm khác ghi khác — luôn đọc tờ HDSD của chính lô đang pha.' },
    storageAfter: 'Dùng càng sớm càng tốt sau pha. Chưa dùng ngay thì để 2–8 °C.',
    alerts: [{
      diluent: 'ringer', level: 'bad', sign: 'tua',
      text: 'Ceftriaxon tạo tủa ceftriaxon–calci với dung dịch chứa calci. Tờ HDSD cấm dùng Ringer để hoàn nguyên hoặc pha loãng tiếp.',
      source: 'Tờ HDSD ceftriaxon (FDA/MHRA)',
    }],
    ysite: [{
      with: 'calci-gluconat', level: 'bad', sign: 'tua',
      text: 'Không truyền đồng thời ceftriaxon với dung dịch chứa calci qua cùng một đường, kể cả chạc chữ Y.',
      source: 'Tờ HDSD ceftriaxon (FDA 2009, MHRA Drug Safety Update)',
    }],
    sources: ['Tờ HDSD ceftriaxon (FDA, MHRA Drug Safety Update)'],
  },
  {
    id: 'calci-gluconat',
    name: 'Calci gluconat 10% — ống 10 mL (1 g)',
    short: 'Calci gluconat',
    form: 'Dung dịch tiêm',
    doseMg: 1000,
    doseLabel: '1 g',
    reconOk: [],
    reconBest: null,
    reconVolMl: 10,
    reconVolRange: [10, 10],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'glucose',
    maxConcMgMl: null,
    minInfusionMin: 60,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm.',
    alerts: [],
    ysite: [{
      with: 'ceftriaxon', level: 'bad', sign: 'tua',
      text: 'Tủa ceftriaxon–calci — không truyền đồng thời qua cùng một đường.',
      source: 'Tờ HDSD ceftriaxon (FDA, MHRA)',
    }],
    sources: ['Tờ HDSD calci gluconat tiêm'],
  },
];

const SIGN_LABEL: Record<Sign, string> = {
  tua: 'kết tủa',
  duc: 'vẩn đục',
  mau: 'đổi màu',
};

export default function TuongKyTiemPage() {
  const [drugs, setDrugs] = useState<Drug[]>(FALLBACK);
  const [diluents, setDiluents] = useState<Diluent[]>(FALLBACK_DILUENTS);
  const [fromDb, setFromDb] = useState(false);
  const [drugId, setDrugId] = useState(FALLBACK[0].id);
  const [reconId, setReconId] = useState('wfi');
  const [reconVol, setReconVol] = useState(10);
  const [bagId, setBagId] = useState('nacl');
  const [bagVol, setBagVol] = useState(100);
  const [infusionMin, setInfusionMin] = useState(30);
  const [elapsedH, setElapsedH] = useState(0);
  const [partnerId, setPartnerId] = useState('');
  const [ticked, setTicked] = useState<string[]>([]);
  const [graded, setGraded] = useState<{ rows: { ok: boolean; label: string; detail: string }[]; score: number } | null>(null);
  const [toast, say] = useSimToast();

  // Nạp nội dung từ DB; chưa seed thì giữ bộ dự phòng. Thuốc và dung môi nằm
  // chung một collection, phân biệt bằng trường `kind` (bản ghi không có `kind`
  // thì coi là thuốc).
  useEffect(() => {
    let alive = true;
    fetchContent<{ kind?: string }>(COLLECTION).then((items) => {
      if (!alive || !items.length) return;
      const nDrugs = items.filter((x) => !x.kind || x.kind === 'drug') as unknown as Drug[];
      const nDil = items.filter((x) => x.kind === 'diluent') as unknown as Diluent[];
      if (nDil.length) setDiluents(nDil);
      if (nDrugs.length) {
        setDrugs(nDrugs);
        setDrugId(nDrugs[0].id);
      }
      setFromDb(true);
    });
    return () => { alive = false; };
  }, []);

  const nameOf = useCallback(
    (id: string) => diluents.find((d) => d.id === id)?.short || id || '—',
    [diluents],
  );

  const drug = useMemo(() => drugs.find((d) => d.id === drugId) || drugs[0], [drugs, drugId]);
  const partner = useMemo(() => drugs.find((d) => d.id === partnerId) || null, [drugs, partnerId]);

  // Đổi thuốc thì đặt lại tham số theo khuyến cáo của chính thuốc đó.
  useEffect(() => {
    if (!drug) return;
    setReconId(drug.reconBest || (drug.reconOk[0] ?? ''));
    setReconVol(drug.reconVolMl);
    setBagId(drug.infusionBest || (drug.infusionOk[0] ?? 'nacl'));
    setInfusionMin(drug.minInfusionMin);
    setElapsedH(0);
    setPartnerId('');
    setTicked([]);
    setGraded(null);
  }, [drug]);

  const needsRecon = !!drug && drug.reconOk.length > 0;
  const reconConc = needsRecon && reconVol > 0 ? drug.doseMg / reconVol : 0;
  const drugVolMl = needsRecon ? reconVol : drug?.reconVolMl || 0;
  const totalVol = bagVol + drugVolMl;
  const finalConc = drug ? drug.doseMg / totalVol : 0;
  const mlPerHour = infusionMin > 0 ? (totalVol / infusionMin) * 60 : 0;
  const mgPerMin = drug && infusionMin > 0 ? drug.doseMg / infusionMin : 0;

  // ── cảnh báo tương kỵ ────────────────────────────────────────────────
  const reconAlert = needsRecon ? drug.alerts.find((a) => a.diluent === reconId) || null : null;
  const bagAlert = drug ? drug.alerts.find((a) => a.diluent === bagId) || null : null;
  const ysiteAlert = drug && partnerId ? drug.ysite.find((y) => y.with === partnerId) || null : null;
  const activeAlerts = [reconAlert, bagAlert, ysiteAlert].filter(Boolean) as (Alert | YSite)[];
  const worstLevel: Level | null = activeAlerts.some((a) => a.level === 'bad')
    ? 'bad'
    : activeAlerts.length ? 'warn' : null;
  const shownSign: Sign | null = activeAlerts.length
    ? (activeAlerts.find((a) => a.level === 'bad') || activeAlerts[0]).sign
    : null;

  const overStability = !!drug?.stability?.roomH && elapsedH > (drug.stability.roomH as number);

  // ── chấm điểm ────────────────────────────────────────────────────────
  const buildRows = useCallback(() => {
    if (!drug) return [];
    const rows: { ok: boolean; label: string; detail: string }[] = [];

    if (needsRecon) {
      const ok = drug.reconOk.includes(reconId) && !reconAlert;
      rows.push({
        ok,
        label: 'Dung môi hoàn nguyên',
        detail: ok
          ? `${nameOf(reconId)} nằm trong danh mục dung môi hoàn nguyên của thuốc này.`
          : reconAlert
            ? reconAlert.text
            : `${nameOf(reconId)} không có trong danh mục dung môi hoàn nguyên của tờ HDSD. Không có dữ liệu thì phải coi là không dùng được.`,
      });
    }

    {
      const ok = drug.infusionOk.includes(bagId) && !bagAlert;
      rows.push({
        ok,
        label: 'Dịch pha loãng',
        detail: ok
          ? `${nameOf(bagId)} phù hợp để pha loãng ${drug.short}.`
          : bagAlert
            ? bagAlert.text
            : `${nameOf(bagId)} không nằm trong danh mục dịch pha loãng của thuốc này.`,
      });
    }

    if (drug.maxConcMgMl != null) {
      const ok = finalConc <= drug.maxConcMgMl + 1e-9;
      rows.push({
        ok,
        label: 'Nồng độ khi truyền',
        detail: ok
          ? `${fmt(finalConc, 2)} mg/mL, trong giới hạn ≤ ${drug.maxConcMgMl} mg/mL.`
          : `${fmt(finalConc, 2)} mg/mL vượt giới hạn ${drug.maxConcMgMl} mg/mL — phải tăng thể tích dịch pha loãng.`,
      });
    }

    {
      const ok = infusionMin >= drug.minInfusionMin;
      rows.push({
        ok,
        label: 'Thời gian truyền',
        detail: ok
          ? `${infusionMin} phút, đạt mức tối thiểu ${drug.minInfusionMin} phút.`
          : `${infusionMin} phút là quá nhanh; tối thiểu ${drug.minInfusionMin} phút.`,
      });
    }

    if (drug.maxRateMgMin != null) {
      const ok = mgPerMin <= drug.maxRateMgMin + 1e-9;
      rows.push({
        ok,
        label: 'Tốc độ truyền',
        detail: ok
          ? `${fmt(mgPerMin, 2)} mg/phút, dưới mức ${drug.maxRateMgMin} mg/phút.`
          : `${fmt(mgPerMin, 2)} mg/phút vượt mức ${drug.maxRateMgMin} mg/phút — kéo dài thời gian truyền.`,
      });
    }

    {
      const ok = !ysiteAlert || ysiteAlert.level !== 'bad';
      rows.push({
        ok,
        label: 'Truyền cùng đường (chạc chữ Y)',
        detail: !partnerId
          ? 'Không truyền thuốc nào khác cùng đường — không có nguy cơ tương kỵ tại chạc chữ Y.'
          : ysiteAlert
            ? ysiteAlert.text
            : `Chưa tìm thấy cảnh báo cho cặp ${drug.short} – ${partner?.short}. Không có dữ liệu KHÔNG đồng nghĩa với tương hợp: vẫn nên tra tài liệu tương kỵ và tráng dây giữa hai thuốc.`,
      });
    }

    if (drug.stability?.roomH) {
      const ok = !overStability;
      rows.push({
        ok,
        label: 'Thời hạn sau pha',
        detail: ok
          ? `Đã pha được ${elapsedH} giờ, còn trong hạn ${drug.stability.roomH} giờ ở nhiệt độ phòng.`
          : `Đã pha được ${elapsedH} giờ, vượt hạn ${drug.stability.roomH} giờ ở nhiệt độ phòng — phải bỏ, không truyền.`,
      });
    }

    {
      const miss = ASEPTIC.filter((c) => !ticked.includes(c.id));
      rows.push({
        ok: miss.length === 0,
        label: 'Kỹ thuật vô khuẩn',
        detail: miss.length === 0
          ? 'Đã xác nhận đủ 4 bước vô khuẩn.'
          : `Còn thiếu: ${miss.map((m) => m.text.toLowerCase()).join('; ')}.`,
      });
    }

    {
      const miss = LABEL_FIELDS.filter((c) => !ticked.includes(c.id));
      rows.push({
        ok: miss.length === 0,
        label: 'Nhãn sau pha',
        detail: miss.length === 0
          ? 'Nhãn ghi đủ tên thuốc, nồng độ, giờ pha và hạn dùng sau pha.'
          : `Nhãn còn thiếu: ${miss.map((m) => m.text.toLowerCase()).join('; ')}.`,
      });
    }

    return rows;
  }, [
    drug, needsRecon, reconId, reconAlert, bagId, bagAlert, finalConc, infusionMin,
    mgPerMin, ysiteAlert, partnerId, partner, overStability, elapsedH, ticked,
  ]);

  const onGrade = useCallback(() => {
    const rows = buildRows();
    const correct = rows.filter((r) => r.ok).length;
    const total = rows.length;
    const score = total ? Math.round((correct / total) * 100) : 0;
    setGraded({ rows, score });
    submitAttempt({
      version: ALIAS,
      score,
      correct,
      total,
      details: {
        drug: drug?.id,
        reconDiluent: needsRecon ? reconId : null,
        reconVolMl: needsRecon ? reconVol : null,
        bagDiluent: bagId,
        bagVolMl: bagVol,
        finalConcMgMl: round(finalConc, 3),
        infusionMin,
        ysitePartner: partnerId || null,
        elapsedH,
      },
    });
    markSpaceDone(ALIAS);
    say(score === 100
      ? '🎯 Túi thuốc đạt: đúng dung môi, đúng nồng độ, đúng tốc độ, nhãn đủ.'
      : `Đạt ${correct}/${total} mục. Xem bảng chấm bên dưới để biết sai ở đâu.`);
  }, [buildRows, drug, needsRecon, reconId, reconVol, bagId, bagVol, finalConc, infusionMin, partnerId, elapsedH, say]);

  const toggle = (id: string) =>
    setTicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  // ── canvas: chai dịch truyền ─────────────────────────────────────────
  const cvRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef({ color: '#bae6fd', sign: null as Sign | null, level: null as Level | null, fill: 0.7 });
  viewRef.current = {
    color: diluents.find((d) => d.id === bagId)?.color || '#bae6fd',
    sign: shownSign,
    level: worstLevel,
    fill: Math.min(0.92, 0.3 + bagVol / 700),
  };

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    const CW = 640, CH = 330;
    let raf = 0;
    // Hạt tủa rơi chậm trong chai — toạ độ cố định, lặp lại được.
    const grains = Array.from({ length: 46 }, (_, i) => ({
      x: 0.12 + ((i * 37) % 100) / 130,
      y: ((i * 53) % 100) / 100,
      r: 1 + ((i * 7) % 3) * 0.7,
      v: 0.1 + ((i * 11) % 10) / 90,
    }));

    const draw = (t: number) => {
      const { color, sign, level, fill } = viewRef.current;
      c.clearRect(0, 0, CW, CH);
      c.fillStyle = '#0b1220';
      c.fillRect(0, 0, CW, CH);

      // chai dịch
      const bx = 60, by = 28, bw = 170, bh = 210;
      c.fillStyle = 'rgba(255,255,255,0.05)';
      roundRect(c, bx, by, bw, bh, 16);
      c.fill();
      // mức dịch
      const lh = bh * fill;
      c.save();
      roundRect(c, bx, by, bw, bh, 16);
      c.clip();
      c.fillStyle = sign === 'mau' ? mixColor(color, '#b45309', 0.55) : color;
      c.globalAlpha = 0.72;
      c.fillRect(bx, by + bh - lh, bw, lh);
      // vẩn đục
      if (sign === 'duc') {
        c.globalAlpha = 0.45;
        c.fillStyle = '#e5e7eb';
        c.fillRect(bx, by + bh - lh, bw, lh);
      }
      // hạt tủa
      if (sign === 'tua') {
        c.globalAlpha = 0.85;
        c.fillStyle = '#f8fafc';
        for (const g of grains) {
          const gy = by + bh - lh + (((g.y + (t / 7000) * g.v) % 1) * lh);
          c.beginPath();
          c.arc(bx + 12 + g.x * (bw - 24), gy, g.r, 0, Math.PI * 2);
          c.fill();
        }
        // lớp lắng dưới đáy
        c.globalAlpha = 0.9;
        c.fillRect(bx, by + bh - 10, bw, 10);
      }
      c.restore();
      c.globalAlpha = 1;

      c.strokeStyle = level === 'bad' ? '#f87171' : level === 'warn' ? '#fbbf24' : 'rgba(255,255,255,0.3)';
      c.lineWidth = level ? 2.5 : 1.5;
      roundRect(c, bx, by, bw, bh, 16);
      c.stroke();

      // dây truyền + bầu đếm giọt
      c.strokeStyle = 'rgba(255,255,255,0.28)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(bx + bw / 2, by + bh);
      c.lineTo(bx + bw / 2, by + bh + 30);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.07)';
      roundRect(c, bx + bw / 2 - 16, by + bh + 30, 32, 52, 8);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.25)';
      c.lineWidth = 1.5;
      roundRect(c, bx + bw / 2 - 16, by + bh + 30, 32, 52, 8);
      c.stroke();
      // giọt rơi
      const dropY = by + bh + 36 + ((t / 9) % 40);
      c.fillStyle = sign === 'mau' ? mixColor(color, '#b45309', 0.55) : color;
      c.beginPath();
      c.arc(bx + bw / 2, dropY, 3.4, 0, Math.PI * 2);
      c.fill();

      // nhãn bên phải
      const tx = bx + bw + 52;
      c.textAlign = 'left';
      c.fillStyle = '#f1f5f9';
      c.font = 'bold 16px Inter, system-ui, sans-serif';
      c.fillText(drug ? drug.short : '—', tx, 54);
      c.font = '13px Inter, system-ui, sans-serif';
      c.fillStyle = 'rgba(255,255,255,0.72)';
      c.fillText(`${drug ? drug.doseLabel : ''} trong ${Math.round(totalVol)} mL ${nameOf(bagId)}`, tx, 78);
      c.fillText(`Nồng độ: ${fmt(finalConc, 2)} mg/mL`, tx, 100);
      c.fillText(`Tốc độ: ${Math.round(mlPerHour)} mL/giờ · ${infusionMin} phút`, tx, 122);
      if (partner) c.fillText(`Cùng đường: ${partner.short}`, tx, 144);

      c.font = 'bold 14px Inter, system-ui, sans-serif';
      if (sign) {
        c.fillStyle = level === 'bad' ? '#f87171' : '#fbbf24';
        c.fillText(`⚠ Dấu hiệu: ${SIGN_LABEL[sign]}`, tx, partner ? 176 : 154);
      } else {
        c.fillStyle = '#34d399';
        c.fillText('✓ Dung dịch trong, không dấu hiệu bất thường', tx, partner ? 176 : 154);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [drug, partner, bagId, finalConc, mlPerHour, infusionMin, totalVol, nameOf]);

  if (!drug) return null;

  const statusTone: Tone = worstLevel === 'bad' ? 'bad' : worstLevel === 'warn' ? 'warn' : 'ok';
  const statusText = worstLevel === 'bad'
    ? '⛔ Có tương kỵ — không được truyền'
    : worstLevel === 'warn'
      ? '⚠️ Có cảnh báo điều kiện'
      : '✓ Chưa phát hiện tương kỵ';

  return (
    <SimShell trai={[4]}
      accent={ACCENT}
      backHref="/space?b=clinic&domain=pharmacy"
      backLabel="BV Thực hành"
      title="💉 Pha thuốc tiêm và kiểm tra tương kỵ"
      status={{ text: statusText, tone: statusTone }}
      toast={toast}
      hint={
        <>
          🎯 <b>Nhiệm vụ:</b> hoàn nguyên lọ bột, pha loãng vào chai dịch truyền, đặt tốc độ truyền rồi
          kiểm tra tương kỵ trước khi giao cho buồng bệnh. Phải đúng cả bốn thứ: dung môi, nồng độ, tốc độ
          và nhãn. Bấm <b>Kiểm tra túi thuốc</b> khi thấy đã ổn.
        </>
      }
      source={
        <>
          <b>Căn cứ chuyên môn:</b> tờ hướng dẫn sử dụng của từng thuốc (FDA, MHRA, SmPC EU/UK),
          Paediatric Injectable Guidelines (Royal Children&apos;s Hospital), Handbook on Injectable Drugs,
          hướng dẫn tiêm truyền của NSW Health và tổng quan hệ thống 2024 về tương hợp Y-site của
          vancomycin với piperacilin–tazobactam. Nguồn của từng cặp tương kỵ hiện ngay trong ô cảnh báo.
          {' '}Đây là <b>mô phỏng dạy học</b>, không thay thế tờ hướng dẫn sử dụng của chính chế phẩm đang pha
          và hướng dẫn chuyên môn của cơ sở. Thời hạn sau pha thay đổi theo từng chế phẩm — phải đọc tờ
          hướng dẫn của đúng lô thuốc.
          {!fromDb && ' · Đang chạy bộ dữ liệu dự phòng trong trang (chưa nạp được nội dung từ máy chủ).'}
        </>
      }
    >
      {/* ── 1. Chọn thuốc ─────────────────────────────────────────── */}
      <SimPanel title="1 · Lọ thuốc cần pha">
        <div className={s.picker}>
          {drugs.map((d) => (
            <button
              key={d.id}
              type="button"
              className={s.pick}
              data-on={d.id === drugId ? '1' : '0'}
              onClick={() => setDrugId(d.id)}
            >
              {d.short}
              <span className={s.pickSub}>{d.form} · {d.doseLabel}</span>
            </button>
          ))}
        </div>
      </SimPanel>

      {/* ── 2. Hoàn nguyên ────────────────────────────────────────── */}
      {needsRecon ? (
        <SimPanel title="2 · Hoàn nguyên">
          <div className={s.picker}>
            {diluents.map((dl) => (
              <button
                key={dl.id}
                type="button"
                className={s.pick}
                data-on={dl.id === reconId ? '1' : '0'}
                onClick={() => setReconId(dl.id)}
              >
                {dl.short}
                <span className={s.pickSub}>{dl.note}</span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <SimRange
              label="Thể tích dung môi hoàn nguyên"
              value={reconVol}
              unit="mL"
              min={drug.reconVolRange[0]}
              max={drug.reconVolRange[1]}
              step={0.5}
              onChange={setReconVol}
              note={`Tờ HDSD khuyến cáo ${drug.reconVolMl} mL cho ${drug.doseLabel}.`}
            />
          </div>
          <div style={{ marginTop: 10 }}>
            <SimReadout
              cells={[
                { label: 'Nồng độ sau hoàn nguyên', value: `${fmt(reconConc, 1)} mg/mL`, tone: 'accent' },
                { label: 'Thể tích lấy ra', value: `${fmt(reconVol, 1)} mL` },
              ]}
            />
          </div>
          {reconAlert ? (
            <div className={`${s.alert} ${reconAlert.level === 'bad' ? s.alertBad : s.alertWarn}`}>
              <b>{reconAlert.level === 'bad' ? '⛔' : '⚠️'} Tương kỵ với dung môi hoàn nguyên ({SIGN_LABEL[reconAlert.sign]}):</b>{' '}
              {reconAlert.text}
              <span className={s.alertSrc}>Nguồn: {reconAlert.source}</span>
            </div>
          ) : null}
        </SimPanel>
      ) : (
        <SimPanel title="2 · Hoàn nguyên">
          <p className={s.note}>
            {drug.short} là {drug.form.toLowerCase()} — không phải hoàn nguyên. Sang thẳng bước pha loãng.
          </p>
        </SimPanel>
      )}

      {/* ── 3. Pha loãng + truyền ─────────────────────────────────── */}
      <SimPanel title="3 · Pha loãng vào chai dịch truyền">
        <div className={s.picker}>
          {diluents.filter((d) => d.id !== 'wfi').map((dl) => (
            <button
              key={dl.id}
              type="button"
              className={s.pick}
              data-on={dl.id === bagId ? '1' : '0'}
              onClick={() => setBagId(dl.id)}
            >
              {dl.short}
              <span className={s.pickSub}>{dl.note}</span>
            </button>
          ))}
        </div>
        <div className={s.grid2} style={{ marginTop: 12 }}>
          <SimRange
            label="Thể tích chai dịch"
            value={bagVol}
            unit="mL"
            min={50}
            max={500}
            step={50}
            onChange={setBagVol}
            note={drug.maxConcMgMl != null ? `Nồng độ khi truyền phải ≤ ${drug.maxConcMgMl} mg/mL.` : 'Tờ HDSD không nêu giới hạn nồng độ.'}
          />
          <SimRange
            label="Thời gian truyền"
            value={infusionMin}
            unit="phút"
            min={5}
            max={240}
            step={5}
            onChange={setInfusionMin}
            note={`Tối thiểu ${drug.minInfusionMin} phút${drug.maxRateMgMin != null ? `, tốc độ ≤ ${drug.maxRateMgMin} mg/phút` : ''}.`}
          />
        </div>
        <div style={{ marginTop: 10 }}>
          <SimReadout
            cells={[
              { label: 'Tổng thể tích', value: `${Math.round(totalVol)} mL` },
              {
                label: 'Nồng độ khi truyền',
                value: `${fmt(finalConc, 2)} mg/mL`,
                tone: drug.maxConcMgMl != null ? (finalConc <= drug.maxConcMgMl ? 'ok' : 'bad') : 'accent',
              },
              { label: 'Tốc độ', value: `${Math.round(mlPerHour)} mL/giờ` },
              {
                label: 'Tốc độ hoạt chất',
                value: `${fmt(mgPerMin, 1)} mg/phút`,
                tone: drug.maxRateMgMin != null ? (mgPerMin <= drug.maxRateMgMin ? 'ok' : 'bad') : 'neutral',
              },
            ]}
          />
        </div>
        {bagAlert ? (
          <div className={`${s.alert} ${bagAlert.level === 'bad' ? s.alertBad : s.alertWarn}`}>
            <b>{bagAlert.level === 'bad' ? '⛔' : '⚠️'} Tương kỵ với dịch pha loãng ({SIGN_LABEL[bagAlert.sign]}):</b>{' '}
            {bagAlert.text}
            <span className={s.alertSrc}>Nguồn: {bagAlert.source}</span>
          </div>
        ) : null}
      </SimPanel>

      {/* ── 4. Chạc chữ Y ─────────────────────────────────────────── */}
      <SimPanel title="4 · Thuốc truyền cùng đường (chạc chữ Y)">
        <div className={s.picker}>
          <button
            type="button"
            className={s.pick}
            data-on={partnerId === '' ? '1' : '0'}
            onClick={() => setPartnerId('')}
          >
            Không truyền cùng thuốc nào
            <span className={s.pickSub}>Đường truyền riêng cho {drug.short}</span>
          </button>
          {drugs.filter((d) => d.id !== drug.id).map((d) => (
            <button
              key={d.id}
              type="button"
              className={s.pick}
              data-on={d.id === partnerId ? '1' : '0'}
              onClick={() => setPartnerId(d.id)}
            >
              {d.short}
              <span className={s.pickSub}>{d.form}</span>
            </button>
          ))}
        </div>
        {ysiteAlert ? (
          <div className={`${s.alert} ${ysiteAlert.level === 'bad' ? s.alertBad : s.alertWarn}`}>
            <b>{ysiteAlert.level === 'bad' ? '⛔' : '⚠️'} Tương kỵ khi truyền cùng đường ({SIGN_LABEL[ysiteAlert.sign]}):</b>{' '}
            {ysiteAlert.text}
            <span className={s.alertSrc}>Nguồn: {ysiteAlert.source}</span>
          </div>
        ) : partnerId ? (
          <div className={`${s.alert} ${s.alertWarn}`}>
            <b>⚠️ Chưa có dữ liệu cho cặp {drug.short} – {partner?.short}.</b>{' '}
            Không tìm thấy cảnh báo không có nghĩa là hai thuốc tương hợp. Khi chưa có dữ liệu thì dùng
            hai đường riêng, hoặc truyền nối tiếp và tráng dây bằng dịch tương hợp giữa hai thuốc.
          </div>
        ) : null}
      </SimPanel>

      {/* ── 5. Canvas + thời gian sau pha ─────────────────────────── */}
      <SimPanel title="5 · Soi cảm quan túi thuốc">
        <div className={s.canvasWrap}>
          <canvas ref={cvRef} width={640} height={330} />
        </div>
        <div style={{ marginTop: 12 }}>
          <SimRange
            label="Đã pha được bao lâu (ở nhiệt độ phòng)"
            value={elapsedH}
            unit="giờ"
            min={0}
            max={24}
            step={1}
            onChange={setElapsedH}
            note={
              drug.stability?.roomH
                ? `Hạn sau pha của chế phẩm trong mô phỏng: ${drug.stability.roomH} giờ ở nhiệt độ phòng${drug.stability.fridgeH ? `, ${drug.stability.fridgeH} giờ ở 2–8 °C` : ''}. ${drug.stability.note}`
                : 'Chưa xác minh được thời hạn sau pha của thuốc này — mô phỏng không đặt mốc giờ. Theo tờ HDSD của chế phẩm.'
            }
          />
        </div>
        {overStability ? (
          <div className={`${s.alert} ${s.alertBad}`}>
            <b>⛔ Vượt thời hạn sau pha.</b> Túi đã pha {elapsedH} giờ, quá mốc {drug.stability?.roomH} giờ ở
            nhiệt độ phòng. Phải bỏ, không truyền — kể cả khi nhìn dung dịch vẫn trong.
          </div>
        ) : null}
        <p className={s.note}>Bảo quản sau pha: {drug.storageAfter}</p>
      </SimPanel>

      {/* ── 6. Bảng kiểm ──────────────────────────────────────────── */}
      <SimPanel title="6 · Bảng kiểm vô khuẩn và nhãn">
        <ul className={s.checks}>
          {[...ASEPTIC, ...LABEL_FIELDS].map((cItem) => (
            <li key={cItem.id}>
              <label className={s.check}>
                <input type="checkbox" checked={ticked.includes(cItem.id)} onChange={() => toggle(cItem.id)} />
                <span>{cItem.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className={s.btnRow}>
          <SimButton primary onClick={onGrade}>Kiểm tra túi thuốc</SimButton>
          <SimButton onClick={() => { setTicked([]); setGraded(null); setElapsedH(0); setPartnerId(''); }}>
            Làm lại từ đầu
          </SimButton>
        </div>
      </SimPanel>

      {/* ── 7. Kết quả ────────────────────────────────────────────── */}
      {graded ? (
        <SimPanel title={`7 · Kết quả chấm — ${graded.score}/100`}>
          <div className={s.scroll}>
            <table className={s.scoreTable}>
              <thead>
                <tr><th style={{ width: 54 }}>Đạt</th><th style={{ width: 190 }}>Hạng mục</th><th>Nhận xét</th></tr>
              </thead>
              <tbody>
                {graded.rows.map((r, i) => (
                  <tr key={i} className={r.ok ? s.rowOk : s.rowBad}>
                    <td>{r.ok ? '✓' : '✗'}</td>
                    <td>{r.label}</td>
                    <td>{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {drug.sources?.length ? (
            <p className={s.note}>
              <b>Nguồn cho {drug.short}:</b> {drug.sources.join(' · ')}
            </p>
          ) : null}
        </SimPanel>
      ) : null}
    </SimShell>
  );
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Trộn hai màu hex theo tỉ lệ — dùng để mô phỏng dung dịch ngả màu. */
function mixColor(a: string, b: string, k: number): string {
  const pa = hex(a), pb = hex(b);
  const m = pa.map((v, i) => Math.round(v * (1 - k) + pb[i] * k));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}
function hex(h: string): number[] {
  const v = h.replace('#', '');
  const n = v.length === 3 ? v.split('').map((x) => x + x).join('') : v;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
