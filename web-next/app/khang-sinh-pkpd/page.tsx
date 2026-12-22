'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, fmt, clamp, submitAttempt, markSpaceDone } from '@/lib/sim';
import s from './khang-sinh-pkpd.module.css';

// ─────────────────────────────────────────────────────────────────────────
// PHÒNG MÔ PHỎNG — Chỉ số dược động học/dược lực học của kháng sinh (BV Thực hành)
//
// Ba kiểu chỉ số quyết định hiệu quả kháng sinh, và cách tối ưu chế độ liều cho
// từng kiểu. Sinh viên chỉnh liều, khoảng cách liều, thời gian truyền và ngưỡng
// ức chế tối thiểu của vi khuẩn rồi xem chỉ số đạt hay chưa đạt đích.
//
// MÔ HÌNH TOÁN (một ngăn, truyền ngắt quãng, cộng gộp nhiều liều tới trạng thái
// ổn định) nằm trong file này. NỘI DUNG HỌC — ba nhóm chỉ số, đích của từng
// chỉ số, kháng sinh đại diện, cách tối ưu, phần theo dõi nồng độ trong máu —
// nằm ở DB, collection 'pharm-khang-sinh-pkpd'
// (nguồn seed: public/js/scenarios/_data/pharm-khang-sinh-pkpd.js).
//
// ⚠️ Trang KHÔNG chứa hằng số dược động học của từng thuốc (thời gian bán thải,
// thể tích phân bố): những giá trị ấy thay đổi rất mạnh theo từng người bệnh nên
// sinh viên tự đặt bằng thanh trượt, đúng như khi đọc kết quả định lượng của một
// ca cụ thể. Chỉ các ĐÍCH PK/PD là con số có nguồn.
// ─────────────────────────────────────────────────────────────────────────

const COLLECTION = 'pharm-khang-sinh-pkpd';
const ALIAS = 'khang-sinh-pkpd';

// ───────────────────────────── Kiểu dữ liệu nội dung ─────────────────────────────

type IndexKind = 'time' | 'conc' | 'auc';

type TargetRow = {
  id: string;
  drug: string;
  value: string;
  index: IndexKind;
  lo: number;
  hi?: number | null;
  /** Chỉ số phụ cần đạt kèm (vd quinolon còn cần Cmax/MIC ≥ 12). */
  alsoCmaxMic?: number;
};

type GroupItem = {
  id: string;
  kind: 'group';
  key: IndexKind;
  name: string;
  indexLabel: string;
  indexVn: string;
  color: string;
  idea: string;
  targets: TargetRow[];
  optimize: string;
  caution?: string;
  source: string;
};

type TdmItem = {
  id: string;
  kind: 'tdm';
  name: string;
  subtitle?: string;
  indexLabel: string;
  targetLo: number;
  targetHi: number;
  unit: string;
  assumeMic: number;
  indication?: string;
  why?: string;
  toxicity?: string;
  method?: string;
  source: string;
  noteUnverified?: string;
};

type Item = GroupItem | TdmItem;

// Bộ dự phòng tối thiểu khi DB chưa seed collection.
const FALLBACK: Item[] = [
  {
    id: 'grp-time', kind: 'group', key: 'time', name: 'Phụ thuộc thời gian',
    indexLabel: '%fT > MIC',
    indexVn: 'Phần trăm thời gian giữa hai liều mà nồng độ thuốc tự do còn trên ngưỡng ức chế',
    color: '#84cc16',
    idea: 'Thuốc phải bám đủ lâu trên ngưỡng ức chế; nâng đỉnh lên cao không thêm lợi ích.',
    targets: [
      { id: 'tgt-pen', drug: 'Nhóm penicillin', value: '50 – 100% fT > MIC', index: 'time', lo: 50, hi: 100 },
      { id: 'tgt-carb', drug: 'Nhóm carbapenem', value: '50 – 100% fT > MIC', index: 'time', lo: 50, hi: 100 },
    ],
    optimize: 'Chia nhỏ liều hoặc truyền kéo dài 3 – 4 giờ sau một liều nạp.',
    source: 'Gavelli F và cộng sự, Intern Emerg Med 2021;16(6):1649–61.',
  },
  {
    id: 'grp-conc', kind: 'group', key: 'conc', name: 'Phụ thuộc nồng độ',
    indexLabel: 'Cmax / MIC',
    indexVn: 'Tỷ số giữa nồng độ đỉnh và ngưỡng ức chế',
    color: '#38bdf8',
    idea: 'Đỉnh càng cao diệt khuẩn càng nhanh; tác dụng hậu kháng sinh cho phép đáy thấp.',
    targets: [
      { id: 'tgt-amg', drug: 'Nhóm aminoglycosid', value: 'Cmax / MIC ≥ 8 – 10', index: 'conc', lo: 8, hi: null },
    ],
    optimize: 'Dồn cả liều ngày vào một lần.',
    source: 'Gavelli F và cộng sự, Intern Emerg Med 2021;16(6):1649–61.',
  },
  {
    id: 'grp-auc', kind: 'group', key: 'auc', name: 'Phụ thuộc tổng lượng thuốc',
    indexLabel: 'AUC 0–24 / MIC',
    indexVn: 'Tỷ số giữa diện tích dưới đường cong trong 24 giờ và ngưỡng ức chế',
    color: '#f472b6',
    idea: 'Quyết định là tổng lượng thuốc vi khuẩn phải hứng trong một ngày.',
    targets: [
      { id: 'tgt-fq', drug: 'Nhóm quinolon', value: 'AUC 0–24 / MIC ≥ 125 – 250', index: 'auc', lo: 125, hi: null, alsoCmaxMic: 12 },
      { id: 'tgt-van', drug: 'Vancomycin', value: 'AUC 0–24 / MIC 400 – 600 mg·giờ/L (giả định MIC 1 mg/L)', index: 'auc', lo: 400, hi: 600 },
    ],
    optimize: 'Bảo đảm đủ tổng liều ngày.',
    source: 'Rybak MJ và cộng sự, Am J Health Syst Pharm 2020;77(11):835–63.',
  },
];

