'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, fmt, clamp, rngOf, gauss, submitAttempt, markSpaceDone } from '@/lib/sim';
import s from './theo-doi-inr.module.css';

// ─────────────────────────────────────────────────────────────────────────
// PHÒNG MÔ PHỎNG — Phòng khám chống đông (Dược lý – Lâm sàng)
//
// Mỗi tuần sinh viên chọn liều warfarin cho một bệnh nhân ảo, hệ thống mô phỏng
// chỉ số đông máu INR tuần sau (có đáp ứng trễ và dao động cá thể), vẽ biểu đồ
// theo thời gian với dải đích. Khi chỉ số lệch, sinh viên phải nghe lời kể của
// người bệnh để tìm nguyên nhân và chọn cách xử trí.
//
// MÔ HÌNH TOÁN nằm trong file này. NỘI DUNG HỌC — bệnh nhân, khoảng đích theo
// chỉ định, bảng tương tác, ngưỡng xử trí, nội dung tư vấn — nằm ở DB, collection
// 'pharm-theo-doi-inr' (nguồn seed: public/js/scenarios/_data/pharm-theo-doi-inr.js).
//
// ⚠️ Mô hình đáp ứng liều → INR là một XẤP XỈ DẠY HỌC, không phải mô hình dược
// động – dược lực học đã thẩm định. Nó chỉ nhằm cho người học cảm nhận ba điều:
// đáp ứng đến chậm vài ngày, mỗi người một độ nhạy, và chỉ số luôn dao động.
// Mọi CON SỐ LÂM SÀNG (khoảng đích, ngưỡng xử trí, danh sách tương tác) đều lấy
// từ hướng dẫn chuyên môn và ghi nguồn ở từng mục.
// ─────────────────────────────────────────────────────────────────────────

const COLLECTION = 'pharm-theo-doi-inr';
const ALIAS = 'theo-doi-inr';
const MAX_WEEKS = 16;
/** Tổng liều tuần quy chiếu của mô hình: ở mức này, người có độ nhạy 1,0 cho INR ≈ 2,5. */
const REF_WEEK_DOSE = 35;

// ───────────────────────────── Kiểu dữ liệu nội dung ─────────────────────────────

type CaseItem = {
  id: string; kind: 'case';
  patient: string; indication: string;
  target: number; rangeLo: number; rangeHi: number;
  startDoseMgWeek: number; sensitivity: number; noise: number;
  story: string; note?: string; extra?: string; source: string;
};

type InteractionItem = {
  id: string; kind: 'interaction';
  name: string; clue?: string; icon?: string;
  direction: 'up' | 'down' | 'bleed';
  effect: number; label: string;
  mechanism: string; action: string; source: string;
};

type HighInrItem = {
  id: string; kind: 'highinr'; order: number;
  from: number | null; to: number | null;
  fromEx?: boolean; toInc?: boolean;
  bleeding?: boolean; warnSigns?: boolean;
  label: string; action: string; grade?: string; source: string;
};

type AdviceItem = {
  id: string; kind: 'advice';
  icon?: string; title: string; body: string; source: string;
};

type Item = CaseItem | InteractionItem | HighInrItem | AdviceItem;

