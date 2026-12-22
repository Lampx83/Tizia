'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { SimShell, SimPanel, SimReadout, SimRange, SimButton, useSimToast } from '@/components/sim/SimShell';
import { clamp, fetchContent, fmt, gauss, markSpaceDone, rngOf, round, stats, submitAttempt } from '@/lib/sim';
import { DISSOLUTION_PRODUCTS as FALLBACK } from './fallback';

// ─────────────────────────────────────────────────────────────────────────
// PTN Kiểm nghiệm — Thử độ hoà tan (phép thử giải phóng hoạt chất).
//
// Sinh viên lắp phép thử (thiết bị, môi trường, thể tích, tốc độ quay, nhiệt
// độ), chạy 6 viên, đọc số liệu từng cốc, rồi xét theo ba giai đoạn chấp nhận
// của phép thử độ hoà tan; sau đó so hồ sơ hoà tan với thuốc đối chiếu bằng hệ
// số giống nhau f2.
//
// Mô hình giải phóng dùng hàm Weibull — mô hình toán học nên để trong code;
// danh mục chế phẩm và chỉ tiêu chuyên luận là NỘI DUNG nên lấy từ DB
// (collection 'dissolution-products'), bản dự phòng nằm ở ./fallback.
// ─────────────────────────────────────────────────────────────────────────

type RefPoint = { t: number; pct: number };
type Product = {
  id: string;
  name: string;
  active: string;
  dose: number;
  form: string;
  bcs?: string;
  q: number;
  qTime: number;
  apparatus: 1 | 2;
  rpm: number;
  volume: number;
  medium: string;
  timePoints: number[];
  solubility: Record<string, number>;
  td: number;
  shape: number;
  delayed?: boolean;
  acidLimit?: number;
  acidHours?: number;
  reference: RefPoint[];
  note?: string;
  verified?: string;
};

const MEDIA = [
  { id: 'hcl', label: 'Acid hydrocloric 0,1 N (pH 1,2)', short: 'HCl 0,1 N', ph: 1.2 },
  { id: 'acetate45', label: 'Đệm acetat pH 4,5', short: 'pH 4,5', ph: 4.5 },
  { id: 'pbs58', label: 'Đệm phosphat pH 5,8', short: 'pH 5,8', ph: 5.8 },
  { id: 'pbs68', label: 'Đệm phosphat pH 6,8', short: 'pH 6,8', ph: 6.8 },
  { id: 'pbs72', label: 'Đệm phosphat pH 7,2', short: 'pH 7,2', ph: 7.2 },
  { id: 'water', label: 'Nước cất (không đệm)', short: 'Nước', ph: 7 },
];
const mediumOf = (id: string) => MEDIA.find((m) => m.id === id) || MEDIA[0];

type Cond = { apparatus: 1 | 2; rpm: number; volume: number; medium: string; temp: number };

/** Điều kiện thử có đúng chuyên luận không (dùng để nhắc, không chặn). */
function deviations(p: Product, c: Cond): string[] {
  const out: string[] = [];
  if (c.apparatus !== p.apparatus) out.push(`thiết bị (chuyên luận: ${p.apparatus === 1 ? 'giỏ quay' : 'cánh khuấy'})`);
  if (c.rpm !== p.rpm) out.push(`tốc độ quay (chuyên luận: ${p.rpm} vòng/phút)`);
  if (c.volume !== p.volume) out.push(`thể tích (chuyên luận: ${p.volume} mL)`);
  if (c.medium !== p.medium) out.push(`môi trường (chuyên luận: ${mediumOf(p.medium).short})`);
  if (Math.abs(c.temp - 37) > 0.5) out.push('nhiệt độ ngoài khoảng 37 ± 0,5 °C');
  return out;
}

/**
 * % hoạt chất hoà tan của MỘT viên tại thời điểm t (phút).
 *
 * Weibull: F = Fmax · [1 − exp(−((t − lag)/td)^b)]
 *  • Fmax hạ xuống khi hoạt chất ít tan trong môi trường đã chọn, hoặc khi thể
 *    tích quá nhỏ so với liều (không còn điều kiện tan tự do).
 *  • td (thời gian đạt 63,2%) dài ra khi quay chậm, khi dùng giỏ quay, và khi
 *    hoạt chất ít tan.
 *  • Viên bao tan trong ruột: trong môi trường acid thì màng bao chưa tan nên
 *    gần như không giải phóng.
 */
