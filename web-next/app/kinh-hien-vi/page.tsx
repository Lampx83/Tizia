'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { clamp, fetchContent, fmt, markSpaceDone, rngOf, submitAttempt } from '@/lib/sim';
import { aspectOf, drawFeature, reagentAlpha, type Reagent } from './draw';
import s from './kinh-hien-vi.module.css';

// ─────────────────────────────────────────────────────────────────────────
// Kính hiển vi ảo — soi bột dược liệu để định danh.
//
// Nội dung học (tiêu bản, đặc điểm vi học, kích thước thật) nằm ở DB, lấy qua
// collection 'pharm-microscope-slides'. Trong file này chỉ có quang học và thuật
// toán vẽ: độ phóng đại, trường nhìn, độ sâu trường ảnh, hiệu ứng chắn sáng.
// ─────────────────────────────────────────────────────────────────────────

type Feature = {
  id: string;
  kind: string;
  vi: string;
  size: string;
  um: [number, number];
  n: number;
  key?: boolean;
  detail: string;
};
type Slide = {
  id: string;
  name: string;
  sci: string;
  family: string;
  part: string;
  colour: string;
  hint?: string;
  monograph: string;
  tip?: string;
  features: Feature[];
  absent: string[];
};

const COLLECTION = 'pharm-kinh-hien-vi';

// Bộ dự phòng TỐI THIỂU khi DB chưa seed — bản đầy đủ 8 tiêu bản ở
// public/js/scenarios/_data/pharm-kinh-hien-vi.js.
const FALLBACK: Slide[] = [
  {
    id: 'dai-hoang',
    name: 'Đại hoàng',
    sci: 'Rheum palmatum L.',
    family: 'Rau răm (Polygonaceae)',
    part: 'Thân rễ, đã cạo vỏ, phơi khô',
    colour: 'Vàng nâu đến nâu',
    monograph: 'HKCMMS Vol. 2 — Radix et Rhizoma Rhei, mục Powder',
    tip: 'Bột Đại hoàng KHÔNG có tế bào đá và KHÔNG có sợi mô cứng.',
    features: [
      { id: 'cluster', kind: 'cluster', vi: 'Tinh thể calci oxalat hình cầu gai', size: '12–200 µm', um: [12, 200], n: 7, key: true, detail: 'Rất nhiều, đường kính 12–200 µm.' },
      { id: 'vessel-ret', kind: 'vessel-reticulate', vi: 'Mạch mạng', size: '12–180 µm', um: [60, 180], n: 4, key: true, detail: 'Hay gặp nhất, không hoá gỗ.' },
      { id: 'starch', kind: 'starch-simple', vi: 'Hạt tinh bột đơn', size: '2–50 µm', um: [10, 50], n: 9, key: true, detail: 'Rốn hình sao, chấm, xương cá, khe nứt hoặc chữ thập.' },
    ],
    absent: ['stone-cell', 'fibre', 'hair-cover'],
  },
  {
    id: 'cam-thao',
    name: 'Cam thảo',
    sci: 'Glycyrrhiza uralensis Fisch.',
    family: 'Đậu (Fabaceae)',
    part: 'Rễ và thân rễ, phơi hoặc sấy khô',
    colour: 'Vàng nâu',
    monograph: 'HKCMMS Vol. 2 — Radix et Rhizoma Glycyrrhizae, mục Powder',
    tip: 'Sợi tinh thể là dấu hiệu nhận ra Cam thảo nhanh nhất.',
    features: [
      { id: 'cfibre', kind: 'crystal-fibre', vi: 'Sợi tinh thể', size: 'sợi 5–25 µm', um: [160, 320], n: 5, key: true, detail: 'Bó sợi thành dày, quanh bó là tế bào chứa tinh thể hình khối.' },
      { id: 'prism', kind: 'prism', vi: 'Tinh thể calci oxalat hình khối', size: '4–18 µm', um: [4, 18], n: 8, key: true, detail: 'Hai chóp úp nhau, chữ nhật hoặc lập phương.' },
      { id: 'vessel-pit', kind: 'vessel-pitted', vi: 'Mạch điểm có viền', size: 'tới 170 µm', um: [90, 170], n: 3, key: true, detail: 'Hoá gỗ, đường kính tới 170 µm.' },
    ],
    absent: ['cluster', 'raphide', 'stone-cell', 'pollen'],
  },
];

// ── Thông số quang học (CÔNG THỨC, không phải nội dung học) ────────────────
const EYEPIECE = 10;        // bội số thị kính
const FIELD_NUMBER = 20;    // chỉ số trường của thị kính, mm
const RULER_DIV = 20;       // số vạch của thước trắc vi thị kính trên cả đường kính
const SPAN = 2600;          // bề ngang vùng tiêu bản quét được, µm
const Z_SPAN = 20;          // các mảnh nằm rải trong khoảng ±20 µm theo chiều sâu
const DENSITY = 2;          // mỗi đặc điểm rải gấp đôi số mảnh ghi trong dữ liệu