// Bộ dự phòng tối thiểu khi DB chưa seed collection.
const FALLBACK: Item[] = [
  {
    id: 'case-rung-nhi', kind: 'case',
    patient: 'Ông Nguyễn Văn Thành, 68 tuổi',
    indication: 'Rung nhĩ không do bệnh van tim',
    target: 2.5, rangeLo: 2.0, rangeHi: 3.0,
    startDoseMgWeek: 35, sensitivity: 1.0, noise: 0.18,
    story: 'Ông Thành rung nhĩ, dùng warfarin đã hai năm.',
    note: 'Hướng dẫn rung nhĩ 2023 khuyến cáo đích INR 2,0 – 3,0.',
    source: 'Hướng dẫn rung nhĩ 2023 của ACC/AHA/ACCP/HRS.',
  },
  {
    id: 'inter-cotrimoxazol', kind: 'interaction',
    name: 'Thêm cotrimoxazol', clue: 'Cháu đi khám vì tiểu buốt, bác sĩ cho một vỉ thuốc uống bảy ngày.',
    icon: '💊', direction: 'up', effect: 1.55, label: 'Làm TĂNG chỉ số',
    mechanism: 'Cotrimoxazol làm mạnh tác dụng của warfarin.',
    action: 'Xét nghiệm lại sớm và cân nhắc giảm liều.',
    source: 'Wells PS và cộng sự, Ann Intern Med 1994.',
  },
  {
    id: 'inter-rau-xanh', kind: 'interaction',
    name: 'Ăn nhiều rau xanh đậm hẳn lên', clue: 'Con gái cháu mới trồng rau cải, hai tuần nay bữa nào cũng có canh rau.',
    icon: '🥬', direction: 'down', effect: 0.7, label: 'Làm GIẢM chỉ số',
    mechanism: 'Vitamin K trong rau lá xanh đậm đảo ngược một phần tác dụng warfarin.',
    action: 'Không bắt kiêng tuyệt đối; giữ lượng rau ỔN ĐỊNH giữa các tuần.',
    source: 'Wigle P và cộng sự, Am Fam Physician 2013.',
  },
  {
    id: 'high-01', kind: 'highinr', order: 1, from: null, to: 4.5,
    label: 'Trên khoảng đích nhưng dưới 4,5 — không chảy máu',
    action: 'Giảm liều hoặc bỏ một liều, xét nghiệm dày hơn.',
    grade: 'Mức khuyến cáo 2C', source: 'Wigle P và cộng sự, Am Fam Physician 2013.',
  },
  {
    id: 'high-02', kind: 'highinr', order: 2, from: 4.5, to: 10, toInc: true,
    label: 'Từ 4,5 đến 10 — không chảy máu',
    action: 'Bỏ một đến hai liều. KHÔNG dùng vitamin K thường quy.',
    grade: 'Mức khuyến cáo 2B', source: 'Wigle P và cộng sự, Am Fam Physician 2013.',
  },
  {
    id: 'high-03', kind: 'highinr', order: 3, from: 10, fromEx: true, to: null,
    label: 'Trên 10 — không chảy máu đáng kể',
    action: 'Ngừng warfarin, vitamin K 2,5 – 5 mg uống một liều.',
    grade: 'Mức khuyến cáo 2C', source: 'Wigle P và cộng sự, Am Fam Physician 2013.',
  },
];

// ───────────────────────────── Mô hình (xấp xỉ dạy học) ─────────────────────────────

/**
 * Hệ số làm mượt của "kho tác dụng": tác dụng chống đông đến chậm vài ngày vì
 * phải đợi các yếu tố đông máu phụ thuộc vitamin K đã có sẵn trong máu thoái
 * giáng hết. 0,6 cho một bước tuần tương ứng độ trễ vài ngày.
 */
const SMOOTH = 0.6;

/** Tác dụng của việc xử trí khi chỉ số quá cao, áp cho tuần kế tiếp. */
const HOLD_FACTOR: Record<string, number> = {
  'high-01': 0.85, // giảm hoặc bỏ một liều
  'high-02': 0.72, // bỏ một đến hai liều
  'high-03': 0.45, // ngừng thuốc + vitamin K uống
  'high-04': 0.3, // xử trí chảy máu nặng
  'high-05': 1, // tư vấn dấu hiệu chảy máu — không đổi liều
};

type WeekRow = {
  week: number;
  doseMgWeek: number;
  reservoir: number;
  inr: number;
  eventId: string | null;
  inRange: boolean;
};

function stepWeek(
  prevReservoir: number, doseMgWeek: number, holdFactor: number,
  effect: number, sensitivity: number, noiseSd: number, rnd: () => number,
): { reservoir: number; inr: number } {
  const reservoir = prevReservoir + SMOOTH * (doseMgWeek * holdFactor - prevReservoir);
  const ratio = Math.max(0.05, ((reservoir * effect) / REF_WEEK_DOSE) * sensitivity);
  const inr = 1 + 1.5 * Math.pow(ratio, 1.3) + gauss(rnd, 0, noiseSd);
  return { reservoir, inr: clamp(inr, 0.9, 13) };
}

/** Dò dải xử trí ứng với một trị số INR (bỏ qua dải chảy máu và dải tư vấn). */
function pickBand(bands: HighInrItem[], inr: number): HighInrItem | null {
  for (const b of bands) {
    if (b.bleeding || b.warnSigns) continue;
    const loOk = b.from === null || (b.fromEx ? inr > b.from : inr >= b.from);
    const hiOk = b.to === null || (b.toInc ? inr <= b.to : inr < b.to);
    if (loOk && hiOk) return b;
  }
  return null;
}