function releaseAt(t: number, p: Product, c: Cond, vessel: number): number {
  const sol = clamp(p.solubility[c.medium] ?? 0.5, 0.02, 1);
  const rnd = rngOf(`${p.id}|${c.medium}|${c.apparatus}|${c.rpm}|${c.volume}|${vessel}`);
  const jTd = gauss(rnd, 1, 0.12);      // viên nào cũng rã nhanh chậm khác nhau
  const jMax = gauss(rnd, 1, 0.02);

  const sink = clamp((c.volume * sol) / (p.dose * 0.9), 0.45, 1);
  const tempK = 1 + (c.temp - 37) * 0.025; // nhiệt độ cao hơn thì hoà tan nhanh hơn
  const Fmax = clamp(100 * Math.min(1, sol * 1.02) * sink * jMax, 0, 100);

  let lag = 0;
  let td = p.td * Math.pow(p.rpm / Math.max(10, c.rpm), 0.6) * (c.apparatus === 1 ? 1.12 : 1) / Math.max(0.3, sol);
  if (p.delayed) {
    const ph = mediumOf(c.medium).ph;
    if (ph < 5.5) { lag = 1e6; } else { lag = 8; }
  }
  td = Math.max(1.5, (td * Math.max(0.5, jTd)) / Math.max(0.5, tempK));

  if (t <= lag) return 0;
  return clamp(Fmax * (1 - Math.exp(-Math.pow((t - lag) / td, p.shape))), 0, 100);
}

/** Kết luận theo ba giai đoạn chấp nhận của phép thử độ hoà tan. */
function judge(values: number[], q: number): { stage: 1 | 2 | 3; pass: boolean | null; reason: string } {
  const n = values.length;
  const mean = values.reduce((s, x) => s + x, 0) / (n || 1);
  if (n <= 6) {
    const pass = values.every((v) => v >= q + 5);
    return {
      stage: 1,
      pass: pass ? true : null,
      reason: pass
        ? `Cả 6 viên đều ≥ Q + 5% (${q + 5}%) → đạt ngay giai đoạn 1.`
        : `Có viên dưới Q + 5% (${q + 5}%) → chưa kết luận, phải thử thêm 6 viên.`,
    };
  }
  if (n <= 12) {
    const ok = mean >= q && values.every((v) => v >= q - 15);
    return {
      stage: 2,
      pass: ok ? true : null,
      reason: ok
        ? `Trung bình 12 viên ${fmt(mean, 1)}% ≥ Q (${q}%) và không viên nào dưới Q − 15% (${q - 15}%) → đạt.`
        : `Trung bình ${fmt(mean, 1)}% hoặc có viên dưới Q − 15% (${q - 15}%) → phải thử thêm 12 viên.`,
    };
  }
  const below15 = values.filter((v) => v < q - 15).length;
  const below25 = values.filter((v) => v < q - 25).length;
  const ok = mean >= q && below15 <= 2 && below25 === 0;
  return {
    stage: 3,
    pass: ok,
    reason: ok
      ? `Trung bình 24 viên ${fmt(mean, 1)}% ≥ Q, có ${below15} viên dưới Q − 15% (cho phép ≤ 2) và không viên nào dưới Q − 25% → đạt.`
      : `Trung bình ${fmt(mean, 1)}%, ${below15} viên dưới Q − 15%, ${below25} viên dưới Q − 25% → KHÔNG ĐẠT.`,
  };
}

/**
 * Hệ số giống nhau f2 giữa hồ sơ thử và hồ sơ đối chiếu.
 * f2 = 50 · log₁₀{[1 + (1/n)·Σ(Rt − Tt)²]^−0,5 · 100}; f2 ≥ 50 là giống nhau.
 * Theo hướng dẫn: chỉ lấy MỘT điểm sau khi cả hai hồ sơ đã vượt 85%.
 */
