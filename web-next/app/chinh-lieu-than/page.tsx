'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, fmt, clamp, round, submitAttempt, markSpaceDone } from '@/lib/sim';
import s from './chinh-lieu-than.module.css';

// ─────────────────────────────────────────────────────────────────────────
// PHÒNG MÔ PHỎNG — Chỉnh liều theo chức năng thận (BV Thực hành)
//
// Trang làm ba việc: (1) tính độ thanh thải creatinin và mức lọc cầu thận bằng
// hai công thức rồi đặt cạnh nhau để thấy vì sao chúng khác nhau, (2) phân giai
// đoạn bệnh thận mạn, (3) tra bảng chỉnh liều của từng thuốc và chấm bài luyện
// tập.
//
// CÔNG THỨC nằm trong file này (giống pk-curve). NỘI DUNG HỌC — bảng chỉnh liều,
// danh sách thuốc, giai đoạn bệnh thận, ca luyện tập — nằm ở DB, collection
// 'pharm-chinh-lieu-than' (nguồn seed: public/js/scenarios/_data/pharm-chinh-lieu-than.js).
// ─────────────────────────────────────────────────────────────────────────

const COLLECTION = 'pharm-chinh-lieu-than';
const ALIAS = 'chinh-lieu-than';

// ───────────────────────────── Kiểu dữ liệu nội dung ─────────────────────────────

type Sex = 'M' | 'F';

type DoseRow = {
  id: string;
  from: number | null;
  to: number | null;
  /** true: mốc dưới là "lớn hơn" chứ không phải "lớn hơn hoặc bằng". */
  fromEx?: boolean;
  /** true: mốc trên là "nhỏ hơn hoặc bằng" chứ không phải "nhỏ hơn". */
  toInc?: boolean;
  label: string;
  action: string;
  tone?: Tone;
};

type DrugItem = {
  id: string;
  kind: 'drug' | 'avoid';
  name: string;
  subtitle?: string;
  group?: string;
  basis: 'crcl' | 'egfr';
  strategy?: string;
  normalDose?: string;
  rows: DoseRow[];
  teaching?: string;
  why?: string;
  extra?: string;
  source: string;
};

type StageItem = {
  id: string;
  kind: 'stage';
  code: string;
  from: number | null;
  to: number | null;
  label: string;
  tone: Tone;
  color: string;
  note: string;
  source: string;
};

type CaseItem = {
  id: string;
  kind: 'case';
  patient: string;
  age: number;
  sex: Sex;
  weightKg: number;
  heightCm: number;
  scrMgDl: number;
  story: string;
  drugId: string;
  ask: string;
  hint: string;
};

type Item = DrugItem | StageItem | CaseItem;

// Bộ dự phòng tối thiểu: chỉ dùng khi DB chưa seed collection hoặc mất mạng.
// Bản đầy đủ nằm ở public/js/scenarios/_data/pharm-chinh-lieu-than.js.
const FALLBACK: Item[] = [
  { id: 'stage-g1', kind: 'stage', code: 'G1', from: 90, to: null, label: 'Bình thường hoặc cao', tone: 'ok', color: '#22c55e', note: 'Mức lọc ≥ 90.', source: 'KDIGO 2024' },
  { id: 'stage-g2', kind: 'stage', code: 'G2', from: 60, to: 90, label: 'Giảm nhẹ', tone: 'ok', color: '#84cc16', note: 'Mức lọc 60–89.', source: 'KDIGO 2024' },
  { id: 'stage-g3a', kind: 'stage', code: 'G3a', from: 45, to: 60, label: 'Giảm nhẹ đến vừa', tone: 'warn', color: '#facc15', note: 'Mức lọc 45–59.', source: 'KDIGO 2024' },
  { id: 'stage-g3b', kind: 'stage', code: 'G3b', from: 30, to: 45, label: 'Giảm vừa đến nặng', tone: 'warn', color: '#fb923c', note: 'Mức lọc 30–44.', source: 'KDIGO 2024' },
  { id: 'stage-g4', kind: 'stage', code: 'G4', from: 15, to: 30, label: 'Giảm nặng', tone: 'bad', color: '#ef4444', note: 'Mức lọc 15–29.', source: 'KDIGO 2024' },
  { id: 'stage-g5', kind: 'stage', code: 'G5', from: 0, to: 15, label: 'Suy thận', tone: 'bad', color: '#b91c1c', note: 'Mức lọc < 15.', source: 'KDIGO 2024' },
  {
    id: 'drug-enoxaparin', kind: 'drug', name: 'Enoxaparin',
    subtitle: 'Heparin trọng lượng phân tử thấp', group: 'Chống đông', basis: 'crcl',
    strategy: 'Giãn khoảng cách liều (12 giờ → 24 giờ)',
    normalDose: 'Điều trị huyết khối tĩnh mạch sâu: 1 mg/kg mỗi 12 giờ.',
    rows: [
      { id: 'enox-r1', from: 50, to: null, label: 'ClCr ≥ 50 mL/phút', action: 'Không cần chỉnh liều.', tone: 'ok' },
      { id: 'enox-r2', from: 30, to: 50, label: 'ClCr 30 – < 50 mL/phút', action: 'Không chỉnh liều, theo dõi sát dấu hiệu chảy máu.', tone: 'warn' },
      { id: 'enox-r3', from: 0, to: 30, label: 'ClCr < 30 mL/phút', action: 'Điều trị huyết khối tĩnh mạch sâu (phối hợp warfarin): 1 mg/kg mỗi 24 giờ. Dự phòng: 30 mg mỗi 24 giờ.', tone: 'bad' },
    ],
    source: 'Tờ thông tin kê đơn Lovenox (DailyMed), mục 2.3 và 8.7.',
  },
];