// ───────────────────────────── Biểu đồ ─────────────────────────────

const CW = 760;
const CH = 330;
const M = { l: 46, r: 20, t: 18, b: 42 };

function drawChart(
  ctx: CanvasRenderingContext2D, rows: WeekRow[], lo: number, hi: number, target: number,
) {
  const x0 = M.l, y0 = M.t, x1 = CW - M.r, y1 = CH - M.b;
  const yMax = Math.max(5, ...rows.map((r) => r.inr + 0.6));
  const X = (w: number) => x0 + ((w - 1) / (MAX_WEEKS - 1)) * (x1 - x0);
  const Y = (v: number) => y1 - (clamp(v, 0, yMax) / yMax) * (y1 - y0);

  ctx.clearRect(0, 0, CW, CH);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CW, CH);

  // dải đích
  ctx.fillStyle = 'rgba(52,211,153,0.15)';
  ctx.fillRect(x0, Y(hi), x1 - x0, Y(lo) - Y(hi));
  ctx.strokeStyle = 'rgba(52,211,153,0.5)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(x0, Y(target)); ctx.lineTo(x1, Y(target)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(52,211,153,0.9)';
  ctx.font = '11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Dải đích ${fmt(lo, 1)} – ${fmt(hi, 1)}`, x0 + 8, Y(hi) + 14);

  // ngưỡng 4,5 và 10 (các mốc xử trí)
  [4.5, 10].forEach((mark) => {
    if (mark > yMax) return;
    ctx.strokeStyle = mark >= 10 ? 'rgba(248,113,113,0.8)' : 'rgba(251,191,36,0.55)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0, Y(mark)); ctx.lineTo(x1, Y(mark)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = mark >= 10 ? '#fca5a5' : '#fde68a';
    ctx.textAlign = 'right';
    ctx.fillText(`${fmt(mark, 1)}`, x1 - 4, Y(mark) - 4);
  });

  // trục
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  for (let v = 0; v <= yMax; v += 1) {
    ctx.fillText(String(v), x0 - 6, Y(v) + 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); ctx.stroke();
  }
  ctx.save();
  ctx.translate(13, (y0 + y1) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11.5px Inter, system-ui, sans-serif';
  ctx.fillText('Chỉ số đông máu INR', 0, 0);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px Inter, system-ui, sans-serif';
  for (let w = 1; w <= MAX_WEEKS; w += 3) ctx.fillText(`T${w}`, X(w), y1 + 16);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11.5px Inter, system-ui, sans-serif';
  ctx.fillText('Tuần theo dõi', (x0 + x1) / 2, y1 + 33);

  if (!rows.length) return;

  // đường nối
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  rows.forEach((r, i) => {
    const px = X(r.week), py = Y(r.inr);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // điểm đo
  rows.forEach((r) => {
    const px = X(r.week), py = Y(r.inr);
    ctx.fillStyle = r.inRange ? '#34d399' : r.inr > 4.5 ? '#f87171' : '#fbbf24';
    ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    if (r.eventId) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', px, py - 9);
    }
  });

  // nhãn điểm cuối
  const last = rows[rows.length - 1];
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Inter, system-ui, sans-serif';
  ctx.textAlign = last.week > MAX_WEEKS - 3 ? 'right' : 'left';
  ctx.fillText(fmt(last.inr, 1), X(last.week) + (last.week > MAX_WEEKS - 3 ? -9 : 9), Y(last.inr) + 4);
}

// ───────────────────────────────── Trang ─────────────────────────────────

export default function TheoDoiInrPage() {
  const [items, setItems] = useState<Item[]>(FALLBACK);
  const [toast, say] = useSimToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [caseId, setCaseId] = useState('case-rung-nhi');
  const [rows, setRows] = useState<WeekRow[]>([]);
  const [dose, setDose] = useState(35);
  const [causeAns, setCauseAns] = useState('');
  const [bandAns, setBandAns] = useState('');
  const [causeFb, setCauseFb] = useState<{ ok: boolean; text: string } | null>(null);
  const [bandFb, setBandFb] = useState<{ ok: boolean; text: string } | null>(null);
  const [decisions, setDecisions] = useState({ correct: 0, total: 0 });
  const [pendingHold, setPendingHold] = useState(1);
  const sentRef = useRef(false);

  useEffect(() => {
    let alive = true;
    fetchContent<Item>(COLLECTION).then((data) => {
      if (!alive || !data.length) return;
      const ok = data.filter((r) => r && typeof r === 'object' && 'kind' in r && 'id' in r);
      if (ok.length) setItems(ok);
    });
    return () => { alive = false; };
  }, []);

  const cases = useMemo(() => items.filter((i): i is CaseItem => i.kind === 'case'), [items]);
  const interactions = useMemo(
    () => items.filter((i): i is InteractionItem => i.kind === 'interaction'),
    [items],
  );
  const bands = useMemo(
    () => items
      .filter((i): i is HighInrItem => i.kind === 'highinr')
      .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [items],
  );
  const advices = useMemo(() => items.filter((i): i is AdviceItem => i.kind === 'advice'), [items]);

  const pt = useMemo(() => cases.find((c) => c.id === caseId) || cases[0] || null, [cases, caseId]);

  /**
   * Lịch biến cố và nhiễu của cả đợt theo dõi — sinh một lần từ hạt giống là mã
   * bệnh nhân, nên cùng một bệnh nhân thì mọi sinh viên gặp cùng chuỗi tình
   * huống và giảng viên chấm lại được.
   */
  const schedule = useMemo(() => {
    if (!pt || !interactions.length) return [];
    const rnd = rngOf(`inr:${pt.id}`);
    const out: { eventId: string | null; seed: number }[] = [];
    for (let w = 1; w <= MAX_WEEKS; w++) {
      const roll = rnd();
      const pick = rnd();
      const seed = Math.floor(rnd() * 1e9);
      // Tuần 1 và 2 để người học làm quen, chưa có biến cố.
      const eventId = w >= 3 && roll < 0.42
        ? interactions[Math.floor(pick * interactions.length) % interactions.length].id
        : null;
      out.push({ eventId, seed });
    }
    return out;
  }, [pt, interactions]);

  // Khởi động lại khi đổi bệnh nhân.
  const resetRun = useCallback(() => {
    if (!pt) return;
    setRows([]);
    setDose(pt.startDoseMgWeek);
    setCauseAns(''); setBandAns(''); setCauseFb(null); setBandFb(null);
    setDecisions({ correct: 0, total: 0 });
    setPendingHold(1);
    sentRef.current = false;
  }, [pt]);

  useEffect(() => { resetRun(); }, [resetRun]);

  // Tuần đầu tiên: tính ngay khi có bệnh nhân và lịch.
  useEffect(() => {
    if (!pt || rows.length || !schedule.length) return;
    const rnd = rngOf(schedule[0].seed);
    const { reservoir, inr } = stepWeek(pt.startDoseMgWeek, pt.startDoseMgWeek, 1, 1, pt.sensitivity, pt.noise, rnd);
    setRows([{
      week: 1, doseMgWeek: pt.startDoseMgWeek, reservoir, inr,
      eventId: null, inRange: inr >= pt.rangeLo && inr <= pt.rangeHi,
    }]);
  }, [pt, rows.length, schedule]);

  const last = rows.length ? rows[rows.length - 1] : null;
  const lastEvent = last?.eventId ? interactions.find((i) => i.id === last.eventId) || null : null;
  const correctBand = last && pt && last.inr > pt.rangeHi ? pickBand(bands, last.inr) : null;
  const needCause = !!lastEvent && !causeFb;
  const needBand = !!correctBand && !bandFb;
  const finished = rows.length >= MAX_WEEKS;

  // ── vẽ lại biểu đồ ──
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !pt) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    drawChart(ctx, rows, pt.rangeLo, pt.rangeHi, pt.target);
  }, [rows, pt]);

  // ── chấm nguyên nhân ──
  const answerCause = useCallback(() => {
    if (!lastEvent || !causeAns) return;
    const ok = causeAns === lastEvent.id;
    const chosen = interactions.find((i) => i.id === causeAns);
    setCauseFb({
      ok,
      text: ok
        ? `✓ Đúng — ${lastEvent.name}. ${lastEvent.mechanism} ➜ Xử trí: ${lastEvent.action}`
        : `✗ Chưa đúng. Bạn chọn "${chosen?.name || '—'}". Nguyên nhân thật là ${lastEvent.name}. ${lastEvent.mechanism} ➜ Xử trí: ${lastEvent.action}`,
    });
    setDecisions((d) => ({ correct: d.correct + (ok ? 1 : 0), total: d.total + 1 }));
    say(ok ? '🔎 Bắt đúng nguyên nhân!' : '🔎 Chưa đúng — đọc lời giải.');
  }, [lastEvent, causeAns, interactions, say]);

  // ── chấm xử trí chỉ số cao ──
  const answerBand = useCallback(() => {
    if (!correctBand || !bandAns) return;
    const ok = bandAns === correctBand.id;
    const chosen = bands.find((b) => b.id === bandAns);
    setBandFb({
      ok,
      text: ok
        ? `✓ Đúng dải xử trí — ${correctBand.label}. ${correctBand.action}${correctBand.grade ? ` (${correctBand.grade})` : ''}`
        : `✗ Chưa đúng. Chỉ số ${fmt(last?.inr || 0, 1)} rơi vào dải "${correctBand.label}" → ${correctBand.action}${correctBand.grade ? ` (${correctBand.grade})` : ''} Bạn chọn "${chosen?.label || '—'}".`,
    });
    setDecisions((d) => ({ correct: d.correct + (ok ? 1 : 0), total: d.total + 1 }));
    // Xử trí đã chọn tác động lên tuần kế tiếp.
    setPendingHold(HOLD_FACTOR[bandAns] ?? 1);
    say(ok ? '✅ Xử trí đúng ngưỡng!' : '⚠️ Sai ngưỡng xử trí — xem lại bảng.');
  }, [correctBand, bandAns, bands, last, say]);

  // ── sang tuần sau ──
  const nextWeek = useCallback(() => {
    if (!pt || !last || finished) return;
    const w = last.week + 1;
    const sch = schedule[w - 1];
    const ev = sch?.eventId ? interactions.find((i) => i.id === sch.eventId) || null : null;
    const rnd = rngOf(sch?.seed ?? w);
    const { reservoir, inr } = stepWeek(
      last.reservoir, dose, pendingHold, ev?.effect ?? 1, pt.sensitivity, pt.noise, rnd,
    );
    setRows((r) => [...r, {
      week: w, doseMgWeek: dose, reservoir, inr,
      eventId: ev?.id ?? null, inRange: inr >= pt.rangeLo && inr <= pt.rangeHi,
    }]);
    setPendingHold(1);
    setCauseAns(''); setBandAns(''); setCauseFb(null); setBandFb(null);
  }, [pt, last, finished, schedule, interactions, dose, pendingHold]);

  // ── tỷ lệ thời gian trong khoảng đích ──
  const ttr = rows.length ? (rows.filter((r) => r.inRange).length / rows.length) * 100 : 0;
  const decisionAcc = decisions.total ? (decisions.correct / decisions.total) * 100 : 100;
  const finalScore = Math.round(0.7 * ttr + 0.3 * decisionAcc);

  // Nộp điểm khi hết đợt theo dõi.
  useEffect(() => {
    if (!finished || sentRef.current || !pt) return;
    sentRef.current = true;
    submitAttempt({
      version: ALIAS,
      score: finalScore,
      correct: rows.filter((r) => r.inRange).length,
      total: rows.length,
      details: {
        caseId: pt.id,
        ttr: Math.round(ttr),
        decisions,
        weeks: rows.map((r) => ({ w: r.week, inr: Math.round(r.inr * 10) / 10, dose: r.doseMgWeek, ev: r.eventId })),
      },
    });
    markSpaceDone(ALIAS);
    say(`🏁 Hết ${MAX_WEEKS} tuần — thời gian trong đích ${fmt(ttr, 0)}%, điểm ${finalScore}/100.`);
  }, [finished, pt, finalScore, ttr, rows, decisions, say]);

  const ttrTone: Tone = ttr >= 70 ? 'ok' : ttr >= 50 ? 'warn' : 'bad';
  const inrTone: Tone = !last ? 'neutral'
    : last.inRange ? 'ok'
      : last.inr > 4.5 ? 'bad' : 'warn';

  const canAdvance = !finished && !needCause && !needBand;

  return (
    <SimShell trai={[1]}
      accent="#ec4899"
      backHref="/space?b=clinpharm&domain=pharmacy"
      backLabel="Dược lý – Lâm sàng"
      title="🩸 Phòng khám chống đông — theo dõi INR"
      status={
        last
          ? { text: `Tuần ${last.week}/${MAX_WEEKS} · INR ${fmt(last.inr, 1)}`, tone: inrTone }
          : undefined
      }
      hint={
        <>
          🎯 <b>Mục tiêu:</b> giữ chỉ số đông máu của người bệnh trong dải đích càng nhiều tuần càng
          tốt. Mỗi tuần: đọc kết quả, nghe người bệnh kể (nếu có gì bất thường), tìm ra nguyên nhân,
          xử trí nếu chỉ số quá cao, rồi đặt liều cho tuần sau. Điểm chấm theo{' '}
          <b>tỷ lệ thời gian trong khoảng đích</b> cộng độ chính xác của các quyết định.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Nguồn chuyên môn:</b> khoảng đích theo chỉ định — rung nhĩ: hướng dẫn chẩn đoán và xử trí
          rung nhĩ 2023 của ACC/AHA/ACCP/HRS (đích INR 2,0 – 3,0, khuyến cáo loại 1, bằng chứng B-R);
          van tim cơ học: hướng dẫn bệnh van tim 2020 của ACC/AHA (van hai lá cơ học đích 3,0; van động
          mạch chủ cơ học hai cánh không có yếu tố nguy cơ đích 2,5; có yếu tố nguy cơ hoặc van thế hệ
          cũ đích 3,0; van On-X 1,5 – 2,0 kèm aspirin, loại 2b); huyết khối tĩnh mạch: hướng dẫn CHEST
          ấn bản 9 (khoảng 2,0 – 3,0, đích 2,5, khuyến cáo 1B) · ngưỡng xử trí khi chỉ số quá cao và quy
          tắc chỉnh 5 – 20% tổng liều tuần theo Wigle P và cộng sự, <i>Am Fam Physician</i> 2013, tóm
          tắt hướng dẫn CHEST ấn bản 9 (Holbrook A và cộng sự, <i>Chest</i> 2012;141(2 Suppl):e152S–84S)
          · xử trí chảy máu nặng theo lộ trình quyết định đồng thuận chuyên gia 2020 của ACC
          (Tomaselli GF và cộng sự, <i>J Am Coll Cardiol</i> 2020;76(5):594–622) · danh sách tương tác
          theo Holbrook AM và cộng sự, <i>Arch Intern Med</i> 2005;165:1095–106 và Wells PS và cộng sự,{' '}
          <i>Ann Intern Med</i> 1994 · tác động của rượu theo tài liệu tra cứu warfarin của dịch vụ
          chống đông Đại học Washington và hướng dẫn người bệnh của Hội Tim mạch Hoa Kỳ. Quan hệ liều →
          chỉ số trong mô phỏng là XẤP XỈ DẠY HỌC, không phải mô hình đã thẩm định.{' '}
          <b>
            Đây là công cụ mô phỏng dạy học. Không dùng để quyết định điều trị trên người bệnh thật.
            Bệnh nhân là nhân vật hư cấu.
          </b>
        </>
      }
    >
      {/* ───────────── Chọn bệnh nhân ───────────── */}
      <SimPanel title="1 · Bệnh nhân và khoảng đích theo chỉ định">
        <div className={s.segRow} style={{ marginBottom: 12 }}>
          {cases.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`${s.seg} ${pt?.id === c.id ? s.segOn : ''}`}
              onClick={() => setCaseId(c.id)}
            >
              {c.indication}
            </button>
          ))}
        </div>
        {pt ? (
          <div className={s.patientBox}>
            <b>{pt.patient}</b> — {pt.indication} (nhân vật hư cấu)
            <br />
            {pt.story}
            <br />
            <b style={{ color: 'var(--sim-accent)' }}>
              Dải đích: INR {fmt(pt.rangeLo, 1)} – {fmt(pt.rangeHi, 1)} (đích {fmt(pt.target, 1)})
            </b>
            {pt.note ? <><br />{pt.note}</> : null}
            {pt.extra ? <><br />➕ {pt.extra}</> : null}
            <div className={s.srcLine}>📚 {pt.source}</div>
          </div>
        ) : null}
      </SimPanel>

      {/* ───────────── Biểu đồ và điều hành tuần ───────────── */}
      <SimPanel
        title="2 · Diễn biến theo tuần"
        actions={<SimButton onClick={resetRun}>Bắt đầu lại</SimButton>}
      >
        <canvas ref={canvasRef} className={s.canvas} width={CW} height={CH} />
        <div style={{ height: 12 }} />
        <SimReadout
          cells={[
            { label: 'Tuần', value: `${rows.length}/${MAX_WEEKS}` },
            { label: 'INR mới nhất', value: last ? fmt(last.inr, 1) : '—', tone: inrTone },
            { label: 'Thời gian trong đích', value: `${fmt(ttr, 0)}%`, tone: ttrTone },
            { label: 'Quyết định đúng', value: `${decisions.correct}/${decisions.total}` },
            { label: 'Liều tuần hiện tại', value: `${fmt(dose, 0)} mg` },
          ]}
        />
        <div className={s.muted} style={{ marginTop: 8 }}>
          Tỷ lệ thời gian trong khoảng đích ở đây tính đơn giản bằng tỷ lệ số lần xét nghiệm nằm trong
          dải đích. Trên lâm sàng, chỉ tiêu này thường được tính bằng phương pháp nội suy tuyến tính
          giữa hai lần đo. Mốc chất lượng thường nhắc tới là trên 70%.
        </div>

        {/* lời kể của người bệnh */}
        {lastEvent ? (
          <div className={s.clue}>
            <b>🗣️ Hỏi bệnh tuần này — người bệnh kể:</b>
            <br />
            &ldquo;{lastEvent.clue || lastEvent.name}&rdquo;
          </div>
        ) : null}

        {lastEvent ? (
          <>
            <div className={s.row} style={{ marginTop: 12 }}>
              <label className={s.field} style={{ flex: '2 1 320px' }}>
                <span>Theo bạn, nguyên nhân nào làm chỉ số lệch tuần này?</span>
                <select value={causeAns} onChange={(e) => setCauseAns(e.target.value)} disabled={!!causeFb}>
                  <option value="">— chọn nguyên nhân —</option>
                  {interactions.map((i) => (
                    <option key={i.id} value={i.id}>{i.icon ? `${i.icon} ` : ''}{i.name}</option>
                  ))}
                </select>
              </label>
              <SimButton primary onClick={answerCause} disabled={!causeAns || !!causeFb}>
                Trả lời
              </SimButton>
            </div>
            {causeFb ? (
              <div className={`${s.fb} ${causeFb.ok ? s.fbOk : s.fbBad}`}>{causeFb.text}</div>
            ) : null}
          </>
        ) : null}

        {/* xử trí khi chỉ số quá cao */}
        {correctBand ? (
          <>
            <div className={`${s.fb} ${last && last.inr > 4.5 ? s.fbBad : s.fbWarn}`}>
              ⚠️ Chỉ số <b>{fmt(last?.inr || 0, 1)}</b> đã vượt dải đích ({fmt(pt?.rangeHi || 0, 1)}).
              Chọn cách xử trí đúng theo ngưỡng.
            </div>
            <div className={s.row} style={{ marginTop: 12 }}>
              <label className={s.field} style={{ flex: '2 1 320px' }}>
                <span>Xử trí nào đúng với mức chỉ số này?</span>
                <select value={bandAns} onChange={(e) => setBandAns(e.target.value)} disabled={!!bandFb}>
                  <option value="">— chọn cách xử trí —</option>
                  {bands.filter((b) => !b.warnSigns).map((b) => (
                    <option key={b.id} value={b.id}>{b.label}</option>
                  ))}
                </select>
              </label>
              <SimButton primary onClick={answerBand} disabled={!bandAns || !!bandFb}>
                Trả lời
              </SimButton>
            </div>
            {bandFb ? <div className={`${s.fb} ${bandFb.ok ? s.fbOk : s.fbBad}`}>{bandFb.text}</div> : null}
          </>
        ) : null}

        {/* đặt liều tuần sau */}
        {!finished ? (
          <>
            <h3 style={{ fontSize: 13, margin: '18px 0 8px', opacity: 0.9 }}>
              Liều cho tuần sau — chỉnh theo TỔNG LIỀU TUẦN
            </h3>
            <SimRange
              label="Tổng liều warfarin mỗi tuần"
              value={Math.round(dose * 10) / 10}
              unit="mg"
              min={7}
              max={84}
              step={0.5}
              onChange={setDose}
              note={`Trung bình ${fmt(dose / 7, 1)} mg mỗi ngày. Hướng dẫn: khi cần đổi liều thì đổi 5 – 20% tổng liều tuần.`}
            />
            <div className={s.segRow} style={{ marginTop: 10 }}>
              {[-20, -10, 0, 10, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className={`${s.seg} ${s.segSm}`}
                  onClick={() => {
                    const base = last?.doseMgWeek ?? dose;
                    setDose(clamp(Math.round(base * (1 + pct / 100) * 2) / 2, 7, 84));
                  }}
                >
                  {pct === 0 ? 'Giữ nguyên' : `${pct > 0 ? '+' : ''}${pct}%`}
                </button>
              ))}
            </div>
            <div className={s.btnRow}>
              <SimButton primary onClick={nextWeek} disabled={!canAdvance}>
                Sang tuần sau →
              </SimButton>
            </div>
            {!canAdvance ? (
              <div className={s.muted} style={{ marginTop: 8 }}>
                Trả lời xong phần hỏi bệnh và phần xử trí ở trên thì mới sang tuần sau được.
              </div>
            ) : null}
          </>
        ) : (
          <div className={`${s.fb} ${ttr >= 70 ? s.fbOk : s.fbWarn}`}>
            🏁 <b>Hết {MAX_WEEKS} tuần.</b> Thời gian trong khoảng đích: <b>{fmt(ttr, 0)}%</b>.
            Quyết định đúng: {decisions.correct}/{decisions.total}. Điểm: <b>{finalScore}/100</b>.
            {ttr >= 70
              ? ' Đạt mốc chất lượng thường được nhắc tới (trên 70%).'
              : ' Chưa tới mốc 70% — thử lại và chú ý đừng đổi liều quá tay khi chỉ số chỉ lệch một chút.'}
          </div>
        )}
      </SimPanel>

      {/* ───────────── Bảng xử trí khi chỉ số quá cao ───────────── */}
      <SimPanel gon title="3 · Chỉ số quá cao thì xử trí thế nào">
        <div className={s.tableScroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Mức chỉ số</th>
                <th>Xử trí</th>
                <th>Mức khuyến cáo</th>
              </tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.id} className={correctBand?.id === b.id ? s.fbWarn : ''}>
                  <td className={b.bleeding ? s.up : ''}>{b.label}</td>
                  <td>{b.action}</td>
                  <td style={{ whiteSpace: 'nowrap', opacity: 0.8 }}>{b.grade || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {bands.length ? <div className={s.srcLine}>📚 {bands[0].source}</div> : null}
      </SimPanel>

      {/* ───────────── Bảng tương tác ───────────── */}
      <SimPanel gon title="4 · Những thứ làm lệch chỉ số">
        <div className={s.tableScroll}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Tình huống</th>
                <th>Chiều tác động</th>
                <th>Cơ chế và cách xử trí</th>
              </tr>
            </thead>
            <tbody>
              {interactions.map((i) => (
                <tr key={i.id}>
                  <td>{i.icon ? `${i.icon} ` : ''}{i.name}</td>
                  <td className={i.direction === 'up' ? s.up : i.direction === 'down' ? s.down : s.bleed}>
                    {i.label}
                  </td>
                  <td>
                    {i.mechanism} <b>➜</b> {i.action}
                    <div className={s.srcLine}>📚 {i.source}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SimPanel>

      {/* ───────────── Tư vấn người bệnh ───────────── */}
      {advices.length ? (
        <SimPanel gon title="5 · Tư vấn người bệnh">
          <div className={s.adviceGrid}>
            {advices.map((a) => (
              <div key={a.id} className={s.advice}>
                <div className={s.adviceTitle}>{a.icon ? `${a.icon} ` : ''}{a.title}</div>
                {a.body}
                <div className={s.srcLine}>📚 {a.source}</div>
              </div>
            ))}
          </div>
        </SimPanel>
      ) : null}
    </SimShell>
  );
}