function similarityF2(test: RefPoint[], ref: RefPoint[]): { f2: number | null; used: number[]; note: string } {
  const used: number[] = [];
  let seenAbove85 = false;
  for (const r of ref) {
    const t = test.find((x) => x.t === r.t);
    if (!t) continue;
    const bothAbove = r.pct > 85 && t.pct > 85;
    if (bothAbove) {
      if (seenAbove85) continue; // chỉ giữ điểm đầu tiên vượt 85%
      seenAbove85 = true;
    }
    used.push(r.t);
  }
  if (used.length < 3) {
    return { f2: null, used, note: 'Cần ít nhất 3 điểm lấy mẫu chung mới tính được f2.' };
  }
  let sum = 0;
  for (const t of used) {
    const r = ref.find((x) => x.t === t)!.pct;
    const s = test.find((x) => x.t === t)!.pct;
    sum += (r - s) ** 2;
  }
  const f2 = 50 * Math.log10(Math.pow(1 + sum / used.length, -0.5) * 100);
  return {
    f2,
    used,
    note: `Dùng ${used.length} điểm: ${used.join(', ')} phút.${seenAbove85 ? ' Đã giữ đúng một điểm sau khi cả hai hồ sơ vượt 85%.' : ''}`,
  };
}

const CW = 760, CH = 380;
const M = { l: 52, r: 20, t: 18, b: 42 };