// ───────────────────────────── Công thức (mô hình toán) ─────────────────────────────

/** Đổi creatinin huyết thanh từ µmol/L sang mg/dL (1 mg/dL = 88,4 µmol/L). */
const UMOL_PER_MGDL = 88.4;

/**
 * Cân nặng lý tưởng theo công thức Devine:
 *   nam  50,0 kg + 2,3 kg cho mỗi 2,54 cm (1 inch) cao hơn 152,4 cm (5 feet)
 *   nữ   45,5 kg + 2,3 kg cho mỗi 2,54 cm cao hơn 152,4 cm
 */
function idealBodyWeight(sex: Sex, heightCm: number): number {
  const base = sex === 'M' ? 50 : 45.5;
  const over = (heightCm - 152.4) / 2.54;
  return Math.max(base * 0.6, base + 2.3 * over);
}

/** Cân nặng hiệu chỉnh = cân nặng lý tưởng + 0,4 × (cân nặng thực − cân nặng lý tưởng). */
function adjustedBodyWeight(ibw: number, actualKg: number): number {
  return ibw + 0.4 * (actualKg - ibw);
}

/**
 * Cockcroft–Gault — ước tính ĐỘ THANH THẢI CREATININ, đơn vị mL/phút:
 *   ClCr = [(140 − tuổi) × cân nặng (kg)] / (72 × creatinin huyết thanh mg/dL)
 *   nhân thêm 0,85 nếu là nữ.
 */
function cockcroftGault(age: number, weightKg: number, scrMgDl: number, sex: Sex): number {
  if (scrMgDl <= 0) return 0;
  const v = ((140 - age) * weightKg) / (72 * scrMgDl);
  return Math.max(0, sex === 'F' ? v * 0.85 : v);
}

/**
 * CKD-EPI 2021 (bản không dùng yếu tố chủng tộc) — ước tính MỨC LỌC CẦU THẬN,
 * đơn vị mL/phút/1,73 m²:
 *   eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^(−1,200) × 0,9938^tuổi × 1,012 (nếu nữ)
 *   κ = 0,7 (nữ) hoặc 0,9 (nam); α = −0,241 (nữ) hoặc −0,302 (nam)
 *   Scr tính bằng mg/dL, đo bằng phương pháp đã chuẩn hoá.
 */
function ckdEpi2021(age: number, scrMgDl: number, sex: Sex): number {
  if (scrMgDl <= 0) return 0;
  const k = sex === 'F' ? 0.7 : 0.9;
  const a = sex === 'F' ? -0.241 : -0.302;
  const r = scrMgDl / k;
  const v =
    142 *
    Math.pow(Math.min(r, 1), a) *
    Math.pow(Math.max(r, 1), -1.2) *
    Math.pow(0.9938, age) *
    (sex === 'F' ? 1.012 : 1);
  return Math.max(0, v);
}

