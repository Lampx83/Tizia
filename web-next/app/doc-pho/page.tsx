'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimButton, useSimToast, simStyles as khung, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, markSpaceDone, submitAttempt } from '@/lib/sim';
import {
  CH, CW, drawIR, drawNMR, drawUV, LINES_OF, MULT_VI, peakAt, signalAt, transmittance,
  type IrPeak, type IrRegion, type NmrSignal, type UvRow,
} from './plot';
import s from './doc-pho.module.css';

// ─────────────────────────────────────────────────────────────────────────
// Đọc phổ — xác định nhóm chức và cấu trúc.
//
// Ba phần: phổ hồng ngoại (gán đỉnh cho nhóm chức), phổ tử ngoại (đổi nhóm thế
// rồi xem đỉnh dịch chuyển), phổ cộng hưởng từ proton (độ dịch chuyển, tích phân,
// quy tắc n+1), cộng một phần luyện tập chọn cấu trúc từ dữ liệu phổ.
//
// MỌI con số phổ nằm ở DB (collection 'pharm-spectra'), kèm nguồn tra cứu ghi
// trong chính file dữ liệu. Ở đây chỉ có giao diện và thuật toán vẽ.
// ─────────────────────────────────────────────────────────────────────────

const COLLECTION = 'pharm-doc-pho';

type IrBandRow = { key: string; bond: string; group: string; from: number; to: number; look: string };
type ChromoRow = { group: string; example: string; trans: string; lambda: number; eps: number; solvent: string };
type ShiftRow = { key: string; env: string; vi: string; from: number; to: number };

type Doc =
  | { id: string; kind: 'ir-regions'; title: string; rows: IrRegion[] }
  | { id: string; kind: 'ir-bands'; title: string; rows: IrBandRow[] }
  | { id: string; kind: 'ir-sample'; code: string; formula: string; answer: string; options: string[]; why: string; peaks: IrPeak[] }
  | { id: string; kind: 'uv-substituents'; title: string; note: string; rows: UvRow[] }
  | { id: string; kind: 'uv-chromophores'; title: string; note: string; rows: ChromoRow[] }
  | { id: string; kind: 'uv-rule'; title: string; rows: { text: string }[] }
  | { id: string; kind: 'nmr-shifts'; title: string; note: string; rows: ShiftRow[] }
  | { id: string; kind: 'nmr-sample'; code: string; name: string; formula: string; solvent: string; totalH: number; note?: string; signals: NmrSignal[] };