export default function DoHoaTan() {
  const [products, setProducts] = useState<Product[]>(FALLBACK as Product[]);
  const [pid, setPid] = useState(FALLBACK[0].id);
  const p = useMemo(() => products.find((x) => x.id === pid) || (products[0] as Product), [products, pid]);

  const [cond, setCond] = useState<Cond>({
    apparatus: FALLBACK[0].apparatus as 1 | 2,
    rpm: FALLBACK[0].rpm,
    volume: FALLBACK[0].volume,
    medium: FALLBACK[0].medium,
    temp: 37,
  });
  const [vesselCount, setVesselCount] = useState(0);
  const [answered, setAnswered] = useState<null | { right: boolean; text: string }>(null);
  const [tab, setTab] = useState<'test' | 'f2'>('test');
  const [toast, say] = useSimToast();
  const cvRef = useRef<HTMLCanvasElement>(null);

  // Nội dung chế phẩm lấy từ DB; chưa seed thì giữ bản dự phòng.
  useEffect(() => {
    fetchContent<Product>('dissolution-products').then((items) => {
      if (items.length) setProducts(items);
    });
  }, []);

  // Đổi chế phẩm → nạp lại điều kiện theo chuyên luận và xoá kết quả cũ.
  const pickProduct = useCallback((id: string) => {
    const np = products.find((x) => x.id === id);
    if (!np) return;
    setPid(id);
    setCond({ apparatus: np.apparatus, rpm: np.rpm, volume: np.volume, medium: np.medium, temp: 37 });
    setVesselCount(0);
    setAnswered(null);
  }, [products]);

  const dev = deviations(p, cond);

  // Số liệu từng cốc tại thời điểm quy định + hồ sơ trung bình theo thời gian.
  const data = useMemo(() => {
    const atQ: number[] = [];
    for (let v = 0; v < vesselCount; v++) atQ.push(releaseAt(p.qTime, p, cond, v));
    const profile: RefPoint[] = p.timePoints.map((t) => {
      const n = Math.max(1, vesselCount);
      let s = 0;
      for (let v = 0; v < n; v++) s += releaseAt(t, p, cond, v);
      return { t, pct: s / n };
    });
    const perVessel: number[][] = [];
    for (let v = 0; v < vesselCount; v++) perVessel.push(p.timePoints.map((t) => releaseAt(t, p, cond, v)));
    const acidRelease = p.delayed ? releaseAt((p.acidHours || 2) * 60, p, { ...cond, medium: 'hcl' }, 0) : null;
    return { atQ, profile, perVessel, acidRelease };
  }, [p, cond, vesselCount]);

  const st = stats(data.atQ);
  const verdict = vesselCount ? judge(data.atQ, p.q) : null;
  const f2 = useMemo(
    () => (vesselCount >= 6 ? similarityF2(data.profile, p.reference) : { f2: null, used: [], note: 'Chạy phép thử trước đã.' }),
    [data.profile, p.reference, vesselCount],
  );

  // ── vẽ hồ sơ hoà tan ─────────────────────────────────────
  useEffect(() => {
    const cv = cvRef.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const tMax = Math.max(...p.timePoints, p.qTime) * 1.05;
    const X = (t: number) => M.l + (t / tMax) * (CW - M.l - M.r);
    const Y = (v: number) => CH - M.b - (v / 105) * (CH - M.t - M.b);

    c.clearRect(0, 0, CW, CH);
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, CW, CH);

    // lưới + trục
    c.strokeStyle = 'rgba(255,255,255,0.07)'; c.fillStyle = 'rgba(255,255,255,0.55)';
    c.font = '10px TiziaIcon,system-ui'; c.textAlign = 'right'; c.lineWidth = 1;
    for (let v = 0; v <= 100; v += 20) {
      c.beginPath(); c.moveTo(M.l, Y(v)); c.lineTo(CW - M.r, Y(v)); c.stroke();
      c.fillText(String(v), M.l - 6, Y(v) + 3);
    }
    c.textAlign = 'center';
    for (const t of p.timePoints) c.fillText(String(t), X(t), CH - M.b + 15);
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.font = '11px TiziaIcon,system-ui';
    c.fillText('Thời gian (phút)', (M.l + CW - M.r) / 2, CH - 8);
    c.save(); c.translate(14, (M.t + CH - M.b) / 2); c.rotate(-Math.PI / 2);
    c.fillText('% hoạt chất hoà tan', 0, 0); c.restore();

    // mốc Q tại thời điểm quy định
    c.strokeStyle = 'rgba(52,211,153,0.75)'; c.setLineDash([6, 4]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(M.l, Y(p.q)); c.lineTo(CW - M.r, Y(p.q)); c.stroke();
    c.beginPath(); c.moveTo(X(p.qTime), M.t); c.lineTo(X(p.qTime), CH - M.b); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#34d399'; c.textAlign = 'left'; c.font = '10.5px TiziaIcon,system-ui';
    c.fillText(`Q = ${p.q}% tại ${p.qTime} phút`, M.l + 8, Y(p.q) - 6);

    // hồ sơ thuốc đối chiếu
    c.strokeStyle = 'rgba(148,163,184,0.85)'; c.lineWidth = 2; c.setLineDash([4, 3]);
    c.beginPath();
    p.reference.forEach((r, i) => (i ? c.lineTo(X(r.t), Y(r.pct)) : c.moveTo(X(r.t), Y(r.pct))));
    c.stroke(); c.setLineDash([]);

    if (vesselCount) {
      // từng cốc (mờ)
      c.strokeStyle = 'rgba(14,165,233,0.25)'; c.lineWidth = 1;
      for (const row of data.perVessel) {
        c.beginPath();
        row.forEach((v, i) => (i ? c.lineTo(X(p.timePoints[i]), Y(v)) : c.moveTo(X(p.timePoints[0]), Y(v))));
        c.stroke();
      }
      // trung bình
      c.strokeStyle = '#38bdf8'; c.lineWidth = 2.6;
      c.beginPath();
      data.profile.forEach((r, i) => (i ? c.lineTo(X(r.t), Y(r.pct)) : c.moveTo(X(r.t), Y(r.pct))));
      c.stroke();
      c.fillStyle = '#38bdf8';
      for (const r of data.profile) { c.beginPath(); c.arc(X(r.t), Y(r.pct), 3.2, 0, 7); c.fill(); }
    } else {
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.textAlign = 'center'; c.font = '12.5px TiziaIcon,system-ui';
      c.fillText('Lắp điều kiện rồi bấm “Chạy 6 cốc” để lấy số liệu', CW / 2, CH / 2);
    }

    // chú giải — đặt dưới trục, nền mờ để không đè lên đường cong
    const lx = M.l + 6, ly = CH - M.b - 30;
    c.fillStyle = 'rgba(2,6,23,0.78)';
    c.fillRect(lx - 4, ly - 12, 168, 32);
    c.textAlign = 'left'; c.font = '10.5px TiziaIcon,system-ui';
    c.fillStyle = 'rgba(148,163,184,0.95)'; c.fillText('– – thuốc đối chiếu', lx, ly);
    c.fillStyle = '#38bdf8'; c.fillText('—— mẫu thử (trung bình)', lx, ly + 15);
  }, [p, data, vesselCount]);

  // ── nộp kết luận ─────────────────────────────────────────
  const answer = (studentSaysPass: boolean) => {
    if (!verdict) return;
    const truth = verdict.pass === true;
    const settled = verdict.pass !== null || verdict.stage === 3;
    if (!settled) { say('Chưa kết luận được ở giai đoạn này — thử thêm cốc đã.'); return; }
    const right = studentSaysPass === truth;
    const condOk = dev.length === 0;
    const score = right ? (condOk ? 100 : 70) : 0;
    setAnswered({
      right,
      text: right
        ? condOk
          ? '✅ Kết luận đúng và điều kiện thử đúng chuyên luận.'
          : '🟡 Kết luận đúng với số liệu thu được, nhưng điều kiện thử lệch chuyên luận nên kết quả KHÔNG dùng để đánh giá chất lượng lô được.'
        : `❌ Chưa đúng. ${verdict.reason}`,
    });
    submitAttempt({
      version: 'do-hoa-tan',
      score,
      correct: right ? 1 : 0,
      total: 1,
      details: { product: p.id, cond, vessels: vesselCount, mean: round(st.mean, 1), deviations: dev },
    });
    if (right) markSpaceDone('do-hoa-tan');
  };

  const statusTone = !verdict ? 'neutral' : verdict.pass === true ? 'ok' : verdict.pass === false ? 'bad' : 'warn';
  const statusText = !verdict
    ? 'Chưa chạy'
    : verdict.pass === true
      ? `Đạt ở giai đoạn ${verdict.stage}`
      : verdict.pass === false
        ? 'Không đạt'
        : `Giai đoạn ${verdict.stage}: chưa kết luận`;

  return (
    <SimShell trai={[2]}
      accent="#0ea5e9"
      backHref="/space?b=lab_qc&domain=pharmacy"
      backLabel="PTN Kiểm nghiệm"
      title="🧫 Thử độ hoà tan"
      status={{ text: statusText, tone: statusTone }}
      toast={toast}
      hint={
        <>
          🎯 <b>Việc của bạn:</b> lắp phép thử đúng chuyên luận, chạy đủ số cốc, đọc số liệu rồi kết luận lô
          thuốc đạt hay không đạt. Đổi sai môi trường hay tốc độ quay thì số liệu vẫn ra — nhưng kết quả đó
          không dùng được để đánh giá chất lượng. Sau đó so hồ sơ hoà tan với thuốc đối chiếu bằng hệ số f2.
        </>
      }
      source={
        <>
          <b>Căn cứ:</b> cách xét ba giai đoạn chấp nhận theo chuyên luận chung về phép thử độ hoà tan; công thức
          hệ số giống nhau f2 và điều kiện áp dụng (12 đơn vị mỗi hồ sơ, chỉ lấy một điểm sau khi cả hai vượt 85%,
          độ lệch chuẩn tương đối không quá 20% ở điểm đầu và 10% ở các điểm sau) theo hướng dẫn về thử hoà tan
          thuốc rắn dùng đường uống giải phóng ngay. Chỉ tiêu của từng chế phẩm trích từ bản chuyên luận tham khảo,
          tra ngày 22/12/2026 — xem ghi chú “Chỉ tiêu & nguồn” ngay trong bài.{' '}
          <b>Đây là mô phỏng dạy học:</b> số liệu do máy sinh theo mô hình Weibull, không phải số đo thật; trước khi
          thử mẫu thật phải tra chuyên luận trong dược điển đang hiệu lực.
        </>
      }
    >
      <SimPanel title="1 · Chế phẩm đem thử">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {products.map((x) => (
            <SimButton key={x.id} primary={x.id === pid} onClick={() => pickProduct(x.id)}>
              {x.name}
            </SimButton>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 13, lineHeight: 1.65, opacity: 0.88 }}>
          <b>{p.form}</b> · hàm lượng {p.dose} mg · {p.bcs}
          {p.note ? <><br />💡 {p.note}</> : null}
        </p>
      </SimPanel>

      <SimPanel title="2 · Lắp phép thử">
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))' }}>
          <div>
            <div style={{ fontSize: 12.5, opacity: 0.85, marginBottom: 6 }}>Thiết bị</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <SimButton primary={cond.apparatus === 1} onClick={() => setCond({ ...cond, apparatus: 1 })}>① Giỏ quay</SimButton>
              <SimButton primary={cond.apparatus === 2} onClick={() => setCond({ ...cond, apparatus: 2 })}>② Cánh khuấy</SimButton>
            </div>
          </div>
          <SimRange label="Tốc độ quay" unit="vòng/phút" min={25} max={150} step={25} value={cond.rpm}
            onChange={(v) => setCond({ ...cond, rpm: v })} note="Quay nhanh hơn thì hoà tan nhanh hơn — nhưng phải theo chuyên luận." />
          <SimRange label="Thể tích môi trường" unit="mL" min={250} max={1000} step={50} value={cond.volume}
            onChange={(v) => setCond({ ...cond, volume: v })} note="Thể tích nhỏ so với liều thì thuốc khó tan hết." />
          <SimRange label="Nhiệt độ" unit="°C" min={35} max={39} step={0.5} value={cond.temp}
            onChange={(v) => setCond({ ...cond, temp: v })} note="Chuyên luận yêu cầu 37 ± 0,5 °C." />
          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: 12.5, opacity: 0.85, marginBottom: 6 }}>Môi trường hoà tan</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {MEDIA.map((m) => (
                <SimButton key={m.id} primary={cond.medium === m.id} onClick={() => setCond({ ...cond, medium: m.id })}>
                  {m.short}
                </SimButton>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <SimButton primary onClick={() => { setVesselCount(6); setAnswered(null); }}>▶ Chạy 6 cốc (giai đoạn 1)</SimButton>
          <SimButton disabled={vesselCount !== 6} onClick={() => { setVesselCount(12); setAnswered(null); }}>+ 6 cốc (giai đoạn 2)</SimButton>
          <SimButton disabled={vesselCount !== 12} onClick={() => { setVesselCount(24); setAnswered(null); }}>+ 12 cốc (giai đoạn 3)</SimButton>
          <SimButton disabled={!vesselCount} onClick={() => { setVesselCount(0); setAnswered(null); }}>Làm lại</SimButton>
        </div>

        {dev.length > 0 ? (
          <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#fbbf24', lineHeight: 1.6 }}>
            ⚠️ Lệch chuyên luận ở: {dev.join('; ')}. Số liệu vẫn chạy để bạn thấy hậu quả, nhưng kết quả này không
            dùng để kết luận chất lượng lô.
          </p>
        ) : (
          <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#34d399' }}>✓ Điều kiện đang khớp chuyên luận của chế phẩm.</p>
        )}
      </SimPanel>

      <SimPanel
        title="3 · Hồ sơ hoà tan"
        actions={
          <div style={{ display: 'flex', gap: 6 }}>
            <SimButton primary={tab === 'test'} onClick={() => setTab('test')}>Phép thử</SimButton>
            <SimButton primary={tab === 'f2'} onClick={() => setTab('f2')}>So sánh f2</SimButton>
          </div>
        }
      >
        <canvas ref={cvRef} width={CW} height={CH}
          style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 12, border: '1px solid rgba(255,255,255,.1)' }} />

        {tab === 'test' ? (
          <>
            {vesselCount ? (
              <div style={{ marginTop: 14 }}>
                <SimReadout
                  cells={[
                    { label: 'số cốc', value: vesselCount },
                    { label: `TB tại ${p.qTime} phút`, value: fmt(st.mean, 1) + '%', tone: st.mean >= p.q ? 'ok' : 'bad' },
                    { label: 'thấp nhất', value: fmt(st.min, 1) + '%', tone: st.min >= p.q - 15 ? 'neutral' : 'bad' },
                    { label: 'cao nhất', value: fmt(st.max, 1) + '%' },
                    { label: 'độ lệch tương đối', value: fmt(st.rsd, 1) + '%', tone: st.rsd <= 10 ? 'ok' : st.rsd <= 20 ? 'warn' : 'bad' },
                  ]}
                />
                <div style={{ overflowX: 'auto', marginTop: 12 }}>
                  <table style={{ borderCollapse: 'collapse', fontSize: 12.5, minWidth: 420, width: '100%' }}>
                    <thead>
                      <tr>
                        <th style={th}>Cốc</th>
                        {p.timePoints.map((t) => <th key={t} style={th}>{t}′</th>)}
                        <th style={th}>Kết luận viên</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.perVessel.map((row, i) => {
                        const v = data.atQ[i];
                        const bad = v < p.q - 15;
                        return (
                          <tr key={i}>
                            <td style={td}>#{i + 1}</td>
                            {row.map((x, j) => <td key={j} style={{ ...td, opacity: p.timePoints[j] === p.qTime ? 1 : 0.65, fontWeight: p.timePoints[j] === p.qTime ? 700 : 400 }}>{fmt(x, 1)}</td>)}
                            <td style={{ ...td, color: bad ? '#f87171' : v >= p.q + 5 ? '#34d399' : '#fbbf24' }}>
                              {bad ? `< Q−15%` : v >= p.q + 5 ? `≥ Q+5%` : 'trong khoảng'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <p style={{ margin: '12px 0 0', fontSize: 13, lineHeight: 1.7 }}>
                  <b>Giai đoạn {verdict?.stage}:</b> {verdict?.reason}
                </p>
                {data.acidRelease != null ? (
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.7, opacity: 0.9 }}>
                    🧪 <b>Giai đoạn acid</b> (viên bao tan trong ruột): sau {p.acidHours} giờ trong acid hydrocloric 0,1 N,
                    viên giải phóng {fmt(data.acidRelease, 1)}% — giới hạn không quá {p.acidLimit}% →{' '}
                    {data.acidRelease <= (p.acidLimit || 10) ? 'đạt, màng bao còn nguyên.' : 'KHÔNG đạt, màng bao đã hỏng.'}
                  </p>
                ) : null}

                <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, opacity: 0.9 }}>Kết luận của bạn về lô này:</span>
                  <SimButton primary onClick={() => answer(true)}>Đạt</SimButton>
                  <SimButton onClick={() => answer(false)}>Không đạt</SimButton>
                </div>
                {answered ? (
                  <p style={{ margin: '10px 0 0', fontSize: 13, lineHeight: 1.7, color: answered.right ? '#34d399' : '#f87171' }}>
                    {answered.text}
                  </p>
                ) : null}
              </div>
            ) : (
              <p style={{ margin: '12px 0 0', fontSize: 13, opacity: 0.8 }}>
                Chưa có số liệu. Lắp điều kiện ở bước 2 rồi bấm “Chạy 6 cốc”.
              </p>
            )}
          </>
        ) : (
          <div style={{ marginTop: 14 }}>
            <SimReadout
              cells={[
                { label: 'hệ số f2', value: f2.f2 == null ? '—' : fmt(f2.f2, 1), tone: f2.f2 == null ? 'neutral' : f2.f2 >= 50 ? 'ok' : 'bad' },
                { label: 'số điểm dùng', value: f2.used.length || '—' },
                { label: 'độ lệch tương đối', value: vesselCount ? fmt(st.rsd, 1) + '%' : '—', tone: st.rsd <= 20 ? 'ok' : 'bad' },
              ]}
            />
            <p style={{ margin: '12px 0 0', fontSize: 13, lineHeight: 1.75 }}>
              {f2.note}
              {f2.f2 != null ? (
                <>
                  <br />
                  {f2.f2 >= 50
                    ? '✅ f2 ≥ 50 → hai hồ sơ hoà tan được coi là giống nhau.'
                    : '❌ f2 < 50 → hai hồ sơ khác nhau; mẫu thử giải phóng lệch so với thuốc đối chiếu.'}
                  <br />
                  <span style={{ opacity: 0.78 }}>
                    Lưu ý điều kiện áp dụng: mỗi hồ sơ lấy trung bình 12 đơn vị; độ lệch chuẩn tương đối không quá
                    20% ở điểm lấy mẫu đầu và không quá 10% ở các điểm sau. Khi cả hai chế phẩm đã giải phóng trên
                    85% trong 15 phút ở cả ba môi trường thì không cần tính f2.
                  </span>
                </>
              ) : null}
            </p>
          </div>
        )}
      </SimPanel>

      <SimPanel gon title="Chỉ tiêu & nguồn của chế phẩm đang chọn">
        <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.75, opacity: 0.88 }}>
          Chuyên luận: thiết bị {p.apparatus === 1 ? '① giỏ quay' : '② cánh khuấy'}, {p.rpm} vòng/phút,{' '}
          {p.volume} mL {mediumOf(p.medium).label}, 37 ± 0,5 °C; <b>Q = {p.q}%</b> tại <b>{p.qTime} phút</b>.
          {p.verified ? <><br />📌 {p.verified}</> : null}
        </p>
      </SimPanel>
    </SimShell>
  );
}

const th: CSSProperties = {
  padding: '6px 8px', textAlign: 'left', fontWeight: 700,
  borderBottom: '1px solid rgba(255,255,255,.18)', whiteSpace: 'nowrap', opacity: 0.85,
};
const td: CSSProperties = {
  padding: '5px 8px', borderBottom: '1px solid rgba(255,255,255,.07)',
  fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
};