const OBJECTIVES = [
  { mag: 10, na: 0.25, dof: 8.5, oil: false },
  { mag: 40, na: 0.65, dof: 1.0, oil: false },
  { mag: 100, na: 1.25, dof: 0.19, oil: true },
] as const;

const CW = 760, CH = 540;
const CX = 380, CY = 262, R = 238;

type Inst = {
  key: string;
  f: Feature;
  x: number;
  y: number;
  z: number;
  rot: number;
  um: number;
};

/** Rải các mảnh lên tiêu bản — cùng một tiêu bản thì mọi sinh viên thấy y hệt. */
function layout(slide: Slide): Inst[] {
  const out: Inst[] = [];
  for (const f of slide.features) {
    const rnd = rngOf(slide.id + '|' + f.id);
    for (let i = 0; i < f.n * DENSITY; i++) {
      out.push({
        key: slide.id + '|' + f.id + '|' + i,
        f,
        x: (rnd() - 0.5) * SPAN,
        y: (rnd() - 0.5) * SPAN,
        z: (rnd() - 0.5) * 2 * Z_SPAN,
        rot: rnd() * Math.PI * 2,
        um: f.um[0] + rnd() * (f.um[1] - f.um[0]),
      });
    }
  }
  return out;
}

/** Trộn mảng theo hạt giống — thứ tự ô kiểm tra không đổi giữa các lần mở. */
function shuffled<T>(arr: T[], seed: string): T[] {
  const rnd = rngOf(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const REAGENTS: { id: Reagent; label: string; note: string }[] = [
  { id: 'nuoc', label: '💧 Nước cất', note: 'Giữ nguyên hạt tinh bột — dùng khi cần quan sát tinh bột.' },
  { id: 'cloral', label: '🧪 Cloral hydrat', note: 'Làm trong tiêu bản: mô mềm và bần mờ đi, tinh thể cùng mạch dẫn hiện rõ. Nhưng thuốc thử này HOÀ TAN tinh bột, nên muốn thử tinh bột phải lên một tiêu bản khác.' },
  { id: 'iod', label: '🟣 Thuốc thử iod', note: 'Nhuộm hạt tinh bột thành xanh tím — phép thử định tính tinh bột. Soi trong nước cất rồi mới nhỏ iod.' },
];

export default function KinhHienVi() {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [toast, say] = useSimToast();

  const [slides, setSlides] = useState<Slide[]>(FALLBACK);
  const [mode, setMode] = useState<'hoc' | 'luyen'>('hoc');
  const [slideId, setSlideId] = useState<string>(FALLBACK[0].id);
  const [objIdx, setObjIdx] = useState(0);
  const [coarse, setCoarse] = useState(0);
  const [fine, setFine] = useState(0);
  const [condenser, setCondenser] = useState(70);
  const [aperture, setAperture] = useState(70);
  const [oil, setOil] = useState(false);
  const [reagent, setReagent] = useState<Reagent>('nuoc');
  const [stage, setStage] = useState({ x: 0, y: 0 });
  const [ruler, setRuler] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [marked, setMarked] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: number; hits: string[]; wrong: string[]; missed: string[]; idOk: boolean } | null>(null);

  // Nạp tiêu bản từ DB; chưa seed thì giữ bộ dự phòng.
  useEffect(() => {
    let alive = true;
    fetchContent<Slide>(COLLECTION).then((items) => {
      if (!alive || !items.length) return;
      const ok = items.filter((it) => it && it.id && Array.isArray(it.features) && it.features.length);
      if (ok.length) {
        setSlides(ok);
        setSlideId((cur) => (ok.some((x) => x.id === cur) ? cur : ok[0].id));
      }
    });
    return () => { alive = false; };
  }, []);

  const slide = useMemo(
    () => slides.find((x) => x.id === slideId) || slides[0],
    [slides, slideId],
  );
  const insts = useMemo(() => layout(slide), [slide]);
  const obj = OBJECTIVES[objIdx];

  const fovUm = (FIELD_NUMBER / obj.mag) * 1000;       // đường kính trường nhìn thực, µm
  const pxPerUm = (2 * R) / fovUm;
  const divUm = fovUm / RULER_DIV;                      // giá trị một vạch thước thị kính
  const focusZ = coarse + fine;
  const needOil = obj.oil && !oil;

  // Nhãn tiếng Việt của mỗi loại cấu trúc, gom từ TẤT CẢ tiêu bản (nội dung ở DB).
  const kindLabel = useMemo(() => {
    const m = new Map<string, string>();
    for (const sl of slides) for (const f of sl.features) if (!m.has(f.kind)) m.set(f.kind, f.vi);
    return m;
  }, [slides]);

  const actualKinds = useMemo(() => Array.from(new Set(slide.features.map((f) => f.kind))), [slide]);
  const checklist = useMemo(
    () => shuffled(
      Array.from(new Set([...actualKinds, ...(slide.absent || [])])).filter((k) => kindLabel.has(k)),
      slide.id + ':check',
    ),
    [actualKinds, slide, kindLabel],
  );
  const quizOptions = useMemo(() => {
    const others = slides.filter((x) => x.id !== slide.id).map((x) => x.id);
    return shuffled([slide.id, ...shuffled(others, slide.id + ':o').slice(0, 3)], slide.id + ':q');
  }, [slides, slide]);

  const selInst = insts.find((i) => i.key === selected) || null;

  // ── đổi tiêu bản / đổi chế độ ──────────────────────────────────────────
  const resetScope = useCallback(() => {
    setStage({ x: 0, y: 0 });
    setCoarse(0); setFine(0);
    setSelected(null); setMarked([]); setSeen([]);
    setGuess(null); setResult(null);
  }, []);

  const pickSlide = useCallback((id: string) => { setSlideId(id); resetScope(); }, [resetScope]);

  const randomSlide = useCallback(() => {
    const pool = slides.map((x) => x.id);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSlideId(next);
    resetScope();
    say('🔬 Đã lên một tiêu bản mới, chưa ghi tên. Quét trường nhìn tìm đặc điểm trước đã.');
  }, [slides, resetScope, say]);

  const startPractice = useCallback(() => { setMode('luyen'); randomSlide(); }, [randomSlide]);

  // ── vẽ ──────────────────────────────────────────────────────────────────
  const drawRef = useRef<() => void>(() => {});
  drawRef.current = () => {
    const cv = cvRef.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    // Safari cũ không có ctx.filter — kiểm tra kiểu thay vì dùng toán tử `in`.
    const canFilter = typeof (c as { filter?: unknown }).filter === 'string';

    c.clearRect(0, 0, CW, CH);
    c.fillStyle = '#060b16';
    c.fillRect(0, 0, CW, CH);

    // Độ sáng nền theo tụ quang, chắn sáng và dầu soi.
    const condPenalty = Math.abs(condenser - 70) / 120;
    let bright = clamp(1 - condPenalty, 0.4, 1);
    let contrast = 1;
    if (aperture > 85) contrast = 0.52;          // mở quá → hình bệt, mất tương phản
    else if (aperture > 75) contrast = 0.78;
    else if (aperture < 25) { contrast = 1.35; bright *= 0.42; }  // khép quá → tối, viền giả
    else if (aperture < 40) { contrast = 1.14; bright *= 0.78; }
    if (needOil) { bright *= 0.55; contrast *= 0.7; }

    // nền sáng của trường nhìn
    c.save();
    c.beginPath();
    c.arc(CX, CY, R, 0, Math.PI * 2);
    c.clip();
    const g = c.createRadialGradient(CX, CY, R * 0.1, CX, CY, R);
    const base = Math.round(214 * bright + 20);
    g.addColorStop(0, `rgb(${base + 24},${base + 26},${base + 22})`);
    g.addColorStop(1, `rgb(${Math.round(base * (condenser < 45 ? 0.62 : 0.92))},${Math.round(base * 0.93)},${Math.round(base * 0.9)})`);
    c.fillStyle = g;
    c.fillRect(CX - R, CY - R, R * 2, R * 2);

    const dofEff = Math.max(obj.dof, 0.5);
    const margin = 60;

    for (const it of insts) {
      const px = CX + (it.x - stage.x) * pxPerUm;
      const py = CY + (it.y - stage.y) * pxPerUm;
      if (Math.hypot(px - CX, py - CY) > R + margin) continue;

      const alpha = reagentAlpha(it.f.kind, reagent);
      if (alpha < 0.05) continue;

      const dz = it.z - focusZ;
      let blur = clamp((Math.abs(dz) / dofEff) * 1.1, 0, 10);
      if (needOil) blur += 1.6;

      const halfRaw = (it.um * pxPerUm) / 2;
      if (halfRaw < 0.9) continue;   // nhỏ hơn giới hạn phân giải thì coi như không thấy
      const half = Math.max(2.2, halfRaw);

      c.save();
      if (canFilter) {
        c.filter = `blur(${fmt(blur, 2)}px) contrast(${fmt(contrast, 2)}) brightness(${fmt(bright, 2)})`;
        c.globalAlpha = alpha;
      } else {
        // Trình duyệt cũ không có ctx.filter → giả độ mờ bằng độ trong suốt.
        c.globalAlpha = alpha * clamp(1 - blur / 11, 0.1, 1);
      }
      c.translate(px, py);
      c.rotate(it.rot);
      drawFeature(c, it.f.kind, half, rngOf(it.key), reagent);
      c.restore();

      // Khép chắn sáng quá mức sinh viền nhiễu xạ giả quanh mảnh.
      if (aperture < 25 && blur < 3) {
        c.save();
        c.globalAlpha = 0.5;
        c.strokeStyle = 'rgba(15,23,42,0.8)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(px, py, half * 1.22, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
    c.restore();

    // thước trắc vi thị kính
    if (ruler) {
      c.save();
      c.strokeStyle = 'rgba(15,23,42,0.75)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(CX - R, CY);
      c.lineTo(CX + R, CY);
      c.stroke();
      for (let i = 0; i <= RULER_DIV; i++) {
        const x = CX - R + (i / RULER_DIV) * 2 * R;
        const big = i % 5 === 0;
        c.beginPath();
        c.moveTo(x, CY - (big ? 11 : 6));
        c.lineTo(x, CY + (big ? 11 : 6));
        c.stroke();
        if (big) {
          c.fillStyle = 'rgba(15,23,42,0.8)';
          c.font = 'bold 10px TiziaIcon,system-ui';
          c.textAlign = 'center';
          c.fillText(String(i), x, CY + 24);
        }
      }
      c.restore();
    }

    // chú thích mảnh đang chọn
    if (selInst) {
      const px = CX + (selInst.x - stage.x) * pxPerUm;
      const py = CY + (selInst.y - stage.y) * pxPerUm;
      if (Math.hypot(px - CX, py - CY) <= R + 40) {
        const half = Math.max(5, (selInst.um * pxPerUm) / 2);
        c.save();
        c.strokeStyle = '#0f766e';
        c.lineWidth = 2;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.arc(px, py, half * 1.35 + 4, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        const toRight = px < CX;
        const lx = px + (toRight ? half * 1.4 + 12 : -(half * 1.4 + 12));
        const ly = py - half - 16;
        c.beginPath();
        c.moveTo(px + (toRight ? half : -half), py - half * 0.4);
        c.lineTo(lx, ly + 6);
        c.stroke();
        const label = selInst.f.vi;
        c.font = 'bold 13px TiziaIcon,system-ui';
        const w = c.measureText(label).width + 18;
        const bx = toRight ? lx : lx - w;
        c.fillStyle = 'rgba(6,11,22,0.92)';
        c.strokeStyle = '#5bbd7c';
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect(bx, ly - 14, w, 26, 7);
        c.fill();
        c.stroke();
        c.fillStyle = '#e8fff1';
        c.textAlign = 'left';
        c.fillText(label, bx + 9, ly + 4);
        c.restore();
      }
    }

    // viền ống kính + vị trí bàn soi thu nhỏ
    c.strokeStyle = 'rgba(148,163,184,0.5)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(CX, CY, R + 1.5, 0, Math.PI * 2);
    c.stroke();

    const mapX = CW - 92, mapY = CH - 92, mapR = 34;
    c.strokeStyle = 'rgba(148,163,184,0.45)';
    c.lineWidth = 1;
    c.strokeRect(mapX - mapR, mapY - mapR, mapR * 2, mapR * 2);
    c.fillStyle = 'rgba(91,189,124,0.75)';
    const mx = mapX + (stage.x / SPAN) * mapR * 2;
    const my = mapY + (stage.y / SPAN) * mapR * 2;
    const mw = Math.max(3, (fovUm / SPAN) * mapR * 2);
    c.fillRect(mx - mw / 2, my - mw / 2, mw, mw);
    c.fillStyle = 'rgba(203,213,225,0.7)';
    c.font = '10px TiziaIcon,system-ui';
    c.textAlign = 'center';
    c.fillText('bàn soi', mapX, mapY + mapR + 13);
  };

  useEffect(() => {
    let raf = 0;
    const tick = () => { drawRef.current(); raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  // ── di bàn soi bằng kéo (có cả bản chạm) ───────────────────────────────
  const dragRef = useRef<{ id: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null>(null);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = cvRef.current!;
    const rect = cv.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (CW / rect.width),
      y: (e.clientY - rect.top) * (CH / rect.height),
      scale: CW / rect.width,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: stage.x, sy: stage.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = CW / rect.width;
    const dx = (e.clientX - d.x) * scale / pxPerUm;
    const dy = (e.clientY - d.y) * scale / pxPerUm;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) d.moved = true;
    setStage({
      x: clamp(d.sx - dx, -SPAN / 2, SPAN / 2),
      y: clamp(d.sy - dy, -SPAN / 2, SPAN / 2),
    });
  };

  const markKind = useCallback((kind: string) => {
    setMarked((cur) => (cur.includes(kind) ? cur : [...cur, kind]));
  }, []);

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.moved) return;
    // chạm/bấm không kéo → chọn mảnh gần nhất
    const p = toCanvas(e);
    let best: Inst | null = null;
    let bestD = Infinity;
    for (const it of insts) {
      const px = CX + (it.x - stage.x) * pxPerUm;
      const py = CY + (it.y - stage.y) * pxPerUm;
      const half = Math.max(8, (it.um * pxPerUm) / 2) * aspectOf(it.f.kind);
      const dist = Math.hypot(px - p.x, py - p.y);
      if (dist < half + 10 && dist < bestD) { best = it; bestD = dist; }
    }
    if (!best) { setSelected(null); return; }
    const hit: Inst = best;
    setSelected(hit.key);
    setSeen((cur) => (cur.includes(hit.f.kind) ? cur : [...cur, hit.f.kind]));
    if (mode === 'luyen' && !result) markKind(hit.f.kind);
  };

  const nudge = (dx: number, dy: number) => setStage((p) => ({
    x: clamp(p.x + dx * fovUm * 0.6, -SPAN / 2, SPAN / 2),
    y: clamp(p.y + dy * fovUm * 0.6, -SPAN / 2, SPAN / 2),
  }));

  /** Lấy nét nhanh: đưa mặt phẳng tiêu vào đúng mảnh gần tâm trường nhìn nhất. */
  const autoFocus = () => {
    let best: Inst | null = null, bestD = Infinity;
    for (const it of insts) {
      const d = Math.hypot((it.x - stage.x) * pxPerUm, (it.y - stage.y) * pxPerUm);
      if (d < bestD) { best = it; bestD = d; }
    }
    if (!best || bestD > R) { say('🔍 Trường nhìn đang trống — di bàn soi tới chỗ có mảnh rồi lấy nét.'); return; }
    const z = best.z;
    setCoarse(Math.round(z / 2) * 2);
    setFine(Math.round((z - Math.round(z / 2) * 2) * 5) / 5);
  };

  // ── chấm bài ────────────────────────────────────────────────────────────
  const grade = () => {
    const hits = marked.filter((k) => actualKinds.includes(k));
    const wrong = marked.filter((k) => !actualKinds.includes(k));
    const missed = actualKinds.filter((k) => !marked.includes(k));
    const featureScore = clamp((hits.length - wrong.length) / Math.max(1, actualKinds.length), 0, 1);
    const idOk = guess === slide.id;
    const score = Math.round(70 * featureScore + 30 * (idOk ? 1 : 0));
    setResult({ score, hits, wrong, missed, idOk });
    submitAttempt({
      version: 'kinh-hien-vi',
      score,
      correct: hits.length + (idOk ? 1 : 0),
      total: actualKinds.length + 1,
      details: {
        slide: slide.id,
        marked,
        guess,
        wrong,
        missed,
        objective: obj.mag,
        reagent,
      },
    });
    markSpaceDone('kinh-hien-vi');
    say(
      score >= 80 ? `🎯 ${score}/100 — đọc tiêu bản chắc tay!`
        : score >= 50 ? `📋 ${score}/100 — còn sót vài đặc điểm, soi lại nhé.`
          : `📋 ${score}/100 — xem lại bảng đặc điểm rồi soi lại từ vật kính 10x.`,
    );
  };

  // ── giao diện ───────────────────────────────────────────────────────────
  const hideName = mode === 'luyen' && !result;
  const focusQuality = (() => {
    if (!selInst) return null;
    const dz = Math.abs(selInst.z - focusZ);
    return dz < Math.max(obj.dof, 0.5) ? 'Nét' : dz < Math.max(obj.dof, 0.5) * 3 ? 'Hơi mờ' : 'Mờ';
  })();
  const focusTone: Tone = focusQuality === 'Nét' ? 'ok' : focusQuality === 'Hơi mờ' ? 'warn' : 'bad';

  return (
    <SimShell dau={1} trai={[1]}
      accent="#5bbd7c"
      backHref="/space?b=garden&domain=pharmacy"
      backLabel="Vườn dược liệu"
      title="🔬 Kính hiển vi ảo — soi bột dược liệu"
      status={
        result
          ? { text: `${result.score}/100`, tone: result.score >= 80 ? 'ok' : result.score >= 50 ? 'warn' : 'bad' }
          : needOil
            ? { text: 'Thiếu dầu soi kính', tone: 'bad' }
            : { text: `Vật kính ${obj.mag}× · tổng ${obj.mag * EYEPIECE}×`, tone: 'accent' }
      }
      hint={
        mode === 'hoc'
          ? <>🎯 <b>Soi có hướng dẫn.</b> Bắt đầu ở vật kính 10× để dò trường nhìn, lấy nét bằng ốc đại cấp rồi mới chuyển 40×. Bấm vào một mảnh bất kỳ trong trường nhìn để xem tên và kích thước thật của nó.</>
          : <>🎯 <b>Luyện định danh.</b> Tiêu bản này chưa ghi tên. Quét hết bàn soi, bấm vào từng mảnh để ghi nhận đặc điểm, rồi đoán tên dược liệu. Cẩn thận: trong danh sách có cả những đặc điểm KHÔNG có trong tiêu bản.</>
      }
      toast={toast}
      source={
        <>
          <b>Căn cứ chuyên môn:</b> đặc điểm vi học và mọi khoảng kích thước lấy từ mục
          “Microscopic Identification · Powder” của các chuyên luận trong <b>Hong Kong Chinese Materia
          Medica Standards</b> (cmro.gov.hk) — ghi rõ tập ở từng tiêu bản. Tám dược liệu này đều có
          chuyên luận tương ứng trong Dược điển Việt Nam V, nhưng phần mô tả ở đây theo HKCMMS,
          <i> chưa đối chiếu từng chữ với bản in DĐVN V</i>. Thông số quang học: trường nhìn =
          chỉ số trường của thị kính ÷ bội số vật kính, và độ sâu trường ảnh 8,5 µm (10×/NA 0,25),
          1,0 µm (40×/NA 0,65) theo bảng của Nikon MicroscopyU; riêng con số 0,19 µm trong bảng đó
          ứng với vật kính 100×/NA 0,95 khô — bản 100× dầu NA 1,25 còn nông hơn, trang này lấy tạm
          0,19 µm, <i>chưa xác minh</i>. Mức mở chắn sáng tốt nhất bằng khoảng 2/3–9/10 đường kính
          đồng tử sau của vật kính (Köhler, Evident/Olympus).{' '}
          <b>Đây là mô phỏng dạy học:</b> hình soi là hình vẽ sơ đồ do máy dựng theo mô tả trong
          chuyên luận, KHÔNG phải ảnh chụp tiêu bản thật của mẫu chuẩn.
        </>
      }
    >
      <div className={s.modes}>
        <SimButton primary={mode === 'hoc'} onClick={() => { setMode('hoc'); setResult(null); setGuess(null); }}>
          📖 Soi có hướng dẫn
        </SimButton>
        <SimButton primary={mode === 'luyen'} onClick={startPractice}>
          🎓 Luyện định danh
        </SimButton>
        {mode === 'luyen' && <SimButton onClick={randomSlide}>🔄 Tiêu bản khác</SimButton>}
      </div>

      <SimPanel
        title={hideName ? 'Tiêu bản chưa rõ tên' : `Tiêu bản: ${slide.name}`}
        actions={
          mode === 'hoc' ? (
            <select
              className={s.select}
              value={slideId}
              onChange={(e) => pickSlide(e.target.value)}
              aria-label="Chọn tiêu bản bột dược liệu"
            >
              {slides.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          ) : null
        }
      >
        {hideName ? (
          <p className={s.meta}>Bột màu <b>{slide.colour.toLowerCase()}</b>. Không có thông tin nào khác — hãy đọc bằng mắt.</p>
        ) : (
          <p className={s.meta}>
            <i>{slide.sci}</i> · họ {slide.family} · bộ phận dùng: {slide.part.toLowerCase()} · bột màu {slide.colour.toLowerCase()}.
            {slide.hint ? ' ' + slide.hint : ''}
          </p>
        )}

        <canvas
          ref={cvRef}
          width={CW}
          height={CH}
          className={s.canvas}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => { dragRef.current = null; }}
        />

        <div className={s.padRow}>
          <div className={s.pad}>
            <span />
            <SimButton onClick={() => nudge(0, -1)} aria-label="Đẩy bàn soi lên">▲</SimButton>
            <span />
            <SimButton onClick={() => nudge(-1, 0)} aria-label="Đẩy bàn soi sang trái">◀</SimButton>
            <SimButton onClick={() => setStage({ x: 0, y: 0 })} aria-label="Về giữa tiêu bản">◎</SimButton>
            <SimButton onClick={() => nudge(1, 0)} aria-label="Đẩy bàn soi sang phải">▶</SimButton>
            <span />
            <SimButton onClick={() => nudge(0, 1)} aria-label="Đẩy bàn soi xuống">▼</SimButton>
            <span />
          </div>
          <div className={s.padHint}>
            Kéo thẳng trên hình cũng di được bàn soi (chạm kéo trên điện thoại). Ô vuông nhỏ góc
            dưới phải cho biết đang soi ở đâu trên tiêu bản.
            <div className={s.chips}>
              <SimButton onClick={autoFocus}>🎯 Lấy nét nhanh</SimButton>
              <SimButton primary={ruler} onClick={() => setRuler((v) => !v)}>📏 Thước đo</SimButton>
            </div>
          </div>
        </div>
      </SimPanel>

      <SimPanel title="Bàn điều khiển kính">
        <div className={s.grid}>
          <div className={s.ctrlBlock}>
            <span className={s.ctrlLabel}>Vật kính</span>
            <div className={s.chips}>
              {OBJECTIVES.map((o, i) => (
                <SimButton key={o.mag} primary={i === objIdx} onClick={() => { setObjIdx(i); setSelected(null); }}>
                  {o.mag}×
                </SimButton>
              ))}
            </div>
            <span className={s.note}>
              NA {fmt(obj.na, 2).replace('.', ',')} · trường nhìn {Math.round(fovUm)} µm · độ sâu
              trường ảnh ≈ {fmt(obj.dof, 2).replace('.', ',')} µm.
              {obj.oil ? ' Vật kính 100× phải nhúng dầu soi kính.' : ''}
            </span>
            {obj.oil && (
              <div className={s.chips}>
                <SimButton primary={oil} onClick={() => setOil((v) => !v)}>
                  {oil ? '🛢️ Đã nhỏ dầu soi' : '🛢️ Nhỏ dầu soi kính'}
                </SimButton>
              </div>
            )}
          </div>

          <SimRange
            label="Ốc đại cấp (lấy nét thô)"
            value={coarse}
            unit="µm"
            min={-200}
            max={200}
            step={2}
            note="Chỉ dùng ở vật kính 10×. Ở 40× và 100× mà vặn đại cấp thì dễ đâm vật kính vào lam kính."
            onChange={setCoarse}
          />
          <SimRange
            label="Ốc vi cấp (lấy nét tinh)"
            value={fine}
            unit="µm"
            min={-20}
            max={20}
            step={0.2}
            note="Vật kính càng lớn, độ sâu trường ảnh càng nông nên càng phải dùng ốc vi cấp."
            onChange={setFine}
          />
          <SimRange
            label="Chiều cao tụ quang"
            value={condenser}
            min={0}
            max={100}
            step={5}
            note="Khoảng 70 là vị trí cho nền sáng đều. Hạ thấp quá thì rìa trường nhìn tối dần."
            onChange={setCondenser}
          />
          <SimRange
            label="Chắn sáng (màn chắn khẩu độ)"
            value={aperture}
            unit="%"
            min={10}
            max={100}
            step={5}
            note={
              aperture > 85 ? '⚠️ Mở quá rộng: hình bệt, mất tương phản, các mép nhoè vào nhau.'
                : aperture < 25 ? '⚠️ Khép quá: trường nhìn tối và sinh viền nhiễu xạ giả quanh mảnh.'
                  : '✓ Khoảng 2/3–9/10 là vùng cho tương phản tốt nhất.'
            }
            onChange={setAperture}
          />

          <div className={s.ctrlBlock}>
            <span className={s.ctrlLabel}>Thuốc thử lên tiêu bản</span>
            <div className={s.chips}>
              {REAGENTS.map((rg) => (
                <SimButton key={rg.id} primary={reagent === rg.id} onClick={() => setReagent(rg.id)}>
                  {rg.label}
                </SimButton>
              ))}
            </div>
            <span className={s.note}>{REAGENTS.find((r) => r.id === reagent)!.note}</span>
          </div>
        </div>

        <SimReadout
          cells={[
            { label: 'Tổng độ phóng đại', value: `${obj.mag * EYEPIECE}×`, tone: 'accent' },
            { label: 'Trường nhìn', value: `${Math.round(fovUm)} µm` },
            { label: '1 vạch thước', value: `${fmt(divUm, 1).replace('.', ',')} µm` },
            { label: 'Mặt phẳng tiêu', value: `${fmt(focusZ, 1).replace('.', ',')} µm` },
            ...(selInst ? [{
              label: 'Mảnh đang chọn',
              value: focusQuality || '—',
              tone: focusTone,
            }] : []),
          ]}
        />
      </SimPanel>

      {selInst && (
        <SimPanel title="Mảnh đang chọn">
          <p className={s.meta}>
            <b>{hideName && !result ? 'Cấu trúc: ' + selInst.f.vi : selInst.f.vi}</b>
            {selInst.f.key ? <span className={s.keyTag}>đặc điểm chẩn đoán</span> : null}
          </p>
          <p className={s.detail}>{selInst.f.detail}</p>
          <div className={s.measure}>
            <div>
              <b>Đo trong thị trường.</b> Mảnh này chiếm khoảng{' '}
              <b>{fmt(selInst.um / divUm, 1).replace('.', ',')} vạch</b> trên thước trắc vi thị kính.
            </div>
            <div className={s.formula}>
              Trường nhìn = chỉ số trường của thị kính ÷ bội số vật kính = {FIELD_NUMBER} mm ÷ {obj.mag} ={' '}
              {fmt(FIELD_NUMBER / obj.mag, 2).replace('.', ',')} mm = {Math.round(fovUm)} µm<br />
              Giá trị 1 vạch = {Math.round(fovUm)} µm ÷ {RULER_DIV} vạch = {fmt(divUm, 1).replace('.', ',')} µm<br />
              Kích thước thật = số vạch × giá trị 1 vạch ={' '}
              {fmt(selInst.um / divUm, 1).replace('.', ',')} × {fmt(divUm, 1).replace('.', ',')} ={' '}
              <b>≈ {Math.round(selInst.um)} µm</b>
            </div>
            <div className={s.note}>
              Khoảng ghi trong chuyên luận: <b>{selInst.f.size}</b>. Đổi sang vật kính khác thì số
              vạch đổi theo, nhưng kích thước thật tính ra vẫn thế — đó là cách tự kiểm tra phép đo.
            </div>
          </div>
        </SimPanel>
      )}

      {mode === 'luyen' ? (
        <SimPanel title="Phiếu ghi nhận đặc điểm">
          <p className={s.note}>
            Bấm vào mảnh trong trường nhìn thì đặc điểm tự được đánh dấu; cũng có thể tự tích tay.
            Dấu ✺ là những loại bạn đã bấm trúng ít nhất một lần.
          </p>
          <div className={s.checks}>
            {checklist.map((k) => {
              const on = marked.includes(k);
              const ok = result ? actualKinds.includes(k) : null;
              return (
                <label
                  key={k}
                  className={[
                    s.check,
                    on ? s.checkOn : '',
                    result ? (on && ok ? s.checkRight : on && !ok ? s.checkWrong : !on && ok ? s.checkMiss : '') : '',
                  ].filter(Boolean).join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!!result}
                    onChange={() => setMarked((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))}
                  />
                  <span>{kindLabel.get(k)}</span>
                  {seen.includes(k) && <span className={s.seen}>✺</span>}
                  {result && on && ok && <span className={s.verdict}>đúng</span>}
                  {result && on && !ok && <span className={s.verdict}>không có trong tiêu bản</span>}
                  {result && !on && ok && <span className={s.verdict}>bỏ sót</span>}
                </label>
              );
            })}
          </div>

          <p className={s.ctrlLabel} style={{ marginTop: 14 }}>Kết luận định danh</p>
          <div className={s.chips}>
            {quizOptions.map((id) => {
              const sl = slides.find((x) => x.id === id)!;
              const picked = guess === id;
              return (
                <SimButton
                  key={id}
                  primary={picked}
                  disabled={!!result}
                  onClick={() => setGuess(id)}
                  className={result ? (id === slide.id ? s.optRight : picked ? s.optWrong : '') : ''}
                >
                  {sl.name}
                </SimButton>
              );
            })}
          </div>

          <div className={s.chips} style={{ marginTop: 14 }}>
            <SimButton primary disabled={!guess || !!result} onClick={grade}>
              ✅ Chấm bài
            </SimButton>
            {result && <SimButton onClick={randomSlide}>🔄 Tiêu bản khác</SimButton>}
          </div>

          {result && (
            <div className={s.resultBox}>
              <p>
                <b>{result.score}/100.</b> Tìm đúng {result.hits.length}/{actualKinds.length} đặc điểm
                {result.wrong.length ? `, ghi nhận nhầm ${result.wrong.length} loại không có` : ''}
                {result.missed.length ? `, bỏ sót ${result.missed.length} loại` : ''}.{' '}
                Kết luận định danh: {result.idOk ? 'đúng' : `sai — đây là ${slide.name}`}.
              </p>
              {slide.tip && <p className={s.detail}>💡 {slide.tip}</p>}
              <p className={s.note}>Nguồn chuyên luận: {slide.monograph}.</p>
            </div>
          )}
        </SimPanel>
      ) : (
        <SimPanel gon title="Bảng đặc điểm vi học của tiêu bản">
          <p className={s.note}>{slide.tip}</p>
          <table className={s.table}>
            <thead>
              <tr><th>Đặc điểm</th><th>Kích thước theo chuyên luận</th><th>Mô tả</th></tr>
            </thead>
            <tbody>
              {slide.features.map((f) => (
                <tr key={f.id} className={seen.includes(f.kind) ? s.rowSeen : ''}>
                  <td>
                    {f.vi}
                    {f.key && <span className={s.keyTag}>chẩn đoán</span>}
                    {seen.includes(f.kind) && <span className={s.seen}>✺ đã thấy</span>}
                  </td>
                  <td className={s.num}>{f.size}</td>
                  <td>{f.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={s.note}>Nguồn: {slide.monograph}.</p>
        </SimPanel>
      )}
    </SimShell>
  );
}