/** Diện tích da theo công thức Mosteller: √(chiều cao cm × cân nặng kg / 3600), m². */
function bsaMosteller(heightCm: number, weightKg: number): number {
  return Math.sqrt((heightCm * weightKg) / 3600);
}

/** Dò hàng trong bảng chỉnh liều khớp với trị số chức năng thận. */
function matchRow(rows: DoseRow[], v: number): DoseRow | null {
  for (const r of rows) {
    if (r.from === null && r.to === null) continue; // hàng ghi chú (vd: đang lọc máu)
    const loOk = r.from === null || (r.fromEx ? v > r.from : v >= r.from);
    const hiOk = r.to === null || (r.toInc ? v <= r.to : v < r.to);
    if (loOk && hiOk) return r;
  }
  return null;
}

function toneCls(t?: Tone): string {
  if (t === 'ok') return s.rowOk;
  if (t === 'warn') return s.rowWarn;
  if (t === 'bad') return s.rowBad;
  return '';
}

// ───────────────────────────────── Trang ─────────────────────────────────

export default function ChinhLieuThanPage() {
  const [items, setItems] = useState<Item[]>(FALLBACK);
  const [toast, say] = useSimToast();

  // Hồ sơ bệnh nhân
  const [age, setAge] = useState(72);
  const [sex, setSex] = useState<Sex>('F');
  const [weightKg, setWeightKg] = useState(54);
  const [heightCm, setHeightCm] = useState(155);
  const [scrMgDl, setScrMgDl] = useState(1.5);
  const [scrUnit, setScrUnit] = useState<'mgdl' | 'umol'>('mgdl');

  const [drugId, setDrugId] = useState<string>('drug-enoxaparin');

  // Luyện tập
  const [caseIdx, setCaseIdx] = useState(0);
  const [ansValue, setAnsValue] = useState('');
  const [ansRow, setAnsRow] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [graded, setGraded] = useState<Record<string, { score: number; ok: boolean; html: string }>>({});
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchContent<Item>(COLLECTION).then((rows) => {
      if (!alive || !rows.length) return;
      // Chỉ nhận bản ghi đúng hình dạng — tránh một row hỏng làm vỡ cả trang.
      const ok = rows.filter((r) => r && typeof r === 'object' && 'kind' in r && 'id' in r);
      if (ok.length) setItems(ok);
    });
    return () => { alive = false; };
  }, []);

  const stages = useMemo(() => items.filter((i): i is StageItem => i.kind === 'stage'), [items]);
  const drugs = useMemo(
    () => items.filter((i): i is DrugItem => i.kind === 'drug' || i.kind === 'avoid'),
    [items],
  );
  const cases = useMemo(() => items.filter((i): i is CaseItem => i.kind === 'case'), [items]);

  // ── Kết quả tính toán cho hồ sơ đang nhập ──
  const calc = useMemo(() => {
    const ibw = idealBodyWeight(sex, heightCm);
    const abw = adjustedBodyWeight(ibw, weightKg);
    const bsa = bsaMosteller(heightCm, weightKg);
    const cgActual = cockcroftGault(age, weightKg, scrMgDl, sex);
    const cgIdeal = cockcroftGault(age, ibw, scrMgDl, sex);
    const cgAdj = cockcroftGault(age, abw, scrMgDl, sex);
    const egfr = ckdEpi2021(age, scrMgDl, sex);
    // Quy mức lọc về mL/phút của chính người bệnh (bỏ chuẩn hoá 1,73 m²)
    // để so được với Cockcroft–Gault, vốn không chuẩn hoá theo diện tích da.
    const egfrAbsolute = (egfr * bsa) / 1.73;
    const overweight = weightKg > ibw * 1.25;
    return { ibw, abw, bsa, cgActual, cgIdeal, cgAdj, egfr, egfrAbsolute, overweight };
  }, [age, sex, weightKg, heightCm, scrMgDl]);

  const stage = useMemo(() => {
    const v = calc.egfr;
    return (
      stages.find((st) => {
        const loOk = st.from === null || v >= st.from;
        const hiOk = st.to === null || v < st.to;
        return loOk && hiOk;
      }) || null
    );
  }, [stages, calc.egfr]);

  const drug = useMemo(
    () => drugs.find((d) => d.id === drugId) || drugs[0] || null,
    [drugs, drugId],
  );

  // Trị số dùng để tra bảng của thuốc đang chọn.
  const lookupValue = drug ? (drug.basis === 'egfr' ? calc.egfr : calc.cgActual) : 0;
  const hitRow = drug ? matchRow(drug.rows, lookupValue) : null;

  // ── Luyện tập ──
  const curCase = cases[caseIdx] || null;
  const caseDrug = useMemo(
    () => (curCase ? drugs.find((d) => d.id === curCase.drugId) || null : null),
    [curCase, drugs],
  );

  const caseAnswer = useMemo(() => {
    if (!curCase || !caseDrug) return null;
    const value =
      caseDrug.basis === 'egfr'
        ? ckdEpi2021(curCase.age, curCase.scrMgDl, curCase.sex)
        : cockcroftGault(curCase.age, curCase.weightKg, curCase.scrMgDl, curCase.sex);
    return { value, row: matchRow(caseDrug.rows, value) };
  }, [curCase, caseDrug]);

  const resetAnswer = useCallback(() => {
    setAnsValue('');
    setAnsRow('');
    setShowHint(false);
  }, []);

  const gradeCase = useCallback(() => {
    if (!curCase || !caseDrug || !caseAnswer || !caseAnswer.row) return;
    const typed = Number(String(ansValue).replace(',', '.'));
    const target = caseAnswer.value;
    // Chấp nhận sai số 10% — sinh viên làm tròn khác nhau là bình thường.
    const valueOk = Number.isFinite(typed) && Math.abs(typed - target) <= target * 0.1;
    const rowOk = ansRow === caseAnswer.row.id;
    const score = (valueOk ? 50 : 0) + (rowOk ? 50 : 0);
    const unit = caseDrug.basis === 'egfr' ? 'mL/phút/1,73 m²' : 'mL/phút';
    const parts: string[] = [];
    parts.push(
      valueOk
        ? `✓ Trị số: đúng (đáp án ${fmt(target, 1)} ${unit}, chấp nhận sai số 10%).`
        : `✗ Trị số: chưa đúng. Đáp án là ${fmt(target, 1)} ${unit}.`,
    );
    parts.push(
      rowOk
        ? `✓ Chế độ liều: đúng — ${caseAnswer.row.label}.`
        : `✗ Chế độ liều: chưa đúng. Phải chọn "${caseAnswer.row.label}" → ${caseAnswer.row.action}`,
    );
    if (caseDrug.basis === 'egfr') {
      parts.push('Nhắc lại: thuốc này tra theo MỨC LỌC (CKD-EPI 2021), không tra theo Cockcroft–Gault.');
    } else {
      parts.push('Nhắc lại: thuốc này tra theo ĐỘ THANH THẢI creatinin (Cockcroft–Gault), đơn vị mL/phút, không chuẩn hoá theo diện tích da.');
    }
    setGraded((g) => ({
      ...g,
      [curCase.id]: { score, ok: score === 100, html: parts.join(' ') },
    }));
    say(score === 100 ? '🎯 Đúng cả hai phần!' : score === 50 ? '➗ Đúng một nửa — đọc lời giải nhé.' : '❌ Chưa đúng — xem lại lời giải.');
  }, [curCase, caseDrug, caseAnswer, ansValue, ansRow, say]);

  // Nộp điểm khi đã chấm hết các ca.
  useEffect(() => {
    if (sent || !cases.length) return;
    const done = cases.filter((c) => graded[c.id]);
    if (done.length < cases.length) return;
    const total = cases.length * 100;
    const got = done.reduce((sum, c) => sum + graded[c.id].score, 0);
    const score = Math.round((got / total) * 100);
    setSent(true);
    submitAttempt({
      version: ALIAS,
      score,
      correct: done.filter((c) => graded[c.id].ok).length,
      total: cases.length,
      details: { perCase: Object.fromEntries(done.map((c) => [c.id, graded[c.id].score])) },
    });
    markSpaceDone(ALIAS);
    say(`🏁 Hoàn thành ${cases.length} ca — điểm ${score}/100. Đã ghi nhận.`);
  }, [graded, cases, sent, say]);

  const doneCount = cases.filter((c) => graded[c.id]).length;

  // ── Thanh phân giai đoạn (SVG, thang 0 → 120) ──
  const SCALE_MAX = 120;
  const stageBar = (
    <svg className={s.stageSvg} viewBox="0 0 600 76" role="img" aria-label="Thanh phân giai đoạn bệnh thận mạn">
      {stages.map((st) => {
        const lo = st.to === null ? 90 : (st.from ?? 0);
        const hi = st.to === null ? SCALE_MAX : st.to;
        const x = (lo / SCALE_MAX) * 600;
        const w = ((hi - lo) / SCALE_MAX) * 600;
        const on = stage?.id === st.id;
        return (
          <g key={st.id}>
            <rect
              x={x} y={20} width={Math.max(2, w - 2)} height={26} rx={5}
              fill={st.color} opacity={on ? 1 : 0.32}
            />
            <text x={x + w / 2} y={38} textAnchor="middle" fontSize={11} fontWeight={on ? 800 : 600} fill={on ? '#0f172a' : '#e2e8f0'}>
              {st.code}
            </text>
            <text x={x} y={60} textAnchor="middle" fontSize={9.5} fill="rgba(255,255,255,0.55)">
              {st.from ?? 0}
            </text>
          </g>
        );
      })}
      {/* kim chỉ mức lọc hiện tại */}
      <g transform={`translate(${clamp((calc.egfr / SCALE_MAX) * 600, 2, 598)},0)`}>
        <polygon points="0,16 -6,6 6,6" fill="#fff" />
        <line x1={0} y1={16} x2={0} y2={48} stroke="#fff" strokeWidth={2} />
      </g>
      <text x={clamp((calc.egfr / SCALE_MAX) * 600, 26, 574)} y={12} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff">
        {fmt(calc.egfr, 0)}
      </text>
    </svg>
  );

  const scrDisplay =
    scrUnit === 'mgdl' ? `${fmt(scrMgDl, 2)} mg/dL` : `${fmt(scrMgDl * UMOL_PER_MGDL, 0)} µmol/L`;

  return (
    <SimShell trai={[1, 2]}
      accent="#ef4444"
      backHref="/space?b=clinic&domain=pharmacy"
      backLabel="BV Thực hành"
      title="🧪 Chỉnh liều theo chức năng thận"
      status={
        stage
          ? { text: `${stage.code} · ${stage.label}`, tone: stage.tone }
          : undefined
      }
      hint={
        <>
          🎯 <b>Mục tiêu:</b> từ hồ sơ bệnh nhân, tính độ thanh thải creatinin (Cockcroft–Gault)
          và mức lọc cầu thận (CKD-EPI 2021), hiểu vì sao hai con số khác nhau và dùng con số nào
          để tra bảng, rồi chọn đúng chế độ liều cho thuốc thải qua thận. Làm hết các ca luyện tập
          ở cuối trang để được ghi điểm.
        </>
      }
      toast={toast}
      source={
        <>
          <b>Nguồn chuyên môn:</b> công thức Cockcroft–Gault (Cockcroft &amp; Gault, Nephron 1976) —
          ClCr = [(140 − tuổi) × cân nặng] / (72 × creatinin mg/dL), nhân 0,85 nếu là nữ · công thức
          CKD-EPI 2021 không dùng yếu tố chủng tộc theo National Kidney Foundation (hệ số 142; κ 0,7 nữ /
          0,9 nam; α −0,241 nữ / −0,302 nam; 0,9938^tuổi; ×1,012 nếu nữ) · cân nặng lý tưởng theo công
          thức Devine và cân nặng hiệu chỉnh = cân nặng lý tưởng + 0,4 × (cân nặng thực − lý tưởng) ·
          diện tích da theo công thức Mosteller · phân giai đoạn mức lọc theo <i>KDIGO 2024 Clinical
          Practice Guideline for the Evaluation and Management of CKD</i> · bảng chỉnh liều của từng
          thuốc lấy từ tờ thông tin kê đơn và thông báo của cơ quan quản lý dược, ghi rõ ở cuối mỗi
          bảng.{' '}
          <b>
            Đây là công cụ mô phỏng dạy học. Không dùng để quyết định điều trị trên người bệnh thật;
            mọi quyết định liều phải dựa vào tờ hướng dẫn sử dụng hiện hành và hướng dẫn của cơ sở
            điều trị. Bệnh nhân trong bài là nhân vật hư cấu.
          </b>
        </>
      }
    >
      {/* ───────────── Hồ sơ bệnh nhân ───────────── */}
      <SimPanel title="1 · Hồ sơ bệnh nhân">
        <div className={s.grid2}>
          <SimRange label="Tuổi" value={age} unit="tuổi" min={18} max={95} onChange={setAge} />
          <div className={s.field}>
            <span>Giới tính</span>
            <div className={s.segRow}>
              <button type="button" className={`${s.seg} ${sex === 'M' ? s.segOn : ''}`} onClick={() => setSex('M')}>Nam</button>
              <button type="button" className={`${s.seg} ${sex === 'F' ? s.segOn : ''}`} onClick={() => setSex('F')}>Nữ</button>
            </div>
          </div>
          <SimRange label="Cân nặng" value={weightKg} unit="kg" min={35} max={150} onChange={setWeightKg} />
          <SimRange label="Chiều cao" value={heightCm} unit="cm" min={140} max={195} onChange={setHeightCm} />
          <SimRange
            label="Creatinin huyết thanh"
            value={scrUnit === 'mgdl' ? scrMgDl : round(scrMgDl * UMOL_PER_MGDL, 0)}
            unit={scrUnit === 'mgdl' ? 'mg/dL' : 'µmol/L'}
            min={scrUnit === 'mgdl' ? 0.4 : 35}
            max={scrUnit === 'mgdl' ? 12 : 1060}
            step={scrUnit === 'mgdl' ? 0.1 : 5}
            onChange={(v) => setScrMgDl(scrUnit === 'mgdl' ? v : v / UMOL_PER_MGDL)}
            note={`Đang hiển thị: ${scrDisplay}. Công thức dùng đơn vị mg/dL; 1 mg/dL = 88,4 µmol/L.`}
          />
          <div className={s.field}>
            <span>Đơn vị creatinin của phiếu xét nghiệm</span>
            <div className={s.segRow}>
              <button type="button" className={`${s.seg} ${scrUnit === 'mgdl' ? s.segOn : ''}`} onClick={() => setScrUnit('mgdl')}>mg/dL</button>
              <button type="button" className={`${s.seg} ${scrUnit === 'umol' ? s.segOn : ''}`} onClick={() => setScrUnit('umol')}>µmol/L</button>
            </div>
          </div>
        </div>
      </SimPanel>

      {/* ───────────── Hai công thức ───────────── */}
      <SimPanel title="2 · Hai công thức, bốn con số">
        <SimReadout
          cells={[
            { label: 'Cockcroft–Gault · cân nặng thực (mL/phút)', value: fmt(calc.cgActual, 1), tone: 'accent' },
            { label: 'Cockcroft–Gault · cân nặng lý tưởng', value: fmt(calc.cgIdeal, 1) },
            { label: 'Cockcroft–Gault · cân nặng hiệu chỉnh', value: fmt(calc.cgAdj, 1) },
            { label: 'CKD-EPI 2021 (mL/phút/1,73 m²)', value: fmt(calc.egfr, 1), tone: stage?.tone },
          ]}
        />
        <div style={{ height: 10 }} />
        <SimReadout
          cells={[
            { label: 'Cân nặng lý tưởng (Devine)', value: `${fmt(calc.ibw, 1)} kg` },
            { label: 'Cân nặng hiệu chỉnh', value: `${fmt(calc.abw, 1)} kg` },
            { label: 'Diện tích da (Mosteller)', value: `${fmt(calc.bsa, 2)} m²` },
            { label: 'Mức lọc quy về mL/phút của chính bệnh nhân', value: fmt(calc.egfrAbsolute, 1) },
          ]}
        />

        <details><summary style={{ cursor: 'pointer', margin: '12px 0 6px', fontWeight: 600 }}>Vì sao hai kết quả khác nhau?</summary>
        <ul className={s.explain}>
          <li>
            <b>Đơn vị không giống nhau.</b> Cockcroft–Gault cho ra mL/phút của <i>chính người bệnh đó</i>.
            CKD-EPI cho ra mL/phút trên 1,73 m² diện tích da — tức đã quy về một người cỡ trung bình.
            Người nhỏ con thì mức lọc đã quy đổi trông cao hơn con số thật, người to con thì ngược lại.
            Ô &ldquo;mức lọc quy về mL/phút của chính bệnh nhân&rdquo; ở trên là lúc đã nhân ngược lại
            với diện tích da ({fmt(calc.bsa, 2)} m²) — so với Cockcroft–Gault thì công bằng hơn.
          </li>
          <li>
            <b>Hai công thức ước lượng hai thứ khác nhau.</b> Cockcroft–Gault ước tính độ thanh thải
            creatinin — vốn cao hơn mức lọc cầu thận thật, vì ống thận còn bài tiết thêm một phần
            creatinin. CKD-EPI được xây dựng để ước tính thẳng mức lọc cầu thận.
          </li>
          <li>
            <b>Cân nặng vào thẳng tử số của Cockcroft–Gault.</b> Người thừa cân nhiều sẽ bị ước tính
            vống lên, vì mỡ không lọc creatinin. Vì vậy nhiều tài liệu dược lâm sàng khuyên dùng cân
            nặng lý tưởng khi người bệnh ở mức cân bình thường, và cân nặng hiệu chỉnh (hệ số 0,4) khi
            thừa cân hoặc béo. CKD-EPI không có biến cân nặng nên không gặp vấn đề này.
          </li>
          <li>
            <b>Dùng cái nào khi chỉnh liều?</b> Theo <i>đúng đơn vị mà tờ hướng dẫn sử dụng của thuốc
            ấy quy định</i>. Nhãn enoxaparin, levofloxacin, gabapentin ghi ngưỡng theo độ thanh thải
            creatinin (Cockcroft–Gault); nhãn metformin và sitagliptin ghi ngưỡng theo mức lọc
            (mL/phút/1,73 m²). Chọn nhầm thang đo là chọn nhầm hàng trong bảng. Bảng dưới đây tự nhắc
            thuốc đang xem dùng thang nào.
          </li>
        </ul></details>
        {calc.overweight ? (
          <div className={s.warnBox}>
            ⚖️ Cân nặng thực ({fmt(weightKg, 0)} kg) vượt quá 125% cân nặng lý tưởng ({fmt(calc.ibw, 1)} kg).
            Đây chính là tình huống nên cân nhắc cân nặng hiệu chỉnh thay cho cân nặng thực khi đưa vào
            Cockcroft–Gault — chênh lệch ở đây là {fmt(calc.cgActual - calc.cgAdj, 1)} mL/phút, đủ để
            nhảy sang một hàng khác của bảng chỉnh liều.
          </div>
        ) : null}
      </SimPanel>

      {/* ───────────── Giai đoạn bệnh thận mạn ───────────── */}
      <SimPanel title="3 · Giai đoạn bệnh thận mạn theo mức lọc cầu thận">
        <div className={s.stageWrap}>{stageBar}</div>
        {stage ? (
          <div className={s.stageNote}>
            <b style={{ color: stage.color }}>{stage.code} — {stage.label}.</b> {stage.note}
          </div>
        ) : null}
        <div className={s.muted} style={{ marginTop: 8 }}>
          Thang chia theo mức lọc ước tính (mL/phút/1,73 m²), mốc 90 · 60 · 45 · 30 · 15.
          Lưu ý: riêng G1 hoặc G2 thì chưa đủ gọi là bệnh thận mạn — còn phải có bằng chứng tổn
          thương thận kèm theo.
        </div>
      </SimPanel>

      {/* ───────────── Bảng chỉnh liều ───────────── */}
      <SimPanel title="4 · Bảng chỉnh liều theo chức năng thận">
        <div className={s.segRow} style={{ marginBottom: 12 }}>
          {drugs.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`${s.seg} ${drug?.id === d.id ? s.segOn : ''}`}
              onClick={() => setDrugId(d.id)}
            >
              {d.kind === 'avoid' ? '⛔ ' : ''}{d.name}
            </button>
          ))}
        </div>

        {drug ? (
          <>
            <div className={s.muted} style={{ marginBottom: 10 }}>
              <b style={{ fontSize: 14, color: '#f1f5f9' }}>{drug.name}</b>
              {drug.subtitle ? ` — ${drug.subtitle}` : ''}
              <br />
              Tra theo:{' '}
              <b>
                {drug.basis === 'egfr'
                  ? 'MỨC LỌC CẦU THẬN ước tính, mL/phút/1,73 m² (CKD-EPI 2021)'
                  : 'ĐỘ THANH THẢI CREATININ, mL/phút (Cockcroft–Gault)'}
              </b>{' '}
              → bệnh nhân đang nhập có trị số <b>{fmt(lookupValue, 1)}</b>.
              {drug.normalDose ? <><br />Liều khi chức năng thận bình thường: {drug.normalDose}</> : null}
              {drug.strategy ? <><br />Cách chỉnh: <b>{drug.strategy}</b></> : null}
            </div>

            <div className={s.tableScroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Khoảng chức năng thận</th>
                    <th>Liều khuyến cáo</th>
                  </tr>
                </thead>
                <tbody>
                  {drug.rows.map((r) => (
                    <tr key={r.id} className={hitRow?.id === r.id ? s.rowHit : ''}>
                      <td className={toneCls(r.tone)}>
                        {r.label}
                        {hitRow?.id === r.id ? <span className={s.hitTag}>bệnh nhân này</span> : null}
                      </td>
                      <td>{r.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {drug.teaching ? <div className={s.muted} style={{ marginTop: 10 }}>💡 {drug.teaching}</div> : null}
            {drug.why ? <div className={s.warnBox}>⚠️ {drug.why}</div> : null}
            {drug.extra ? <div className={s.muted} style={{ marginTop: 8 }}>➕ {drug.extra}</div> : null}
            <div className={s.muted} style={{ marginTop: 10, opacity: 0.6 }}>📚 {drug.source}</div>
          </>
        ) : (
          <div className={s.muted}>Chưa nạp được danh mục thuốc.</div>
        )}
      </SimPanel>

      {/* ───────────── Luyện tập ───────────── */}
      <SimPanel
        title={`5 · Luyện tập — đã chấm ${doneCount}/${cases.length} ca`}
        actions={
          cases.length > 1 ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <SimButton
                onClick={() => { setCaseIdx((i) => (i - 1 + cases.length) % cases.length); resetAnswer(); }}
                aria-label="Ca trước"
              >
                ←
              </SimButton>
              <SimButton
                onClick={() => { setCaseIdx((i) => (i + 1) % cases.length); resetAnswer(); }}
                aria-label="Ca sau"
              >
                →
              </SimButton>
            </div>
          ) : undefined
        }
      >
        {curCase && caseDrug ? (
          <>
            <div className={s.caseBox}>
              <b>Ca {caseIdx + 1}/{cases.length} — {curCase.patient}</b> (nhân vật hư cấu)
              <br />
              {curCase.story}
              <br />
              <span className={s.muted}>
                Tuổi {curCase.age} · {curCase.sex === 'F' ? 'Nữ' : 'Nam'} · {curCase.weightKg} kg ·{' '}
                {curCase.heightCm} cm · creatinin {fmt(curCase.scrMgDl, 1)} mg/dL (
                {fmt(curCase.scrMgDl * UMOL_PER_MGDL, 0)} µmol/L)
              </span>
              <br />
              <b style={{ color: 'var(--sim-accent)' }}>❓ {curCase.ask}</b>
            </div>

            <div className={s.answerRow}>
              <label className={s.field}>
                <span>
                  Đáp số của bạn ({caseDrug.basis === 'egfr' ? 'mL/phút/1,73 m²' : 'mL/phút'})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="ví dụ 28,5"
                  value={ansValue}
                  onChange={(e) => setAnsValue(e.target.value)}
                />
              </label>
              <label className={s.field} style={{ flex: '2 1 280px' }}>
                <span>Chế độ liều cho {caseDrug.name}</span>
                <select value={ansRow} onChange={(e) => setAnsRow(e.target.value)}>
                  <option value="">— chọn một hàng của bảng —</option>
                  {caseDrug.rows
                    .filter((r) => !(r.from === null && r.to === null))
                    .map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                </select>
              </label>
            </div>

            <div className={s.btnRow}>
              <SimButton primary onClick={gradeCase} disabled={!ansValue || !ansRow}>
                Chấm bài
              </SimButton>
              <SimButton onClick={() => setShowHint((v) => !v)}>
                {showHint ? 'Ẩn gợi ý' : 'Gợi ý'}
              </SimButton>
              <SimButton onClick={resetAnswer}>Làm lại</SimButton>
            </div>

            {showHint ? <div className={s.muted} style={{ marginTop: 10 }}>💡 {curCase.hint}</div> : null}

            {graded[curCase.id] ? (
              <div className={`${s.fb} ${graded[curCase.id].ok ? s.fbOk : s.fbBad}`}>
                <b>{graded[curCase.id].score}/100.</b> {graded[curCase.id].html}
              </div>
            ) : null}
          </>
        ) : (
          <div className={s.muted}>Chưa nạp được ca luyện tập.</div>
        )}
      </SimPanel>
    </SimShell>
  );
}