// ───────────────────────────── Mô hình toán ─────────────────────────────

type PkParams = { dose: number; tau: number; tinf: number; thalf: number; vd: number };

/** Số liều đã cho trước cửa sổ quan sát — đủ nhiều để coi là trạng thái ổn định. */
const PRE_DOSES = 40;

/**
 * Nồng độ tại thời điểm t (giờ, tính từ liều đầu tiên) — mô hình một ngăn,
 * truyền tĩnh mạch ngắt quãng tốc độ không đổi, cộng gộp (nguyên lý chồng chất)
 * đóng góp của mọi liều đã cho:
 *   trong lúc truyền (0 ≤ s ≤ T):  C = R₀/(Vd·ke) · (1 − e^(−ke·s))
 *   sau khi ngừng truyền (s > T):  C = R₀/(Vd·ke) · (1 − e^(−ke·T)) · e^(−ke·(s−T))
 * với R₀ = liều / thời gian truyền (mg/giờ), ke = ln2 / t½.
 */
function concAt(t: number, p: PkParams): number {
  const ke = Math.LN2 / p.thalf;
  const r0 = p.dose / p.tinf;
  const plateau = r0 / (p.vd * ke);
  let c = 0;
  const nMax = Math.floor(t / p.tau);
  for (let n = 0; n <= nMax; n++) {
    const sTime = t - n * p.tau;
    if (sTime < 0) continue;
    if (sTime <= p.tinf) c += plateau * (1 - Math.exp(-ke * sTime));
    else c += plateau * (1 - Math.exp(-ke * p.tinf)) * Math.exp(-ke * (sTime - p.tinf));
  }
  return c;
}

/** Nồng độ ở trạng thái ổn định, với t đếm từ đầu một khoảng liều. */
function concSS(t: number, p: PkParams): number {
  return concAt(PRE_DOSES * p.tau + t, p);
}

type Metrics = {
  cmax: number;
  cmin: number;
  /** % thời gian nồng độ TỰ DO còn trên ngưỡng ức chế, trong một khoảng liều. */
  ftGtMic: number;
  aucTau: number;
  auc24: number;
  cmaxMic: number;
  auc24Mic: number;
};

/** Đo các chỉ số trên MỘT khoảng liều ở trạng thái ổn định. */
function measure(p: PkParams, mic: number, fu: number): Metrics {
  const N = 600;
  let cmax = 0;
  let cmin = Infinity;
  let above = 0;
  let auc = 0;
  let prev = 0;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * p.tau;
    const c = concSS(t, p);
    if (c > cmax) cmax = c;
    if (c < cmin) cmin = c;
    if (c * fu > mic) above++;
    if (i > 0) auc += ((prev + c) / 2) * (p.tau / N);
    prev = c;
  }
  const auc24 = auc * (24 / p.tau);
  return {
    cmax,
    cmin: Number.isFinite(cmin) ? cmin : 0,
    ftGtMic: (above / (N + 1)) * 100,
    aucTau: auc,
    auc24,
    cmaxMic: mic > 0 ? cmax / mic : 0,
    auc24Mic: mic > 0 ? auc24 / mic : 0,
  };
}

/** Tính diện tích dưới đường cong trong 24 giờ từ HAI nồng độ đo được. */
function aucFromTwoLevels(
  cpeak: number, ctrough: number, dtHours: number, tau: number, tinf: number,
): { ke: number; thalf: number; aucTau: number; auc24: number } | null {
  if (!(cpeak > 0) || !(ctrough > 0) || !(dtHours > 0) || !(tau > 0) || cpeak <= ctrough) return null;
  const ke = Math.log(cpeak / ctrough) / dtHours;
  if (!(ke > 0)) return null;
  // Giai đoạn truyền: hình thang tuyến tính giữa nồng độ đáy và nồng độ đỉnh.
  const aucInfusion = ((ctrough + cpeak) / 2) * tinf;
  // Giai đoạn thải trừ: tích phân của đoạn giảm theo hàm mũ từ đỉnh xuống đáy.
  const aucElim = (cpeak - ctrough) / ke;
  const aucTau = aucInfusion + aucElim;
  return { ke, thalf: Math.LN2 / ke, aucTau, auc24: aucTau * (24 / tau) };
}