// Bộ dự phòng TỐI THIỂU khi DB chưa seed — bản đầy đủ (7 chất hồng ngoại, 4 chất
// cộng hưởng từ, bảng 28 dòng) ở public/js/scenarios/_data/pharm-doc-pho.js.
const FALLBACK: Doc[] = [
  {
    id: 'ir-regions', kind: 'ir-regions', title: 'Bốn vùng của phổ hồng ngoại',
    rows: [
      { from: 2500, to: 4000, label: 'Vùng X–H', desc: 'Dao động hoá trị của N–H, O–H và C–H; O–H của acid kéo một dải rất tù xuống tận 2500.' },
      { from: 2000, to: 2500, label: 'Vùng nối ba', desc: 'C≡N và C≡C. Vùng này hầu như luôn trống nên có đỉnh là manh mối đáng giá.' },
      { from: 1500, to: 2000, label: 'Vùng nối đôi', desc: 'C=O, C=N, C=C. Đỉnh C=O luôn mạnh và nhọn.' },
      { from: 400, to: 1500, label: 'Vùng vân ngón tay', desc: 'Dùng để so trùng khớp với phổ chất chuẩn, không dùng gán từng nhóm.' },
    ],
  },
  {
    id: 'ir-bands', kind: 'ir-bands', title: 'Bảng vùng hấp thụ hồng ngoại đặc trưng',
    rows: [
      { key: 'oh-hbond', bond: 'O–H hoá trị, có liên kết hydro', group: 'Alcol, phenol', from: 3200, to: 3500, look: 'mạnh, rất tù' },
      { key: 'nh', bond: 'N–H hoá trị', group: 'Amin bậc một, bậc hai; amid', from: 3250, to: 3400, look: 'trung bình' },
      { key: 'oh-acid', bond: 'O–H hoá trị', group: 'Acid carboxylic', from: 2500, to: 3300, look: 'trung bình, rất tù' },
      { key: 'ch-ar', bond: 'C–H hoá trị', group: 'Nhân thơm', from: 3000, to: 3100, look: 'mạnh' },
      { key: 'ch-alkane', bond: 'C–H hoá trị', group: 'Alkan', from: 2850, to: 3000, look: 'trung bình' },
      { key: 'ch-cho', bond: 'H–C=O hoá trị', group: 'Aldehyd', from: 2695, to: 2830, look: 'thường tách hai đỉnh' },
      { key: 'cn-triple', bond: 'C≡N hoá trị', group: 'Nitril', from: 2210, to: 2260, look: 'nhọn' },
      { key: 'co-acid', bond: 'C=O hoá trị', group: 'Acid carboxylic', from: 1690, to: 1760, look: 'mạnh' },
      { key: 'co-ester', bond: 'C=O hoá trị', group: 'Ester no mạch hở', from: 1735, to: 1750, look: 'mạnh' },
      { key: 'co-ket', bond: 'C=O hoá trị', group: 'Ceton no mạch hở', from: 1705, to: 1725, look: 'mạnh' },
      { key: 'cc-ring', bond: 'C–C hoá trị trong vòng', group: 'Nhân thơm', from: 1585, to: 1600, look: 'trung bình' },
      { key: 'ch-bend', bond: 'C–H biến dạng', group: 'Alkan', from: 1450, to: 1470, look: 'trung bình' },
      { key: 'ch-rock', bond: 'C–H lắc', group: 'Alkan (nhóm CH₃)', from: 1350, to: 1370, look: 'trung bình' },
      { key: 'co-single', bond: 'C–O hoá trị', group: 'Alcol, acid, ester, ether', from: 1000, to: 1320, look: 'mạnh' },
    ],
  },
  {
    id: 'ir-x1', kind: 'ir-sample', code: 'X1', formula: 'C₂H₆O',
    answer: 'Ethanol (alcol bậc một)',
    options: ['Ethanol (alcol bậc một)', 'Dimethyl ether', 'Acetaldehyd'],
    why: 'Dải O–H rất tù quanh 3350 cm⁻¹ loại ngay ether; không có đỉnh mạnh nào ở vùng 1650–1800 nên không phải aldehyd.',
    peaks: [
      { id: 'p1', wn: 3350, band: 'oh-hbond', range: [3200, 3500], shape: 'broad', depth: 0.62 },
      { id: 'p2', wn: 2950, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.44 },
      { id: 'p4', wn: 1455, band: 'ch-bend', range: [1450, 1470], shape: 'sharp', depth: 0.28 },
      { id: 'p6', wn: 1050, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.66 },
    ],
  },
  {
    id: 'ir-x3', kind: 'ir-sample', code: 'X3', formula: 'C₄H₈O₂',
    answer: 'Ethyl acetat (ester)',
    options: ['Ethyl acetat (ester)', 'Acid butanoic', 'Butan-2,3-diol'],
    why: 'C=O ở 1740 cm⁻¹ nằm trong khoảng 1735–1750 của ester, cao hơn C=O của acid; lại không có dải O–H tù nên không phải acid.',
    peaks: [
      { id: 'p1', wn: 2980, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.38 },
      { id: 'p2', wn: 1740, band: 'co-ester', range: [1735, 1750], shape: 'sharp', depth: 0.88 },
      { id: 'p4', wn: 1240, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.74 },
    ],
  },
  {
    id: 'uv-substituents', kind: 'uv-substituents', title: 'Nhóm thế làm dịch chuyển đỉnh hấp thụ của benzen',
    note: 'Dải E2 quanh 200 nm (cường độ lớn) và dải B quanh 250–290 nm (cường độ nhỏ).',
    rows: [
      { key: 'H', sub: '–H', name: 'Benzen', e2: 204, e2eps: 7900, b: 256, beps: 200, say: 'Mốc so sánh.' },
      { key: 'OH', sub: '–OH', name: 'Phenol', e2: 210.5, e2eps: 8200, b: 270, beps: 1450, say: 'Cặp electron chưa chia trên oxy liên hợp vào vòng → dịch chuyển đỏ.' },
      { key: 'O-', sub: '–O⁻', name: 'Ion phenolat (môi trường kiềm)', e2: 235, e2eps: 9400, b: 287, beps: 2600, say: 'Dịch chuyển đỏ mạnh nhất — lý do nhiều phép định lượng phenol đo trong NaOH.' },
      { key: 'NH2', sub: '–NH₂', name: 'Anilin', e2: 230, e2eps: 8600, b: 280, beps: 1430, say: 'Nitơ giữ cặp electron lỏng hơn oxy nên liên hợp tốt hơn phenol.' },
      { key: 'NH3+', sub: '–NH₃⁺', name: 'Ion anilini (môi trường acid)', e2: 203, e2eps: 7500, b: 254, beps: 160, say: 'Proton hoá khoá mất cặp electron của nitơ → vòng trở lại gần như benzen trần.' },
    ],
  },
  {
    id: 'uv-conjugation-rule', kind: 'uv-rule', title: 'Quy tắc hệ liên hợp',
    rows: [
      { text: 'Mỗi nối đôi liên hợp thêm vào làm λmax lùi thêm khoảng 30 nm về phía bước sóng dài, ε tăng gần gấp đôi.' },
      { text: 'Dịch chuyển về bước sóng dài gọi là dịch chuyển đỏ; về bước sóng ngắn gọi là dịch chuyển tím.' },
    ],
  },
  {
    id: 'nmr-shifts', kind: 'nmr-shifts', title: 'Độ dịch chuyển hoá học ¹H',
    note: 'Mốc 0 ppm là tetramethylsilan (TMS).',
    rows: [
      { key: 'ch3', env: 'R–CH₃', vi: 'Methyl của mạch no', from: 0.9, to: 1.0 },
      { key: 'ch2', env: 'R–CH₂–R', vi: 'Methylen của mạch no', from: 1.2, to: 1.7 },
      { key: 'arch3', env: 'Ar–CH₃', vi: 'Methyl gắn nhân thơm', from: 2.2, to: 2.4 },
      { key: 'alpha', env: 'C(=O)–CH', vi: 'Proton cạnh nhóm carbonyl', from: 2.3, to: 3.0 },
      { key: 'och', env: 'O–C–H', vi: 'Proton trên carbon mang oxy', from: 3.7, to: 3.9 },
      { key: 'ar', env: 'Ar–H', vi: 'Proton trên nhân thơm', from: 6.0, to: 8.0 },
      { key: 'cho', env: 'R–CHO', vi: 'Proton của nhóm aldehyd', from: 9, to: 10 },
      { key: 'cooh', env: 'R–COOH', vi: 'Proton của nhóm acid carboxylic', from: 10, to: 13 },
    ],
  },
  {
    id: 'nmr-ethyl-acetat', kind: 'nmr-sample', code: 'N1', name: 'Ethyl acetat',
    formula: 'CH₃–CO–O–CH₂–CH₃', solvent: 'CDCl₃', totalH: 8,
    signals: [
      { id: 's1', shift: 4.12, h: 2, mult: 'q', j: 7, assign: '–O–CH₂–CH₃', why: 'Gắn oxy nên dịch về vùng 3,7–3,9 trở lên; ghép với CH₃ ba proton → 3 + 1 = 4 vạch.' },
      { id: 's2', shift: 2.05, h: 3, mult: 's', j: 0, assign: 'CH₃–C=O', why: 'Cạnh carbonyl nhưng carbon kế bên không mang proton → 0 + 1 = 1 vạch.' },
      { id: 's3', shift: 1.26, h: 3, mult: 't', j: 7, assign: '–CH₂–CH₃', why: 'Methyl cuối mạch, ghép với CH₂ hai proton → 2 + 1 = 3 vạch.' },
    ],
  },
];