// ───────────────────────────── Canvas ─────────────────────────────

const CW = 760;
const CH = 400;
const M = { l: 56, r: 22, t: 20, b: 48 };

function drawChart(
  ctx: CanvasRenderingContext2D,
  p: PkParams,
  mic: number,
  fu: number,
  color: string,
) {
  const x0 = M.l, y0 = M.t, x1 = CW - M.r, y1 = CH - M.b;
  const tMax = p.tau * 3; // hiển thị 3 khoảng liều ở trạng thái ổn định
  const peak = concSS(Math.min(p.tinf, p.tau), p);
  const yMax = Math.max(peak * 1.15, mic * 2.2, 1);
  const X = (t: number) => x0 + (t / tMax) * (x1 - x0);
  const Y = (c: number) => y1 - (clamp(c, 0, yMax) / yMax) * (y1 - y0);

  ctx.clearRect(0, 0, CW, CH);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CW, CH);

  // lấy mẫu đường cong
  const N = 540;
  const pts: { t: number; c: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * tMax;
    pts.push({ t, c: concSS(t, p) });
  }

  // ── tô diện tích dưới đường cong của KHOẢNG LIỀU ĐẦU TIÊN ──
  ctx.beginPath();
  ctx.moveTo(X(0), Y(0));
  for (const pt of pts) {
    if (pt.t > p.tau) break;
    ctx.lineTo(X(pt.t), Y(pt.c));
  }
  ctx.lineTo(X(p.tau), Y(0));
  ctx.closePath();
  ctx.fillStyle = 'rgba(244,114,182,0.16)';
  ctx.fill();

  // ── tô phần nồng độ TỰ DO vượt ngưỡng ức chế (khoảng liều đầu) ──
  // Vẽ theo từng đoạn liên tục để các quãng rời nhau không bị nối sai.
  let seg: { t: number; c: number }[] = [];
  const flushSeg = () => {
    if (seg.length > 1) {
      ctx.beginPath();
      ctx.moveTo(X(seg[0].t), Y(mic / fu));
      for (const q of seg) ctx.lineTo(X(q.t), Y(q.c));
      ctx.lineTo(X(seg[seg.length - 1].t), Y(mic / fu));
      ctx.closePath();
      ctx.fillStyle = 'rgba(132,204,22,0.3)';
      ctx.fill();
    }
    seg = [];
  };
  for (const pt of pts) {
    if (pt.t > p.tau) break;
    if (pt.c * fu > mic) seg.push(pt);
    else flushSeg();
  }
  flushSeg();

  // ── đường ngưỡng ức chế tối thiểu (quy về nồng độ TOÀN PHẦN tương ứng) ──
  const micTotalEquiv = mic / fu;
  ctx.strokeStyle = 'rgba(248,113,113,0.9)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, Y(micTotalEquiv));
  ctx.lineTo(x1, Y(micTotalEquiv));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fca5a5';
  ctx.font = '11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `Ngưỡng ức chế MIC = ${fmt(mic, 2)} mg/L${fu < 1 ? ` (tương đương nồng độ toàn phần ${fmt(micTotalEquiv, 2)})` : ''}`,
    x0 + 8,
    Y(micTotalEquiv) - 6,
  );

  // ── trục ──
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  const yStep = Math.max(1, Math.round(yMax / 5));
  for (let c = 0; c <= yMax; c += yStep) {
    ctx.fillText(String(c), x0 - 6, Y(c) + 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
    ctx.beginPath(); ctx.moveTo(x0, Y(c)); ctx.lineTo(x1, Y(c)); ctx.stroke();
  }
  ctx.save();
  ctx.translate(15, (y0 + y1) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11.5px Inter, system-ui, sans-serif';
  ctx.fillText('Nồng độ trong máu (mg/L)', 0, 0);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px Inter, system-ui, sans-serif';
  for (let k = 0; k <= 3; k++) {
    const t = k * p.tau;
    ctx.fillText(`${fmt(t, 0)}h`, X(t), y1 + 16);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11.5px Inter, system-ui, sans-serif';
  ctx.fillText('Thời gian ở trạng thái ổn định (giờ)', (x0 + x1) / 2, y1 + 34);

  // ── vạch liều + thanh thời gian truyền ──
  for (let k = 0; k < 3; k++) {
    const td = k * p.tau;
    ctx.fillStyle = 'rgba(132,204,22,0.75)';
    ctx.fillRect(X(td), y1 + 2, Math.max(2, X(td + p.tinf) - X(td)), 5);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '10px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('▌ thời gian truyền mỗi liều', x0 + 2, y1 + 44);

  // ── đường cong ──
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const px = X(pt.t), py = Y(pt.c);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // ── nhãn đỉnh và đáy của khoảng liều đầu ──
  const cmaxV = concSS(Math.min(p.tinf, p.tau), p);
  const cminV = concSS(p.tau, p);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Cmax ${fmt(cmaxV, 1)}`, X(Math.min(p.tinf, p.tau)) + 6, Y(cmaxV) - 6);
  ctx.textAlign = 'right';
  ctx.fillText(`Cmin ${fmt(cminV, 1)}`, X(p.tau) - 6, Y(cminV) - 7);
}

// ───────────────────────────────── Trang ─────────────────────────────────

export default function KhangSinhPkPdPage() {
  const [items, setItems] = useState<Item[]>(FALLBACK);
  const [toast, say] = useSimToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Tham số chế độ liều và vi khuẩn
  const [dose, setDose] = useState(1000);
  const [tau, setTau] = useState(8);
  const [tinf, setTinf] = useState(0.5);
  const [thalf, setThalf] = useState(2);
  const [vd, setVd] = useState(20);
  const [mic, setMic] = useState(4);
  const [fuPct, setFuPct] = useState(100);

  const [targetId, setTargetId] = useState('tgt-pen');
  const achievedRef = useRef<Set<string>>(new Set());

  // Phần theo dõi nồng độ trong máu
  const [cpeak, setCpeak] = useState('28');
  const [ctrough, setCtrough] = useState('9');
  const [dtLevels, setDtLevels] = useState('9');
  const [tdmTau, setTdmTau] = useState('12');
  const [tdmTinf, setTdmTinf] = useState('1');
  const [tdmMic, setTdmMic] = useState('1');
  const [tdmDose, setTdmDose] = useState('1000');
  const [tdmNewDose, setTdmNewDose] = useState('');
  const [tdmFb, setTdmFb] = useState<{ tone: 'ok' | 'warn' | 'bad'; text: string } | null>(null);
  const tdmSentRef = useRef(false);

  useEffect(() => {
    let alive = true;
    fetchContent<Item>(COLLECTION).then((rows) => {
      if (!alive || !rows.length) return;
      const ok = rows.filter((r) => r && typeof r === 'object' && 'kind' in r && 'id' in r);
      if (ok.length) setItems(ok);
    });
    return () => { alive = false; };
  }, []);

  const groups = useMemo(() => items.filter((i): i is GroupItem => i.kind === 'group'), [items]);
  const tdm = useMemo(() => items.find((i): i is TdmItem => i.kind === 'tdm') || null, [items]);

  const allTargets = useMemo(
    () => groups.flatMap((g) => g.targets.map((t) => ({ ...t, group: g }))),
    [groups],
  );
  const target = useMemo(
    () => allTargets.find((t) => t.id === targetId) || allTargets[0] || null,
    [allTargets, targetId],
  );

  const p: PkParams = useMemo(() => ({ dose, tau, tinf: Math.min(tinf, tau * 0.95), thalf, vd }), [dose, tau, tinf, thalf, vd]);
  const fu = fuPct / 100;
  const m = useMemo(() => measure(p, mic, fu), [p, mic, fu]);

  // ── chấm đích ──
  const indexValue = target
    ? target.index === 'time' ? m.ftGtMic
      : target.index === 'conc' ? m.cmaxMic
        : m.auc24Mic
    : 0;
  const indexUnit = target ? (target.index === 'time' ? '%' : '') : '';
  const hiBound = target?.hi ?? null;
  const alsoOk = target?.alsoCmaxMic ? m.cmaxMic >= target.alsoCmaxMic : true;
  const reached = !!target && indexValue >= target.lo && alsoOk;
  const overHi = !!target && hiBound !== null && target.index === 'auc' && indexValue > hiBound;

  let verdictTone: Tone = 'warn';
  let verdictText = 'Chưa đạt đích';
  if (reached && overHi) { verdictTone = 'bad'; verdictText = 'Vượt trần đích'; }
  else if (reached) { verdictTone = 'ok'; verdictText = 'Đạt đích'; }

  // Vẽ lại khi tham số đổi (vẽ tĩnh, không chạy vòng lặp hoạt hình cho nhẹ máy).
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    drawChart(ctx, p, mic, fu, target?.group.color || '#84cc16');
  }, [p, mic, fu, target]);

  // Nộp điểm khi lần đầu đạt đích của một kháng sinh đại diện.
  useEffect(() => {
    if (!target || !reached || overHi) return;
    if (achievedRef.current.has(target.id)) return;
    achievedRef.current.add(target.id);
    submitAttempt({
      version: ALIAS,
      score: 100,
      correct: 1,
      total: 1,
      details: {
        part: 'target',
        targetId: target.id,
        index: target.index,
        value: Math.round(indexValue * 10) / 10,
        dose, tau, tinf, thalf, vd, mic, fuPct,
      },
    });
    markSpaceDone(ALIAS);
    say(`🎯 Đạt đích ${target.group.indexLabel} cho ${target.drug}!`);
  }, [target, reached, overHi, indexValue, dose, tau, tinf, thalf, vd, mic, fuPct, say]);

  // ── các nút chế độ liều mẫu ──
  const applyPreset = useCallback((kind: 'split' | 'extended' | 'continuous' | 'oncedaily') => {
    const daily = dose * (24 / tau); // giữ nguyên tổng liều ngày
    if (kind === 'split') { setTau(6); setTinf(0.5); setDose(Math.round(daily / 4)); say('Chia nhỏ: 4 lần mỗi ngày, truyền 30 phút.'); }
    if (kind === 'extended') { setTau(8); setTinf(4); setDose(Math.round(daily / 3)); say('Truyền kéo dài: 3 lần mỗi ngày, mỗi liều truyền 4 giờ.'); }
    if (kind === 'continuous') { setTau(24); setTinf(23); setDose(Math.round(daily)); say('Truyền liên tục gần như cả ngày.'); }
    if (kind === 'oncedaily') { setTau(24); setTinf(0.5); setDose(Math.round(daily)); say('Dồn cả liều ngày vào một lần, truyền 30 phút.'); }
  }, [dose, tau, say]);

  // ── theo dõi nồng độ trong máu ──
  const tdmCalc = useMemo(() => {
    const cp = Number(String(cpeak).replace(',', '.'));
    const ct = Number(String(ctrough).replace(',', '.'));
    const dt = Number(String(dtLevels).replace(',', '.'));
    const tt = Number(String(tdmTau).replace(',', '.'));
    const ti = Number(String(tdmTinf).replace(',', '.'));
    const mm = Number(String(tdmMic).replace(',', '.'));
    const r = aucFromTwoLevels(cp, ct, dt, tt, ti);
    if (!r || !(mm > 0)) return null;
    return { ...r, aucMic: r.auc24 / mm, mic: mm, tau: tt };
  }, [cpeak, ctrough, dtLevels, tdmTau, tdmTinf, tdmMic]);

  const tdmLo = tdm?.targetLo ?? 400;
  const tdmHi = tdm?.targetHi ?? 600;

  const suggestDose = useMemo(() => {
    if (!tdmCalc) return null;
    const cur = Number(String(tdmDose).replace(',', '.'));
    if (!(cur > 0)) return null;
    const mid = (tdmLo + tdmHi) / 2;
    return (cur * mid) / tdmCalc.aucMic;
  }, [tdmCalc, tdmDose, tdmLo, tdmHi]);

  const checkTdm = useCallback(() => {
    if (!tdmCalc) { setTdmFb({ tone: 'bad', text: 'Chưa tính được: nồng độ đỉnh phải lớn hơn nồng độ đáy và các mốc thời gian phải lớn hơn 0.' }); return; }
    const cur = Number(String(tdmDose).replace(',', '.'));
    const next = Number(String(tdmNewDose).replace(',', '.'));
    if (!(cur > 0) || !(next > 0)) { setTdmFb({ tone: 'bad', text: 'Nhập liều hiện tại và liều đề xuất (mg mỗi lần).' }); return; }
    const newAucMic = (tdmCalc.aucMic * next) / cur;
    if (newAucMic >= tdmLo && newAucMic <= tdmHi) {
      setTdmFb({
        tone: 'ok',
        text: `✓ Với ${fmt(next, 0)} mg mỗi ${fmt(tdmCalc.tau, 0)} giờ, tỷ số diện tích/MIC ước tính ${fmt(newAucMic, 0)} — nằm trong đích ${tdmLo} – ${tdmHi}. (Phép quy đổi này giả định diện tích tỉ lệ thuận với liều, tức là độ thanh thải không đổi.)`,
      });
      if (!tdmSentRef.current) {
        tdmSentRef.current = true;
        submitAttempt({
          version: ALIAS, score: 100, correct: 1, total: 1,
          details: { part: 'tdm', aucMic: Math.round(tdmCalc.aucMic), newDose: next, newAucMic: Math.round(newAucMic) },
        });
        markSpaceDone(ALIAS);
        say('🧪 Chỉnh liều theo nồng độ đo được — đã đạt đích!');
      }
    } else if (newAucMic < tdmLo) {
      setTdmFb({ tone: 'warn', text: `✗ Với ${fmt(next, 0)} mg mỗi ${fmt(tdmCalc.tau, 0)} giờ, tỷ số diện tích/MIC chỉ còn ${fmt(newAucMic, 0)} — vẫn DƯỚI đích ${tdmLo}. Cần nâng liều thêm.` });
    } else {
      setTdmFb({ tone: 'bad', text: `✗ Với ${fmt(next, 0)} mg mỗi ${fmt(tdmCalc.tau, 0)} giờ, tỷ số diện tích/MIC lên tới ${fmt(newAucMic, 0)} — VƯỢT trần ${tdmHi}, làm tăng nguy cơ tổn thương thận cấp. Hạ liều xuống.` });
    }
  }, [tdmCalc, tdmDose, tdmNewDose, tdmLo, tdmHi, say]);

  return (
    <SimShell trai={[0]}
      accent="#84cc16"
      backHref="/space?b=clinic&domain=pharmacy"
      backLabel="BV Thực hành"
      title="🦠 Chỉ số PK/PD của kháng sinh"
      status={{ text: verdictText, tone: verdictTone }}
      hint={
        <>
          🎯 <b>Mục tiêu:</b> hiểu ba kiểu chỉ số quyết định hiệu quả kháng sinh, rồi chỉnh liều,
          khoảng cách liều và thời gian truyền sao cho chỉ số của kháng sinh đại diện bạn chọn
          <b> đạt đích</b>. Sau đó làm tiếp phần theo dõi nồng độ thuốc trong máu ở cuối trang.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Nguồn chuyên môn:</b> đích của ba chỉ số và ngưỡng độc theo Gavelli F và cộng sự,
          &ldquo;Management of sepsis and septic shock in the emergency department&rdquo;,{' '}
          <i>Internal and Emergency Medicine</i> 2021;16(6):1649–61 (bảng chỉ số PK/PD ở bệnh nhân
          nặng) · đích theo dõi nồng độ vancomycin theo Rybak MJ và cộng sự, &ldquo;Therapeutic
          monitoring of vancomycin for serious MRSA infections: a revised consensus guideline and
          review&rdquo;, <i>Am J Health Syst Pharm</i> 2020;77(11):835–63, bản tóm tắt điều hành{' '}
          <i>Clin Infect Dis</i> 2020;71(6):1361–4 · dữ liệu về tỷ lệ đạt đích khi truyền kéo dài
          lấy từ nghiên cứu liều đầu trên <i>Critical Care</i> 2025 (PMID 40405288) và đoàn hệ DALI.
          Mô hình nồng độ – thời gian là mô hình một ngăn với truyền ngắt quãng; thời gian bán thải và
          thể tích phân bố do người học tự đặt, KHÔNG phải hằng số của một thuốc cụ thể.{' '}
          <b>
            Đây là công cụ mô phỏng dạy học. Không dùng để quyết định điều trị trên người bệnh thật.
          </b>
        </>
      }
    >
      {/* ───────────── Mô phỏng ───────────── */}
      <SimPanel title="Đường cong nồng độ và ngưỡng ức chế">
        <canvas ref={canvasRef} className={s.canvas} width={CW} height={CH} />
        <div className={s.legend}>
          <span><i style={{ background: 'rgba(244,114,182,0.45)' }} />diện tích dưới đường cong (một khoảng liều)</span>
          <span><i style={{ background: 'rgba(132,204,22,0.6)' }} />thời gian nồng độ tự do trên ngưỡng ức chế</span>
          <span><i style={{ background: 'rgba(248,113,113,0.9)' }} />ngưỡng ức chế tối thiểu</span>
        </div>

        <div style={{ height: 14 }} />
        <SimReadout
          cells={[
            { label: '%fT > MIC (thời gian trên ngưỡng)', value: `${fmt(m.ftGtMic, 0)}%`, tone: target?.index === 'time' ? verdictTone : 'neutral' },
            { label: 'Cmax / MIC (đỉnh trên ngưỡng)', value: fmt(m.cmaxMic, 1), tone: target?.index === 'conc' ? verdictTone : 'neutral' },
            { label: 'AUC 0–24 / MIC', value: fmt(m.auc24Mic, 0), tone: target?.index === 'auc' ? verdictTone : 'neutral' },
            { label: 'Cmax · Cmin (mg/L)', value: `${fmt(m.cmax, 1)} · ${fmt(m.cmin, 1)}` },
            { label: 'AUC 0–24 (mg·giờ/L)', value: fmt(m.auc24, 0) },
          ]}
        />

        {target ? (
          <div className={`${s.verdict} ${verdictTone === 'ok' ? s.vOk : verdictTone === 'bad' ? s.vBad : s.vWarn}`}>
            <b>{target.drug}</b> — chỉ số quyết định là <b>{target.group.indexLabel}</b>, đích{' '}
            <b>{target.value}</b>.
            <br />
            Chế độ liều hiện tại cho <b>{fmt(indexValue, target.index === 'auc' ? 0 : 1)}{indexUnit}</b>
            {' '}→ {reached && !overHi
              ? 'ĐẠT đích. '
              : overHi
                ? `vượt trần ${hiBound} — nâng thêm chỉ thêm độc tính chứ không thêm hiệu quả. `
                : `chưa tới mốc ${target.lo}${indexUnit}. `}
            {target.alsoCmaxMic && !alsoOk
              ? `Còn thiếu chỉ số kèm theo: Cmax/MIC mới đạt ${fmt(m.cmaxMic, 1)}, cần ≥ ${target.alsoCmaxMic}. `
              : ''}
            <br />
            <b>Hướng tối ưu cho nhóm này:</b> {target.group.optimize}
          </div>
        ) : null}
      </SimPanel>

      <SimPanel title="Chọn thuốc và liều">
        <div className={s.segRow} style={{ marginBottom: 12 }}>
          {allTargets.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`${s.seg} ${target?.id === t.id ? s.segOn : ''}`}
              title={t.drug}
              onClick={() => setTargetId(t.id)}
            >
              {((x) => x.charAt(0).toUpperCase() + x.slice(1))(t.drug.replace(/^Nhóm /, '').replace(/ \((ví dụ )?[^)]*\)$/, (g, v) => (v ? '' : g)))}
            </button>
          ))}
        </div>

        <h3 style={{ fontSize: 13, margin: '16px 0 8px', opacity: 0.9 }}>Chế độ liều mẫu (giữ nguyên tổng liều ngày)</h3>
        <div className={s.segRow}>
          <button type="button" className={s.seg} onClick={() => applyPreset('split')}>Chia nhỏ 4 lần/ngày</button>
          <button type="button" className={s.seg} onClick={() => applyPreset('extended')}>Truyền kéo dài 4 giờ</button>
          <button type="button" className={s.seg} onClick={() => applyPreset('continuous')}>Truyền liên tục</button>
          <button type="button" className={s.seg} onClick={() => applyPreset('oncedaily')}>Dồn 1 lần/ngày</button>
        </div>
        <div className={s.muted} style={{ marginTop: 8 }}>
          Bấm thử từng kiểu rồi nhìn ba ô chỉ số: tổng liều ngày không đổi mà chỉ số thì đổi hẳn.
          Đó chính là lý do phải biết kháng sinh của mình thuộc nhóm nào trước khi sắp lịch dùng thuốc.
        </div>

        <h3 style={{ fontSize: 13, margin: '16px 0 8px', opacity: 0.9 }}>Tham số điều chỉnh</h3>
        <div className={s.grid2}>
          <SimRange label="Liều mỗi lần" value={dose} unit="mg" min={50} max={4000} step={50} onChange={setDose} />
          <SimRange label="Khoảng cách liều" value={tau} unit="giờ" min={4} max={24} step={1} onChange={setTau}
            note={`Tổng liều ngày: ${fmt(dose * (24 / tau), 0)} mg`} />
          <SimRange label="Thời gian truyền mỗi liều" value={tinf} unit="giờ" min={0.5} max={24} step={0.5} onChange={setTinf}
            note="Truyền kéo dài hoặc truyền liên tục là cách tối ưu cho nhóm phụ thuộc thời gian." />
          <SimRange label="Ngưỡng ức chế tối thiểu của vi khuẩn (MIC)" value={mic} unit="mg/L" min={0.25} max={32} step={0.25} onChange={setMic}
            note="Vi khuẩn kém nhạy cảm hơn thì ngưỡng này cao lên — mọi chỉ số tụt theo." />
          <SimRange label="Thời gian bán thải của ca bệnh" value={thalf} unit="giờ" min={0.5} max={24} step={0.5} onChange={setThalf}
            note="Người suy thận kéo dài bán thải; người tăng thanh thải thận (bệnh nhân nặng, trẻ tuổi) thì rút ngắn." />
          <SimRange label="Thể tích phân bố của ca bệnh" value={vd} unit="L" min={5} max={120} step={1} onChange={setVd}
            note="Bệnh nhân nặng phù, truyền nhiều dịch thì thể tích phân bố giãn ra, nồng độ đỉnh tụt xuống." />
          <SimRange label="Tỷ lệ thuốc tự do (không gắn protein)" value={fuPct} unit="%" min={10} max={100} step={5} onChange={setFuPct}
            note="Chỉ phần thuốc TỰ DO mới diệt được vi khuẩn — vì thế chỉ số là %fT > MIC chứ không phải %T > MIC." />
        </div>
      </SimPanel>

      {/* ───────────── Ba nhóm chỉ số ───────────── */}
      <SimPanel gon title="Ba kiểu chỉ số quyết định hiệu quả">
        <div className={s.groupCards}>
          {groups.map((g) => {
            const on = target?.group.id === g.id;
            return (
              <div key={g.id} className={`${s.card} ${on ? s.cardOn : ''}`} style={{ color: g.color }}>
                <div className={s.cardTitle}>{g.name}</div>
                <span className={s.cardIdx}>{g.indexLabel}</span>
                <div className={s.cardBody}>
                  <div style={{ opacity: 0.85, marginBottom: 6 }}>{g.indexVn}.</div>
                  <div>{g.idea}</div>
                  <ul className={s.cardList}>
                    {g.targets.map((t) => (
                      <li key={t.id}>
                        <b>{t.drug}:</b> {t.value}
                      </li>
                    ))}
                  </ul>
                  <div style={{ marginTop: 6 }}>
                    <b>Tối ưu:</b> {g.optimize}
                  </div>
                  {g.caution ? (
                    <div style={{ marginTop: 6, opacity: 0.8 }}>⚠️ {g.caution}</div>
                  ) : null}
                  <div style={{ marginTop: 6, fontSize: 11, opacity: 0.55 }}>📚 {g.source}</div>
                </div>
              </div>
            );
          })}
        </div>
      </SimPanel>

      {/* ───────────── Theo dõi nồng độ trong máu ───────────── */}
      {tdm ? (
        <SimPanel gon title={`Theo dõi nồng độ trong máu — ${tdm.name}`}>
          <div className={s.muted} style={{ marginBottom: 10 }}>
            {tdm.subtitle ? <>{tdm.subtitle}.<br /></> : null}
            {tdm.indication ? <><b>Chỉ định:</b> {tdm.indication}<br /></> : null}
            {tdm.why ? <>{tdm.why}<br /></> : null}
            {tdm.method ? <><b>Cách làm:</b> {tdm.method}</> : null}
          </div>

          <div className={s.row}>
            <label className={s.field}>
              <span>Nồng độ đỉnh đo được (mg/L)</span>
              <input type="text" inputMode="decimal" value={cpeak} onChange={(e) => setCpeak(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>Nồng độ đáy đo được (mg/L)</span>
              <input type="text" inputMode="decimal" value={ctrough} onChange={(e) => setCtrough(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>Khoảng cách giữa hai lần lấy máu (giờ)</span>
              <input type="text" inputMode="decimal" value={dtLevels} onChange={(e) => setDtLevels(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>Khoảng cách liều (giờ)</span>
              <input type="text" inputMode="decimal" value={tdmTau} onChange={(e) => setTdmTau(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>Thời gian truyền mỗi liều (giờ)</span>
              <input type="text" inputMode="decimal" value={tdmTinf} onChange={(e) => setTdmTinf(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>MIC của chủng phân lập (mg/L)</span>
              <input type="text" inputMode="decimal" value={tdmMic} onChange={(e) => setTdmMic(e.target.value)} />
            </label>
            <label className={s.field}>
              <span>Liều đang dùng (mg mỗi lần)</span>
              <input type="text" inputMode="decimal" value={tdmDose} onChange={(e) => setTdmDose(e.target.value)} />
            </label>
          </div>

          <div style={{ height: 12 }} />
          {tdmCalc ? (
            <SimReadout
              cells={[
                { label: 'Hằng số thải trừ ke (1/giờ)', value: fmt(tdmCalc.ke, 3) },
                { label: 'Thời gian bán thải (giờ)', value: fmt(tdmCalc.thalf, 1) },
                { label: 'AUC một khoảng liều (mg·giờ/L)', value: fmt(tdmCalc.aucTau, 0) },
                { label: 'AUC 0–24 (mg·giờ/L)', value: fmt(tdmCalc.auc24, 0) },
                {
                  label: `AUC 0–24 / MIC (đích ${tdmLo} – ${tdmHi})`,
                  value: fmt(tdmCalc.aucMic, 0),
                  tone: tdmCalc.aucMic > tdmHi ? 'bad' : tdmCalc.aucMic >= tdmLo ? 'ok' : 'warn',
                },
              ]}
            />
          ) : (
            <div className={s.muted}>Nhập đủ số liệu (nồng độ đỉnh phải cao hơn nồng độ đáy) để tính.</div>
          )}

          {tdmCalc ? (
            <div className={`${s.verdict} ${tdmCalc.aucMic > tdmHi ? s.vBad : tdmCalc.aucMic >= tdmLo ? s.vOk : s.vWarn}`}>
              {tdmCalc.aucMic < tdmLo
                ? `Dưới đích: ${fmt(tdmCalc.aucMic, 0)} < ${tdmLo}. Người bệnh đang được dùng thiếu thuốc — nguy cơ thất bại điều trị.`
                : tdmCalc.aucMic > tdmHi
                  ? `Vượt trần: ${fmt(tdmCalc.aucMic, 0)} > ${tdmHi}. ${tdm.toxicity || ''}`
                  : `Trong đích ${tdmLo} – ${tdmHi}. Giữ nguyên chế độ liều và theo dõi tiếp.`}
              {suggestDose ? (
                <>
                  <br />
                  Để đưa tỷ số về giữa khoảng đích ({(tdmLo + tdmHi) / 2}), liều cần khoảng{' '}
                  <b>{fmt(Math.round(suggestDose / 50) * 50, 0)} mg</b> mỗi {fmt(tdmCalc.tau, 0)} giờ
                  (làm tròn về bội số 50 mg cho khớp lọ thuốc).
                </>
              ) : null}
            </div>
          ) : null}

          <div className={s.row} style={{ marginTop: 14 }}>
            <label className={s.field} style={{ flex: '1 1 240px' }}>
              <span>Liều bạn đề xuất (mg mỗi lần) — rồi bấm &ldquo;Kiểm tra liều đề xuất&rdquo;</span>
              <input type="text" inputMode="decimal" placeholder="ví dụ 1500" value={tdmNewDose} onChange={(e) => setTdmNewDose(e.target.value)} />
            </label>
          </div>
          <div className={s.btnRow}>
            <SimButton primary onClick={checkTdm}>Kiểm tra liều đề xuất</SimButton>
            {suggestDose ? (
              <SimButton onClick={() => setTdmNewDose(String(Math.round(suggestDose / 50) * 50))}>
                Điền giúp liều gợi ý
              </SimButton>
            ) : null}
          </div>
          {tdmFb ? (
            <div className={`${s.verdict} ${tdmFb.tone === 'ok' ? s.vOk : tdmFb.tone === 'bad' ? s.vBad : s.vWarn}`}>
              {tdmFb.text}
            </div>
          ) : null}

          {tdm.toxicity ? <div className={s.muted} style={{ marginTop: 10 }}>⚠️ {tdm.toxicity}</div> : null}
          {tdm.noteUnverified ? <div className={s.muted} style={{ marginTop: 6 }}>ℹ️ {tdm.noteUnverified}</div> : null}
          <div className={s.muted} style={{ marginTop: 10, opacity: 0.6 }}>📚 {tdm.source}</div>
          <div className={s.muted} style={{ marginTop: 8 }}>
            Giả định của phép tính: nồng độ đỉnh lấy sau khi thuốc đã phân bố xong (coi như ở thời điểm
            kết thúc truyền), nồng độ đáy lấy ngay trước liều kế tiếp, và người bệnh đã ở trạng thái ổn
            định. Diện tích của giai đoạn truyền tính theo hình thang tuyến tính, giai đoạn thải trừ tính
            theo hàm mũ bậc nhất.
          </div>
        </SimPanel>
      ) : null}
    </SimShell>
  );
}