type Tab = 'ir' | 'uv' | 'nmr' | 'luyen';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const vi = (x: number, d = 0) => x.toFixed(d).replace('.', ',');

export default function DocPho() {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [toast, say] = useSimToast();

  const [docs, setDocs] = useState<Doc[]>(FALLBACK);
  const [tab, setTab] = useState<Tab>('ir');

  // hồng ngoại
  const [irId, setIrId] = useState<string>('');
  const [showRegions, setShowRegions] = useState(true);
  const [selPeak, setSelPeak] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<Record<string, string | null>>({});
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({});
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [irDone, setIrDone] = useState(false);

  // tử ngoại
  const [uvKey, setUvKey] = useState('H');

  // cộng hưởng từ
  const [nmrId, setNmrId] = useState<string>('');
  const [selSignal, setSelSignal] = useState<string | null>(null);
  const [showIntegral, setShowIntegral] = useState(true);

  // luyện tập
  const [quizId, setQuizId] = useState<string>('');
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchContent<Doc>(COLLECTION).then((items) => {
      if (!alive || !items.length) return;
      const ok = items.filter((d) => d && d.id && d.kind);
      if (ok.length) setDocs(ok);
    });
    return () => { alive = false; };
  }, []);

  // ── lát cắt dữ liệu ─────────────────────────────────────────────────────
  const regions = useMemo(
    () => (docs.find((d) => d.kind === 'ir-regions') as Extract<Doc, { kind: 'ir-regions' }> | undefined)?.rows || [],
    [docs],
  );
  const bands = useMemo(
    () => (docs.find((d) => d.kind === 'ir-bands') as Extract<Doc, { kind: 'ir-bands' }> | undefined)?.rows || [],
    [docs],
  );
  const irSamples = useMemo(
    () => docs.filter((d) => d.kind === 'ir-sample') as Extract<Doc, { kind: 'ir-sample' }>[],
    [docs],
  );
  const nmrSamples = useMemo(
    () => docs.filter((d) => d.kind === 'nmr-sample') as Extract<Doc, { kind: 'nmr-sample' }>[],
    [docs],
  );
  const uvRows = useMemo(
    () => (docs.find((d) => d.kind === 'uv-substituents') as Extract<Doc, { kind: 'uv-substituents' }> | undefined),
    [docs],
  );
  const chromo = useMemo(
    () => (docs.find((d) => d.kind === 'uv-chromophores') as Extract<Doc, { kind: 'uv-chromophores' }> | undefined),
    [docs],
  );
  const uvRules = useMemo(
    () => (docs.find((d) => d.kind === 'uv-rule') as Extract<Doc, { kind: 'uv-rule' }> | undefined)?.rows || [],
    [docs],
  );
  const shifts = useMemo(
    () => (docs.find((d) => d.kind === 'nmr-shifts') as Extract<Doc, { kind: 'nmr-shifts' }> | undefined),
    [docs],
  );

  const bandOf = useCallback((key: string) => bands.find((b) => b.key === key), [bands]);
  const bandLabel = useCallback(
    (key: string) => {
      const b = bandOf(key);
      return b ? `${b.bond.split(' ')[0]} · ${b.group}` : key;
    },
    [bandOf],
  );

  // mặc định chọn mẫu đầu tiên khi dữ liệu đã về
  useEffect(() => { if (!irId && irSamples.length) setIrId(irSamples[0].id); }, [irId, irSamples]);
  useEffect(() => { if (!nmrId && nmrSamples.length) setNmrId(nmrSamples[0].id); }, [nmrId, nmrSamples]);
  useEffect(() => { if (!quizId && irSamples.length) setQuizId(irSamples[0].id); }, [quizId, irSamples]);

  const irSample = irSamples.find((x) => x.id === irId) || irSamples[0];
  const nmrSample = nmrSamples.find((x) => x.id === nmrId) || nmrSamples[0];
  const quizSample = irSamples.find((x) => x.id === quizId) || irSamples[0];
  const uvRow = uvRows?.rows.find((r) => r.key === uvKey) || uvRows?.rows[0];
  const uvRef = uvRows?.rows.find((r) => r.key === 'H') || null;

  const activePeaks = tab === 'luyen' ? (quizSample?.peaks || []) : (irSample?.peaks || []);
  const verdict = useMemo(() => {
    const m: Record<string, boolean> = {};
    for (const p of activePeaks) if (assigned[p.id]) m[p.id] = assigned[p.id] === p.band;
    return m;
  }, [activePeaks, assigned]);

  const allAssigned = activePeaks.length > 0 && activePeaks.every((p) => verdict[p.id]);

  // Nộp điểm phần gán đỉnh khi đã gán đúng hết.
  useEffect(() => {
    if (tab !== 'ir' || !irSample || !allAssigned || irDone) return;
    const n = irSample.peaks.length;
    const right = irSample.peaks.filter((p) => firstTry[p.id]).length;
    const score = Math.round((right / n) * 100);
    setIrDone(true);
    submitAttempt({
      version: 'doc-pho',
      score,
      correct: right,
      total: n,
      details: { phan: 'gan-dinh-hong-ngoai', chat: irSample.code, answer: irSample.answer },
    });
    markSpaceDone('doc-pho');
    say(`🎯 Gán đúng cả ${n} đỉnh — ${score}/100 (tính theo số đỉnh đúng ngay lần đầu). Chất ${irSample.code} là ${irSample.answer}.`);
  }, [tab, irSample, allAssigned, irDone, firstTry, say]);

  const resetIr = useCallback((id: string) => {
    setIrId(id);
    setAssigned({});
    setFirstTry({});
    setSelPeak(null);
    setIrDone(false);
  }, []);

  // ── vẽ ──────────────────────────────────────────────────────────────────
  const drawRef = useRef<() => void>(() => {});
  drawRef.current = () => {
    const cv = cvRef.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    if (tab === 'nmr') {
      if (nmrSample) drawNMR(c, { signals: nmrSample.signals, totalH: nmrSample.totalH, selected: selSignal, showIntegral });
      return;
    }
    if (tab === 'uv') {
      if (uvRow) drawUV(c, { row: uvRow, ref: uvRef });
      return;
    }
    const sample = tab === 'luyen' ? quizSample : irSample;
    if (!sample) return;
    drawIR(c, {
      peaks: sample.peaks,
      regions,
      showRegions,
      assigned: tab === 'luyen' ? {} : assigned,
      verdict: tab === 'luyen' ? {} : verdict,
      bandLabel,
      selected: tab === 'luyen' ? null : selPeak,
      hoverX,
    });
  };

  useEffect(() => {
    let raf = 0;
    const tick = () => { drawRef.current(); raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  const toX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (e.clientX - rect.left) * (CW / rect.width);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab === 'uv') return;
    setHoverX(toX(e));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const x = toX(e);
    setHoverX(x);
    if (tab === 'nmr') {
      if (nmrSample) setSelSignal(signalAt(x, nmrSample.signals));
      return;
    }
    if (tab === 'ir' && irSample) setSelPeak(peakAt(x, irSample.peaks));
  };

  // ── gán đỉnh ────────────────────────────────────────────────────────────
  const assign = (peakId: string, key: string) => {
    const p = activePeaks.find((x) => x.id === peakId);
    if (!p) return;
    const ok = key === p.band;
    setFirstTry((cur) => (peakId in cur ? cur : { ...cur, [peakId]: ok }));
    setAssigned((cur) => ({ ...cur, [peakId]: key }));
    if (ok) say('✓ Đúng rồi.');
    else {
      const b = bandOf(p.band);
      say(`✗ Chưa đúng. Đỉnh ở ${p.wn} cm⁻¹ — hãy xem lại dòng nào trong bảng có khoảng số sóng chứa giá trị này${b ? ` (gợi ý: khoảng ${b.from}–${b.to})` : ''}.`);
    }
  };

  // ── luyện tập ───────────────────────────────────────────────────────────
  const newQuiz = () => {
    const pool = irSamples.map((x) => x.id);
    setQuizId(pool[Math.floor(Math.random() * pool.length)]);
    setQuizPick(null);
    setQuizDone(false);
    setHoverX(null);
  };

  const gradeQuiz = () => {
    if (!quizSample || !quizPick) return;
    const ok = quizPick === quizSample.answer;
    setQuizDone(true);
    submitAttempt({
      version: 'doc-pho',
      score: ok ? 100 : 0,
      correct: ok ? 1 : 0,
      total: 1,
      details: { phan: 'chon-cau-truc', chat: quizSample.code, pick: quizPick, answer: quizSample.answer },
    });
    markSpaceDone('doc-pho');
    say(ok ? `🎯 Chính xác — ${quizSample.answer}.` : `✗ Chưa đúng. Đáp án: ${quizSample.answer}. Đọc lại phần giải thích từng đỉnh bên dưới.`);
  };

  // ── số liệu hiển thị ────────────────────────────────────────────────────
  const selPeakObj = irSample?.peaks.find((p) => p.id === selPeak) || null;
  const selSigObj = nmrSample?.signals.find((x) => x.id === selSignal) || null;
  const ratio = useMemo(() => {
    if (!nmrSample) return '';
    const hs = nmrSample.signals.map((x) => x.h);
    const g = hs.reduce((a, b) => gcd(a, b));
    return hs.map((h) => h / g).join(' : ');
  }, [nmrSample]);

  const shiftTone: Tone = uvRow && uvRef && uvRow.b - uvRef.b > 0 ? 'ok' : 'warn';

  const tabs: { id: Tab; label: string }[] = [
    { id: 'ir', label: '📉 Phổ hồng ngoại' },
    { id: 'uv', label: '🌈 Phổ tử ngoại' },
    { id: 'nmr', label: '🧲 Phổ cộng hưởng từ' },
    { id: 'luyen', label: '🎓 Luyện chọn cấu trúc' },
  ];

  const hint =
    tab === 'ir' ? <>🎯 <b>Gán đỉnh cho nhóm chức.</b> Rê chuột (hoặc chạm) dọc đường phổ để đọc số sóng, bấm vào mũi tên trên một đỉnh rồi chọn dòng tương ứng trong bảng vùng hấp thụ. Gán đúng hết thì chất chưa biết sẽ lộ danh tính.</>
      : tab === 'uv' ? <>🎯 <b>Đổi nhóm thế, xem đỉnh dịch chuyển.</b> Thay nhóm thế trên vòng benzen và theo dõi λmax nhích đi đâu. Đường nét đứt là phổ benzen để so sánh.</>
        : tab === 'nmr' ? <>🎯 <b>Đọc ba thông tin của mỗi tín hiệu:</b> vị trí (δ) cho biết proton ở đâu, tích phân cho biết có bao nhiêu proton, số vạch cho biết bên cạnh có mấy proton. Bấm vào một tín hiệu để xem lời giải.</>
          : <>🎯 <b>Loại dần rồi chọn.</b> Có công thức phân tử và phổ hồng ngoại. Tìm xem đỉnh nào loại được phương án nào, rồi chọn cấu trúc còn lại.</>;

  return (
    <SimShell
      accent="#22d3ee"
      backHref="/space?b=lab_org&domain=pharmacy"
      backLabel="PTN Hoá hữu cơ"
      title="📊 Đọc phổ — nhóm chức và cấu trúc"
      status={
        tab === 'ir' && irSample
          ? { text: `Đã gán ${activePeaks.filter((p) => verdict[p.id]).length}/${activePeaks.length} đỉnh`, tone: allAssigned ? 'ok' : 'accent' }
          : tab === 'luyen' && quizDone
            ? { text: quizPick === quizSample?.answer ? 'Đúng' : 'Chưa đúng', tone: quizPick === quizSample?.answer ? 'ok' : 'bad' }
            : undefined
      }
      hint={hint}
      toast={toast}
      source={
        <>
          <b>Căn cứ chuyên môn.</b> Khoảng số sóng hồng ngoại: “Table of Characteristic IR
          Absorptions”, bộ môn Hoá hữu cơ, University of Colorado Boulder, đối chiếu với bảng
          “Infrared Spectroscopy Absorption Table” của Chemistry LibreTexts. Cách chia vùng phổ và
          bảng độ dịch chuyển hoá học ¹H: Chemistry LibreTexts. Độ dịch chuyển ¹H của từng chất là
          SỐ ĐO THẬT trong CDCl₃ theo Gottlieb H.E., Kotlyar V., Nudelman A., <i>J. Org. Chem.</i>{' '}
          1997, 62, 7512–7515, Bảng 1. λmax của nhóm mang màu: Chemistry LibreTexts (có ghi dung
          môi). λmax của benzen và dẫn chất thế: bảng trong Carey, <i>Organic Chemistry</i>
          {' '}(benzen 204/256 nm, phenolat 235/287 nm), khớp với bảng giảng dạy của Khoa Dược
          ĐH Tikrit (phenol 210,5/270 nm; anilin 230/280 nm; anilini 203/254 nm) — các nguồn chênh
          nhau vài nanomet vì khác dung môi.{' '}
          <b>Đây là mô phỏng dạy học:</b> đường phổ vẽ trên trang là hình vẽ sơ đồ do máy dựng — vị
          trí mỗi đỉnh hồng ngoại được đặt bên trong đúng khoảng tra bảng và dẫn về đúng một dòng
          của bảng, KHÔNG phải phổ đo được từ máy quang phổ trên mẫu chuẩn. Trong phổ cộng hưởng
          từ, δ là số đo thật nhưng khoảng cách giữa các vạch trong một bội vạch đã được PHÓNG TO
          cho dễ nhìn: thực tế J = 7 Hz chỉ ứng với khoảng 0,023 ppm trên máy 300 MHz.
        </>
      }
    >
      <div className={s.tabs}>
        {tabs.map((t) => (
          <SimButton
            key={t.id}
            primary={tab === t.id}
            onClick={() => { setTab(t.id); setHoverX(null); if (t.id === 'luyen' && !quizDone) setQuizPick(null); }}
          >
            {t.label}
          </SimButton>
        ))}
      </div>

      {/* ───────────────────────── HỒNG NGOẠI ───────────────────────── */}
      {tab === 'ir' && irSample && (
        <div className={khung.hai}><div className={khung.cotHinh}>
          <SimPanel
            title={irDone ? `${irSample.code} — ${irSample.answer}` : `Chất chưa biết ${irSample.code} · ${irSample.formula}`}
            actions={
              <div className={s.chips}>
                {irSamples.map((x) => (
                  <SimButton key={x.id} primary={x.id === irId} onClick={() => resetIr(x.id)}>{x.code}</SimButton>
                ))}
              </div>
            }
          >
            <canvas
              ref={cvRef}
              width={CW}
              height={CH}
              className={s.canvas}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerLeave={() => setHoverX(null)}
            />
            <div className={s.chips}>
              <SimButton primary={showRegions} onClick={() => setShowRegions((v) => !v)}>
                {showRegions ? '🎨 Đang hiện vùng phổ' : '🎨 Hiện vùng phổ'}
              </SimButton>
              <SimButton onClick={() => resetIr(irSample.id)}>↺ Làm lại chất này</SimButton>
            </div>
          </SimPanel></div><div>
          <SimPanel title="Gán đỉnh cho nhóm chức">
            {selPeakObj ? (
              <div className={s.peakBox}>
                <p className={s.peakHead}>
                  Đỉnh tại <b>{selPeakObj.wn} cm⁻¹</b> · độ truyền qua{' '}
                  {vi(transmittance(selPeakObj.wn, irSample.peaks))} %T ·{' '}
                  {selPeakObj.shape === 'sharp' ? 'nhọn'
                    : selPeakObj.shape === 'med' ? 'trung bình'
                      : selPeakObj.shape === 'broad' ? 'tù' : 'rất tù, trải rộng'}
                </p>
                <p className={s.note}>
                  Đỉnh này nằm trong vùng{' '}
                  <b>{regions.find((r) => selPeakObj.wn >= r.from && selPeakObj.wn <= r.to)?.label || '—'}</b>.
                  Chọn dòng có khoảng số sóng bao được giá trị trên.
                </p>
                <select
                  className={s.select}
                  value={assigned[selPeakObj.id] || ''}
                  onChange={(e) => assign(selPeakObj.id, e.target.value)}
                  disabled={verdict[selPeakObj.id]}
                  aria-label="Gán đỉnh cho nhóm chức"
                >
                  <option value="">— chọn nhóm chức —</option>
                  {bands.map((b) => (
                    <option key={b.key} value={b.key}>
                      {b.from}–{b.to} · {b.bond} · {b.group}
                    </option>
                  ))}
                </select>
                {assigned[selPeakObj.id] && (
                  <p className={verdict[selPeakObj.id] ? s.ok : s.bad}>
                    {verdict[selPeakObj.id]
                      ? `✓ ${bandOf(selPeakObj.band)?.bond} — ${bandOf(selPeakObj.band)?.group}. Cường độ và hình dạng: ${bandOf(selPeakObj.band)?.look}.`
                      : '✗ Chưa đúng — chọn lại.'}
                  </p>
                )}
              </div>
            ) : (
              <p className={s.note} style={{ marginTop: 10 }}>
                Bấm vào một mũi tên trắng trên đường phổ để bắt đầu gán đỉnh. Mũi tên chuyển xanh
                khi gán đúng, đỏ khi gán sai.
              </p>
            )}

            {irDone && <div className={s.resultBox}><b>Kết luận:</b> {irSample.answer}. {irSample.why}</div>}
          </SimPanel>

          <SimPanel gon title="Bốn vùng của phổ hồng ngoại">
            <ul className={s.list}>
              {regions.map((r) => (
                <li key={r.label}>
                  <b>{r.from}–{r.to} cm⁻¹ — {r.label}.</b> {r.desc}
                </li>
              ))}
            </ul>
          </SimPanel>

          <SimPanel gon title="Bảng vùng hấp thụ hồng ngoại đặc trưng">
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr><th>Số sóng (cm⁻¹)</th><th>Liên kết</th><th>Nhóm chức</th><th>Cường độ, hình dạng</th></tr>
                </thead>
                <tbody>
                  {bands.map((b) => (
                    <tr key={b.key} className={irSample.peaks.some((p) => p.band === b.key && verdict[p.id]) ? s.rowHit : ''}>
                      <td className={s.num}>{b.from}–{b.to}</td>
                      <td>{b.bond}</td>
                      <td>{b.group}</td>
                      <td className={s.note}>{b.look}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SimPanel>
        </div></div>
      )}

      {/* ───────────────────────── TỬ NGOẠI ───────────────────────── */}
      {tab === 'uv' && uvRow && uvRows && (
        <div className={khung.hai}><div className={khung.cotHinh}>
          <SimPanel
            title={`Vòng benzen mang nhóm thế ${uvRow.sub} — ${uvRow.name}`}
            actions={
              <div className={s.chips}>
                {uvRows.rows.map((r) => (
                  <SimButton key={r.key} primary={r.key === uvKey} onClick={() => setUvKey(r.key)}>{r.sub}</SimButton>
                ))}
              </div>
            }
          >
            <canvas ref={cvRef} width={CW} height={CH} className={s.canvas} />
            <SimReadout
              cells={[
                { label: 'Dải E2 — λmax', value: `${vi(uvRow.e2, uvRow.e2 % 1 ? 1 : 0)} nm`, tone: 'accent' },
                { label: 'Dải E2 — ε', value: uvRow.e2eps.toLocaleString('vi-VN') },
                { label: 'Dải B — λmax', value: `${uvRow.b} nm`, tone: 'accent' },
                { label: 'Dải B — ε', value: uvRow.beps.toLocaleString('vi-VN') },
                ...(uvRef && uvRow.key !== 'H'
                  ? [{
                    label: 'Dịch chuyển dải B so với benzen',
                    value: `${uvRow.b - uvRef.b > 0 ? '+' : ''}${uvRow.b - uvRef.b} nm`,
                    tone: shiftTone,
                  }]
                  : []),
              ]}
            />
            <p className={s.detail}>{uvRow.say}</p>
            <p className={s.note}>{uvRows.note}</p>
            {uvRef && uvRow.key !== 'H' && (
              <p className={s.detail}>
                {uvRow.b > uvRef.b
                  ? `Dải B dịch từ ${uvRef.b} nm sang ${uvRow.b} nm, tức về phía bước sóng DÀI hơn — đó là dịch chuyển ĐỎ. Nhóm thế góp thêm electron vào hệ liên hợp của vòng nên khoảng cách HOMO–LUMO hẹp lại, chỉ cần photon năng lượng thấp hơn.`
                  : `Dải B dịch từ ${uvRef.b} nm về ${uvRow.b} nm, tức về phía bước sóng NGẮN hơn — đó là dịch chuyển TÍM. Nhóm thế không còn góp electron vào hệ liên hợp nữa nên khoảng cách HOMO–LUMO rộng trở lại.`}
              </p>
            )}
          </SimPanel></div><div>

          <SimPanel title="Liên hệ với hệ liên hợp">
            <ul className={s.list}>
              {uvRules.map((r, i) => <li key={i}>{r.text}</li>)}
            </ul>
            {chromo && (
              <>
                <p className={s.note} style={{ marginTop: 10 }}>{chromo.note}</p>
                <div className={s.scroll}>
                  <table className={s.table}>
                    <thead>
                      <tr><th>Nhóm mang màu</th><th>Ví dụ</th><th>Bước chuyển</th><th>λmax (nm)</th><th>ε</th><th>Dung môi</th></tr>
                    </thead>
                    <tbody>
                      {chromo.rows.map((r, i) => (
                        <tr key={i}>
                          <td>{r.group}</td>
                          <td>{r.example}</td>
                          <td>{r.trans}</td>
                          <td className={s.num}>{r.lambda}</td>
                          <td className={s.num}>{r.eps.toLocaleString('vi-VN')}</td>
                          <td className={s.note}>{r.solvent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </SimPanel>
        </div></div>
      )}

      {/* ───────────────────────── CỘNG HƯỞNG TỪ ───────────────────────── */}
      {tab === 'nmr' && nmrSample && (
        <div className={khung.hai}><div className={khung.cotHinh}>
          <SimPanel
            title={`${nmrSample.code} — ${nmrSample.name} (${nmrSample.formula}), đo trong ${nmrSample.solvent}`}
            actions={
              <div className={s.chips}>
                {nmrSamples.map((x) => (
                  <SimButton key={x.id} primary={x.id === nmrId} onClick={() => { setNmrId(x.id); setSelSignal(null); }}>
                    {x.code}
                  </SimButton>
                ))}
              </div>
            }
          >
            <canvas
              ref={cvRef}
              width={CW}
              height={CH}
              className={s.canvas}
              onPointerDown={onPointerDown}
            />
            <div className={s.chips}>
              <SimButton primary={showIntegral} onClick={() => setShowIntegral((v) => !v)}>
                {showIntegral ? '📐 Đang hiện đường tích phân' : '📐 Hiện đường tích phân'}
              </SimButton>
            </div>
            <SimReadout
              cells={[
                { label: 'Số tín hiệu', value: nmrSample.signals.length, tone: 'accent' },
                { label: 'Tổng số proton', value: nmrSample.totalH },
                { label: 'Tỉ lệ tích phân', value: ratio },
              ]}
            />
            {nmrSample.note && <p className={s.note}>{nmrSample.note}</p>}

            {selSigObj ? (
              <div className={s.peakBox}>
                <p className={s.peakHead}>
                  δ {vi(selSigObj.shift, 2)} ppm · {selSigObj.h}H ·{' '}
                  {MULT_VI[selSigObj.mult] || selSigObj.mult}
                  {selSigObj.j ? ` · J = ${selSigObj.j} Hz` : ''}
                </p>
                <p className={s.detail}><b>Gán cho:</b> {selSigObj.assign}</p>
                <p className={s.detail}>{selSigObj.why}</p>
                <p className={s.note}>
                  Quy tắc n+1: tín hiệu tách thành {LINES_OF[selSigObj.mult] || 1} vạch, nghĩa là
                  carbon bên cạnh mang {(LINES_OF[selSigObj.mult] || 1) - 1} proton.
                </p>
              </div>
            ) : (
              <p className={s.note} style={{ marginTop: 10 }}>Bấm vào một tín hiệu trên phổ để xem lời giải.</p>
            )}
          </SimPanel></div><div>

          {shifts && (
            <SimPanel title={shifts.title}>
              <p className={s.note}>{shifts.note}</p>
              <div className={s.scroll}>
                <table className={s.table}>
                  <thead><tr><th>δ (ppm)</th><th>Môi trường proton</th><th>Loại proton</th></tr></thead>
                  <tbody>
                    {shifts.rows.map((r) => (
                      <tr
                        key={r.key}
                        className={nmrSample.signals.some((sg) => sg.shift >= r.from && sg.shift <= r.to) ? s.rowHit : ''}
                      >
                        <td className={s.num}>{vi(r.from, 1)}–{vi(r.to, 1)}</td>
                        <td>{r.env}</td>
                        <td className={s.note}>{r.vi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={s.note}>
                Dòng được tô sáng là khoảng có chứa tín hiệu của chất đang xem. Lưu ý δ thực của một
                proton cụ thể có thể lệch khỏi khoảng tra bảng tới khoảng 0,5 ppm.
              </p>
            </SimPanel>
          )}
        </div></div>
      )}

      {/* ───────────────────────── LUYỆN TẬP ───────────────────────── */}
      {tab === 'luyen' && quizSample && (
        <SimPanel
          title={quizDone ? `Đáp án: ${quizSample.answer}` : `Chất chưa biết · công thức phân tử ${quizSample.formula}`}
          actions={<SimButton onClick={newQuiz}>🔄 Chất khác</SimButton>}
        >
          <canvas
            ref={cvRef}
            width={CW}
            height={CH}
            className={s.canvas}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHoverX(null)}
          />
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr><th>Số sóng (cm⁻¹)</th><th>Hình dạng</th><th>%T</th>{quizDone && <th>Gán cho</th>}</tr>
              </thead>
              <tbody>
                {[...quizSample.peaks].sort((a, b) => b.wn - a.wn).map((p) => (
                  <tr key={p.id}>
                    <td className={s.num}>{p.wn}</td>
                    <td>{p.shape === 'sharp' ? 'nhọn' : p.shape === 'med' ? 'trung bình' : p.shape === 'broad' ? 'tù' : 'rất tù'}</td>
                    <td className={s.num}>{vi(transmittance(p.wn, quizSample.peaks))}</td>
                    {quizDone && (
                      <td>
                        {bandOf(p.band)?.bond} — {bandOf(p.band)?.group}{' '}
                        <span className={s.note}>(bảng: {bandOf(p.band)?.from}–{bandOf(p.band)?.to})</span>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className={s.ctrlLabel}>Cấu trúc nào khớp với dữ liệu trên?</p>
          <div className={s.chips}>
            {quizSample.options.map((op) => (
              <SimButton
                key={op}
                primary={quizPick === op}
                disabled={quizDone}
                onClick={() => setQuizPick(op)}
                className={quizDone ? (op === quizSample.answer ? s.optRight : quizPick === op ? s.optWrong : '') : ''}
              >
                {op}
              </SimButton>
            ))}
          </div>
          <div className={s.chips}>
            <SimButton primary disabled={!quizPick || quizDone} onClick={gradeQuiz}>✅ Nộp đáp án</SimButton>
          </div>

          {quizDone && (
            <div className={s.resultBox}>
              <b>Giải thích.</b> {quizSample.why}
            </div>
          )}
        </SimPanel>
      )}
    </SimShell>
  );
}
