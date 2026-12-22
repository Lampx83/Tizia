'use client';

// ─────────────────────────────────────────────────────────────────────────
// Ca trực dây chuyền lạnh của điểm tiêm chủng / nhà thuốc.
//
// Bốn việc trong một ca: xếp vắc xin đúng vị trí trong tủ lạnh chuyên dụng,
// xử trí sự cố nhiệt độ theo biểu đồ, đọc chỉ thị nhiệt độ lọ (VVM) để quyết
// định dùng hay bỏ, và làm thử nghiệm lắc để phát hiện vắc xin hấp phụ nhôm đã
// bị đông băng.
//
// Nội dung (hồ sơ vắc xin, sự cố, mốc VVM, ca thử nghiệm lắc) nằm ở DB —
// collection `pharm-day-chuyen-lanh`, nguồn gốc ở
// public/js/scenarios/_data/pharm-day-chuyen-lanh.js. Trang chỉ giữ bộ dự phòng
// tối thiểu để còn chạy khi DB chưa seed.
// ─────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, submitAttempt, markSpaceDone, fmt } from '@/lib/sim';
import s from './day-chuyen-lanh.module.css';

const COLLECTION = 'pharm-day-chuyen-lanh';
const ALIAS = 'day-chuyen-lanh';
const ACCENT = '#0891b2';
const MIN_C = 2, MAX_C = 8;

type Lot = {
  id: string; name: string; short: string; form: string; adjuvant: string;
  freezeSensitive: boolean; shakeTestable: boolean; zoneOk: string[]; why: string; source: string;
};
type Zone = { id: string; label: string; hint: string; accepts: string };
type Opt = { id: string; text: string; ok: boolean; why: string };
type Incident = { id: string; title: string; brief: string; temps: number[]; options: Opt[]; source: string };
type VvmStage = { id: string; stage: number; inner: number; label: string; use: boolean; verdict: string; why: string };
type ShakeOpt = { id: string; text: string; why: string };
type ShakeCase = {
  id: string; vaccine: string; adsorbed: boolean; frozenSolid: boolean; scene: string;
  settle: { suspect: 'cham' | 'nhanh'; control: 'cham' | 'nhanh' } | null;
  answerId: string; options: ShakeOpt[];
};

const ZONES: Zone[] = [
  { id: 'ngan-tren', label: 'Ngăn trên (sát giàn lạnh)', hint: 'Lạnh nhất, dễ xuống dưới 0 °C.', accepts: 'Vắc xin đông khô và vắc xin bại liệt uống.' },
  { id: 'ngan-giua', label: 'Ngăn giữa', hint: 'Nhiệt độ ổn định nhất trong tủ.', accepts: 'Vắc xin nhạy đông băng và vắc xin bại liệt tiêm.' },
  { id: 'ngan-duoi', label: 'Ngăn dưới', hint: 'Mát, xa giàn lạnh.', accepts: 'Dung môi pha vắc xin đông khô.' },
  { id: 'sat-thanh', label: 'Sát thành tủ hoặc sát đáy', hint: 'Chạm bề mặt lạnh — dễ gây đông băng.', accepts: 'Không để vắc xin ở đây.' },
  { id: 'canh-cua', label: 'Kệ cánh cửa', hint: 'Ấm nhất, dao động nhiều mỗi lần mở cửa.', accepts: 'Chỉ để chai nước giữ ổn định nhiệt.' },
];

// ── bộ dự phòng tối thiểu ───────────────────────────────────────────────
const FB_LOTS: Lot[] = [
  { id: 'vgb', name: 'Viêm gan B (đơn giá)', short: 'VGB', form: 'Dung dịch', adjuvant: 'Có tá chất nhôm', freezeSensitive: true, shakeTestable: true, zoneOk: ['ngan-giua'], why: 'Vắc xin có tá chất muối nhôm được mặc định là hỏng khi bị đông băng. Phải để xa ngăn đá, tấm làm lạnh và thành hoặc đáy tủ.', source: 'WHO IIP Module 2; bảng ổn định vắc xin của PATH' },
  { id: 'dpt-vgb-hib', name: 'Bạch hầu – ho gà – uốn ván – viêm gan B – Hib (5 trong 1)', short: 'DPT–VGB–Hib', form: 'Dung dịch', adjuvant: 'Có tá chất nhôm', freezeSensitive: true, shakeTestable: true, zoneOk: ['ngan-giua'], why: 'WHO nêu đích danh vắc xin 5 thành phần là loại nhạy đông băng.', source: 'WHO IIP Module 2' },
  { id: 'bcg', name: 'BCG (đông khô)', short: 'BCG', form: 'Bột đông khô', adjuvant: 'Không', freezeSensitive: false, shakeTestable: false, zoneOk: ['ngan-tren'], why: 'Vắc xin đông khô được mặc định là không hỏng vì đông băng nên xếp được ở ngăn lạnh nhất.', source: 'Bảng ổn định vắc xin của PATH; WHO IIP Module 2' },
  { id: 'dung-moi', name: 'Dung môi pha vắc xin đông khô', short: 'Dung môi', form: 'Ống dung dịch', adjuvant: 'Không', freezeSensitive: true, shakeTestable: false, zoneOk: ['ngan-duoi'], why: 'Dung môi xếp ngăn dưới, không được để đông băng, và phải làm lạnh về cùng nhiệt độ với vắc xin trước khi pha.', source: 'WHO IIP Module 2' },
  { id: 'chai-nuoc', name: 'Chai nước giữ ổn định nhiệt', short: 'Chai nước', form: 'Chai nước đầy', adjuvant: 'Không', freezeSensitive: false, shakeTestable: false, zoneOk: ['canh-cua'], why: 'Chai nước là vật đệm nhiệt đặt ở kệ cánh cửa — nơi không bao giờ được để vắc xin.', source: 'WHO IIP Module 2' },
];

const FB_INCIDENTS: Incident[] = [
  {
    id: 'mat-dien',
    title: 'Mất điện ban đêm',
    brief: 'Mất điện lúc khoảng 1 giờ sáng, 6 giờ sáng nhiệt kế chỉ 12 °C. Chưa ai mở cửa tủ.',
    temps: [5, 5.1, 6.2, 7.5, 8.8, 10.1, 12, 11.4, 9, 7.2, 6, 5.4, 5.1, 5, 5, 5.1, 5, 4.9, 5, 5.1, 5, 5, 4.9, 5, 5],
    options: [
      { id: 'a', text: 'Chuyển ngay vắc xin sang hòm lạnh hoặc phích vắc xin có bình tích lạnh đã làm dịu', ok: true, why: 'Ưu tiên số một khi mất điện là đưa vắc xin sang thiết bị giữ lạnh.' },
      { id: 'b', text: 'Vặn núm chỉnh tủ sang mức lạnh nhất để bù lại thời gian mất điện', ok: false, why: 'Không chỉnh sang lạnh hơn ngay sau khi mất điện: tủ dễ quá lạnh và làm đông vắc xin nhạy đông băng.' },
      { id: 'c', text: 'Đọc chỉ thị nhiệt độ lọ (VVM) của từng lọ trước khi dùng lại', ok: true, why: 'VVM phản ánh tích luỹ nhiệt — đúng loại sự cố này.' },
      { id: 'd', text: 'Ghi sự cố vào bảng theo dõi nhiệt độ và báo người phụ trách', ok: true, why: 'Ghi chép và báo cáo là một phần bắt buộc của quy trình.' },
      { id: 'e', text: 'Mở cửa tủ kiểm tra từng lọ vài phút một lần cho yên tâm', ok: false, why: 'Mỗi lần mở cửa làm mất thêm lạnh.' },
    ],
    source: 'WHO IIP Module 2 — xử trí mất điện và sự cố nhiệt độ',
  },
  {
    id: 'hong-dieu-nhiet',
    title: 'Hỏng bộ điều nhiệt, tủ quá lạnh',
    brief: 'Nhiệt độ xuống −1,5 °C suốt đêm. Chỉ thị đông băng đã chuyển trạng thái. Một lọ uốn ván đã đông cứng thành đá.',
    temps: [4.6, 3.8, 2.9, 1.8, 0.9, 0.1, -0.6, -1.1, -1.5, -1.4, -1.2, -0.8, 0.4, 1.9, 3.1, 4, 4.6, 5, 5.1, 5, 4.9, 5, 5, 5.1, 5],
    options: [
      { id: 'a', text: 'Vặn núm chỉnh tủ sang số thấp hơn (ấm hơn) rồi theo dõi lại', ok: true, why: 'Dưới +2 °C thì chỉnh sang mức ấm hơn, đo lại khoảng 15 phút một lần cho tới khi ổn định.' },
      { id: 'b', text: 'Làm thử nghiệm lắc cho các vắc xin có tá chất nhôm trong tủ', ok: true, why: 'Đúng chỉ định: chỉ thị đông băng đã chuyển và nhật ký ghi nhiệt độ dưới +2 °C.' },
      { id: 'c', text: 'Bỏ ngay lọ đã đông cứng thành đá, không cần làm thử nghiệm lắc', ok: true, why: 'Lọ đông cứng hoàn toàn thì bỏ luôn.' },
      { id: 'd', text: 'Đọc VVM để xác định vắc xin có bị đông băng hay không', ok: false, why: 'VVM chỉ phản ánh tích luỹ NHIỆT, không phát hiện được đông băng.' },
      { id: 'e', text: 'Vì nhìn bề ngoài lọ vẫn bình thường nên cứ dùng tiếp', ok: false, why: 'Vắc xin có thể đã hỏng do đông băng mà nhìn vẫn như thường.' },
    ],
    source: 'WHO IIP Module 2 — nhiệt độ quá thấp, chỉ thị đông băng và thử nghiệm lắc',
  },
];

const FB_VVM: VvmStage[] = [
  { id: 'vvm-1', stage: 1, inner: 0.08, label: 'Ô vuông nhạt hơn vòng tròn rõ rệt', use: true, verdict: 'Dùng được', why: 'Mới ở gần điểm bắt đầu. Dùng được nếu còn hạn dùng.' },
  { id: 'vvm-2', stage: 2, inner: 0.38, label: 'Ô vuông đã sẫm lại nhưng vẫn nhạt hơn vòng tròn', use: true, verdict: 'Dùng được, ưu tiên dùng trước', why: 'Chưa tới điểm loại bỏ nên vẫn dùng được, nhưng nên đưa ra dùng trước.' },
  { id: 'vvm-3', stage: 3, inner: 0.72, label: 'Ô vuông cùng màu với vòng tròn', use: false, verdict: 'KHÔNG dùng — đã tới điểm loại bỏ', why: 'Ô vuông bằng màu vòng tròn là đã đạt điểm loại bỏ, phải bỏ dù còn hạn dùng in trên nhãn.' },
  { id: 'vvm-4', stage: 4, inner: 0.95, label: 'Ô vuông sẫm hơn vòng tròn', use: false, verdict: 'KHÔNG dùng — đã vượt điểm loại bỏ', why: 'Đã vượt quá điểm loại bỏ.' },
];

const FB_SHAKE: ShakeCase[] = [
  {
    id: 'shake-1', vaccine: 'DPT–VGB–Hib', adsorbed: true, frozenSolid: false,
    scene: 'Chỉ thị đông băng đã chuyển trạng thái. Lọ nghi ngờ lắng cặn CHẬM hơn hẳn lọ đối chứng đã làm đông.',
    settle: { suspect: 'cham', control: 'nhanh' }, answerId: 'dung',
    options: [
      { id: 'dung', text: 'Chưa bị đông băng — dùng được', why: 'Lắng chậm hơn rõ rệt so với lọ đối chứng nghĩa là tá chất nhôm chưa bị vón.' },
      { id: 'bo', text: 'Đã hỏng — bỏ', why: 'Chưa đúng. Lắng chậm hơn là dấu hiệu TỐT.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc cho loại này', why: 'Không đúng — đây là vắc xin hấp phụ nhôm.' },
    ],
  },
  {
    id: 'shake-2', vaccine: 'Viêm gan B', adsorbed: true, frozenSolid: false,
    scene: 'Nhật ký tủ ghi nhiệt độ xuống −1 °C qua đêm. Lọ nghi ngờ lắng nhanh ngang lọ đối chứng, có cặn lợn cợn như vảy.',
    settle: { suspect: 'nhanh', control: 'nhanh' }, answerId: 'bo',
    options: [
      { id: 'dung', text: 'Chưa bị đông băng — dùng được', why: 'Không đúng. Lắng ngang lọ đối chứng là dấu hiệu đã bị đông băng.' },
      { id: 'bo', text: 'Nhiều khả năng đã bị đông băng — bỏ và báo cáo', why: 'Kết quả thử nghiệm phải được báo lên tuyến trên hoặc đơn vị cung ứng để quyết định cuối cùng.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc cho loại này', why: 'Không đúng — viêm gan B là vắc xin hấp phụ nhôm.' },
    ],
  },
];

export default function DayChuyenLanhPage() {
  const [lots, setLots] = useState<Lot[]>(FB_LOTS);
  const [incidents, setIncidents] = useState<Incident[]>(FB_INCIDENTS);
  const [vvm, setVvm] = useState<VvmStage[]>(FB_VVM);
  const [shake, setShake] = useState<ShakeCase[]>(FB_SHAKE);
  const [fromDb, setFromDb] = useState(false);

  const [pickLot, setPickLot] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [incIdx, setIncIdx] = useState(0);
  const [incTicks, setIncTicks] = useState<Record<string, string[]>>({});
  const [vvmAns, setVvmAns] = useState<Record<string, boolean>>({});
  const [shakeIdx, setShakeIdx] = useState(0);
  const [shakeAns, setShakeAns] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);
  const [score, setScore] = useState(0);
  const [toast, say] = useSimToast();

  // Cả bốn nhóm nội dung nằm chung một collection, phân biệt bằng trường `kind`.
  // Nhóm nào DB chưa có thì giữ nguyên bộ dự phòng của nhóm đó.
  useEffect(() => {
    let alive = true;
    fetchContent<{ kind?: string }>(COLLECTION).then((items) => {
      if (!alive || !items.length) return;
      const pick = <T,>(kind: string) => items.filter((x) => x.kind === kind) as unknown as T[];
      const nLots = pick<Lot>('lot');
      const nInc = pick<Incident>('incident');
      const nVvm = pick<VvmStage>('vvm');
      const nShake = pick<ShakeCase>('shake');
      if (nLots.length) setLots(nLots);
      if (nInc.length) setIncidents(nInc);
      if (nVvm.length) setVvm(nVvm);
      if (nShake.length) setShake(nShake);
      if (nLots.length || nInc.length || nVvm.length || nShake.length) setFromDb(true);
    });
    return () => { alive = false; };
  }, []);

  const inc = incidents[Math.min(incIdx, incidents.length - 1)];
  const sc = shake[Math.min(shakeIdx, shake.length - 1)];

  const place = useCallback((zoneId: string) => {
    if (!pickLot) { say('Chọn một lọ vắc xin ở trên trước đã.'); return; }
    setPlaced((cur) => ({ ...cur, [pickLot]: zoneId }));
    setPickLot(null);
  }, [pickLot, say]);

  const toggleInc = (optId: string) =>
    setIncTicks((cur) => {
      const list = cur[inc.id] || [];
      return { ...cur, [inc.id]: list.includes(optId) ? list.filter((x) => x !== optId) : [...list, optId] };
    });

  // ── chấm cả ca trực ─────────────────────────────────────────────────
  const tally = useMemo(() => {
    const p1ok = lots.filter((l) => placed[l.id] && l.zoneOk.includes(placed[l.id])).length;
    const p1total = lots.length;

    let p2ok = 0, p2total = 0;
    for (const it of incidents) {
      const ticks = incTicks[it.id] || [];
      for (const o of it.options) {
        p2total += 1;
        if (o.ok === ticks.includes(o.id)) p2ok += 1;
      }
    }

    const p3ok = vvm.filter((v) => vvmAns[v.id] !== undefined && vvmAns[v.id] === v.use).length;
    const p3total = vvm.length;

    const p4ok = shake.filter((c) => shakeAns[c.id] === c.answerId).length;
    const p4total = shake.length;

    const correct = p1ok + p2ok + p3ok + p4ok;
    const total = p1total + p2total + p3total + p4total;
    return { p1ok, p1total, p2ok, p2total, p3ok, p3total, p4ok, p4total, correct, total };
  }, [lots, placed, incidents, incTicks, vvm, vvmAns, shake, shakeAns]);

  const onGrade = useCallback(() => {
    const sc2 = tally.total ? Math.round((tally.correct / tally.total) * 100) : 0;
    setScore(sc2);
    setGraded(true);
    submitAttempt({
      version: ALIAS,
      score: sc2,
      correct: tally.correct,
      total: tally.total,
      details: {
        placements: placed,
        incidentTicks: incTicks,
        vvm: vvmAns,
        shake: shakeAns,
        breakdown: {
          xepTu: `${tally.p1ok}/${tally.p1total}`,
          suCo: `${tally.p2ok}/${tally.p2total}`,
          vvm: `${tally.p3ok}/${tally.p3total}`,
          thuLac: `${tally.p4ok}/${tally.p4total}`,
        },
      },
    });
    markSpaceDone(ALIAS);
    say(sc2 === 100 ? '🎯 Ca trực sạch: không lọ nào xếp sai, không quyết định nào sai.' : `Đạt ${sc2}/100 — xem phần giải thích ở từng mục.`);
  }, [tally, placed, incTicks, vvmAns, shakeAns, say]);

  const reset = () => {
    setPlaced({}); setPickLot(null); setIncTicks({}); setVvmAns({}); setShakeAns({});
    setGraded(false); setScore(0);
  };

  const statusTone: Tone = graded ? (score >= 80 ? 'ok' : score >= 50 ? 'warn' : 'bad') : 'neutral';

  return (
    <SimShell trai={[0, 1]}
      accent={ACCENT}
      backHref="/space?b=gpp&domain=pharmacy"
      backLabel="Nhà thuốc GPP"
      title="🧊 Bảo quản vắc xin và dây chuyền lạnh"
      status={{ text: graded ? `${score}/100` : 'Đang trực', tone: statusTone }}
      toast={toast}
      hint={
        <>
          🎯 <b>Ca trực của bạn có bốn việc:</b> xếp vắc xin đúng vị trí trong tủ, xử trí sự cố nhiệt độ,
          đọc chỉ thị nhiệt độ lọ (VVM) để quyết định dùng hay bỏ, và làm thử nghiệm lắc với vắc xin hấp
          phụ nhôm. Làm xong cả bốn rồi bấm <b>Nộp kết quả ca trực</b>.
        </>
      }
      source={
        <>
          <b>Căn cứ chuyên môn:</b> WHO — <i>Immunization in Practice, Module 2: the vaccine cold chain</i>{' '}
          (bảo quản +2 đến +8 °C, ghi nhiệt độ ít nhất 2 lần/ngày, sắp xếp trong tủ, làm dịu bình tích
          lạnh, xử trí sự cố); WHO PQS E006/IN05 — <i>Vaccine Vial Monitor</i> (điểm bắt đầu và điểm loại
          bỏ); PAHO <i>How to perform the Shake Test</i> (JA2010-04) và nghiên cứu thẩm định thử nghiệm lắc
          trên <i>Bulletin of the WHO</i> 2010; bảng ổn định vắc xin của PATH (vắc xin có tá chất nhôm mặc
          định là hỏng khi đông băng, vắc xin đông khô mặc định là không).{' '}
          <b>Lưu ý về VVM:</b> WHO chỉ định nghĩa hai mốc — điểm bắt đầu và điểm loại bỏ; màu đổi liên tục
          nên cách chia &quot;4 giai đoạn&quot; ở đây là quy ước của tài liệu tập huấn cho dễ dạy, còn quy
          tắc quyết định thì đúng nguyên văn.{' '}
          <b>Việt Nam:</b> Thông tư 13/2026/TT-BYT về hoạt động tiêm chủng (ban hành 16/5/2026, hiệu lực
          01/7/2026) thay Thông tư 34/2018/TT-BYT — số điều, khoản cụ thể về bảo quản trong văn bản mới{' '}
          <b>chưa đối chiếu được</b> với bản gốc, khi dạy chính thức phải tra lại Công báo.{' '}
          Đây là <b>mô phỏng dạy học</b>, không thay thế tờ hướng dẫn sử dụng của từng vắc xin và quy trình
          của cơ sở tiêm chủng.
          {!fromDb && ' · Đang chạy bộ dữ liệu dự phòng trong trang (chưa nạp được nội dung từ máy chủ).'}
        </>
      }
    >
      {/* ── 1. Xếp tủ ─────────────────────────────────────────────── */}
      <SimPanel title={`1 · Xếp vắc xin vào tủ lạnh chuyên dụng${graded ? ` — ${tally.p1ok}/${tally.p1total}` : ''}`}>
        <p className={s.note} style={{ marginTop: 0 }}>
          Bảo quản ở <b>+2 đến +8 °C</b>; đặt núm chỉnh tủ vào thời điểm lạnh nhất trong ngày, khoảng +2
          đến +4 °C; ghi nhiệt độ ít nhất 2 lần mỗi ngày, cả 7 ngày trong tuần. Chọn một lọ rồi bấm vào
          vùng muốn đặt.
        </p>
        <div className={s.lots} style={{ marginTop: 11 }}>
          {lots.map((l) => (
            <button
              key={l.id}
              type="button"
              className={s.lot}
              data-on={pickLot === l.id ? '1' : '0'}
              data-placed={placed[l.id] ? '1' : '0'}
              onClick={() => setPickLot(l.id)}
            >
              {l.short}
              <span className={s.lotSub}>
                {l.form} · {l.adjuvant}
                {l.freezeSensitive ? <> · <span className={s.freeze}>nhạy đông băng</span></> : null}
              </span>
            </button>
          ))}
        </div>

        <div className={s.fridge}>
          {ZONES.map((z) => {
            const here = lots.filter((l) => placed[l.id] === z.id);
            const cls = [
              s.zone,
              z.id === 'ngan-tren' ? s.zoneTop : '',
              z.id === 'canh-cua' ? s.zoneDoor : '',
              z.id === 'sat-thanh' ? s.zoneWall : '',
            ].filter(Boolean).join(' ');
            return (
              <button key={z.id} type="button" className={cls} onClick={() => place(z.id)}>
                <span className={s.zoneHead}>{z.label}</span>
                <span className={s.zoneHint}>{z.hint}{graded ? ` — ${z.accepts}` : ''}</span>
                {here.length ? (
                  <span className={s.zoneItems}>
                    {here.map((l) => {
                      const ok = l.zoneOk.includes(z.id);
                      return (
                        <span key={l.id} className={`${s.chip} ${graded ? (ok ? s.chipOk : s.chipBad) : ''}`}>
                          {graded ? (ok ? '✓ ' : '✗ ') : ''}{l.short}
                        </span>
                      );
                    })}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {graded ? (
          <div style={{ marginTop: 11 }}>
            {lots.filter((l) => !placed[l.id] || !l.zoneOk.includes(placed[l.id])).map((l) => (
              <div key={l.id} className={s.warnBox}>
                <b>{l.short}</b> — đúng chỗ là{' '}
                <b>{l.zoneOk.map((z) => ZONES.find((x) => x.id === z)?.label).join(', ')}</b>. {l.why}
                <br /><span style={{ opacity: 0.7, fontSize: 11 }}>Nguồn: {l.source}</span>
              </div>
            ))}
            {lots.every((l) => placed[l.id] && l.zoneOk.includes(placed[l.id])) ? (
              <div className={s.okBox}>Xếp đúng toàn bộ. Nhớ thêm: không xếp quá đầy — nên chừa khoảng một
                nửa thể tích trống cho khí lưu thông, và không bao giờ để thức ăn, đồ uống trong tủ vắc xin.</div>
            ) : null}
          </div>
        ) : null}
      </SimPanel>

      {/* ── 2. Biểu đồ nhiệt độ và sự cố ──────────────────────────── */}
      <SimPanel title={`2 · Sự cố nhiệt độ${graded ? ` — ${tally.p2ok}/${tally.p2total}` : ''}`}>
        <div className={s.caseBar}>
          {incidents.map((it, i) => (
            <button
              key={it.id}
              type="button"
              className={s.caseChip}
              data-on={i === incIdx ? '1' : '0'}
              onClick={() => setIncIdx(i)}
            >
              {it.title}
            </button>
          ))}
        </div>
        <TempChart temps={inc.temps} />
        <p className={s.note}>{inc.brief}</p>
        <ul className={s.checks}>
          {inc.options.map((o) => {
            const on = (incTicks[inc.id] || []).includes(o.id);
            const right = graded && o.ok === on;
            return (
              <li key={o.id}>
                <label className={`${s.check} ${graded ? (right ? s.checkOk : s.checkBad) : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggleInc(o.id)} disabled={graded} />
                  <span>
                    {o.text}
                    {graded ? (
                      <span className={s.checkWhy}>
                        {o.ok ? '✓ Nên làm. ' : '✗ Không nên làm. '}{o.why}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className={s.note}>Nguồn: {inc.source}</p>
      </SimPanel>

      {/* ── 3. Đọc VVM ────────────────────────────────────────────── */}
      <SimPanel title={`3 · Đọc chỉ thị nhiệt độ lọ vắc xin (VVM)${graded ? ` — ${tally.p3ok}/${tally.p3total}` : ''}`}>
        <p className={s.note} style={{ marginTop: 0 }}>
          VVM là hình vuông nằm trong vòng tròn, sẫm dần theo lượng nhiệt tích luỹ.{' '}
          <b>Ô vuông còn nhạt hơn vòng tròn thì dùng được; bằng hoặc sẫm hơn thì phải loại bỏ.</b>{' '}
          VVM <b>không</b> phát hiện được việc vắc xin bị đông băng — việc đó là của chỉ thị đông băng và
          thử nghiệm lắc.
        </p>
        <div className={s.vvmGrid} style={{ marginTop: 12 }}>
          {vvm.map((v) => {
            const ans = vvmAns[v.id];
            return (
              <div key={v.id} className={s.vvmCard}>
                <VvmSvg inner={v.inner} />
                <div className={s.vvmLabel}><b>Mốc {v.stage}.</b> {v.label}</div>
                <div className={s.vvmBtns}>
                  <button
                    type="button"
                    className={s.vvmBtn}
                    data-on={ans === true ? '1' : '0'}
                    data-ok={graded && ans === true ? (v.use ? '1' : '0') : undefined}
                    onClick={() => !graded && setVvmAns((c) => ({ ...c, [v.id]: true }))}
                  >
                    Dùng được
                  </button>
                  <button
                    type="button"
                    className={s.vvmBtn}
                    data-on={ans === false ? '1' : '0'}
                    data-ok={graded && ans === false ? (!v.use ? '1' : '0') : undefined}
                    onClick={() => !graded && setVvmAns((c) => ({ ...c, [v.id]: false }))}
                  >
                    Phải loại bỏ
                  </button>
                </div>
                {graded ? (
                  <div className={s.vvmWhy}><b>{v.verdict}.</b> {v.why}</div>
                ) : null}
              </div>
            );
          })}
        </div>
      </SimPanel>

      {/* ── 4. Thử nghiệm lắc ─────────────────────────────────────── */}
      <SimPanel title={`4 · Thử nghiệm lắc (shake test)${graded ? ` — ${tally.p4ok}/${tally.p4total}` : ''}`}>
        <p className={s.note} style={{ marginTop: 0 }}>
          Chuẩn bị lọ đối chứng: cùng loại, cùng lô, cùng hãng, làm đông ít nhất 10 giờ ở −10 °C rồi để tan
          hoàn toàn, đánh dấu rõ để không tiêm nhầm. Lắc mạnh hai lọ 10–15 giây rồi đặt cạnh nhau, soi
          sáng, quan sát tối đa 30 phút.{' '}
          <b>Lọ nghi ngờ lắng chậm hơn rõ rệt thì chưa bị đông băng; lắng ngang hoặc nhanh hơn lọ đối chứng
          thì coi như đã hỏng.</b>
        </p>
        <div className={s.caseBar} style={{ marginTop: 11 }}>
          {shake.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className={s.caseChip}
              data-on={i === shakeIdx ? '1' : '0'}
              onClick={() => setShakeIdx(i)}
            >
              {c.vaccine}
            </button>
          ))}
        </div>
        {sc.settle ? (
          <ShakeCanvas suspect={sc.settle.suspect} control={sc.settle.control} />
        ) : (
          <div className={s.warnBox} style={{ marginTop: 0 }}>
            Tình huống này không có hai lọ để so lắng cặn — đọc kỹ mô tả rồi quyết định.
          </div>
        )}
        <p className={s.note}>{sc.scene}</p>
        <ul className={s.checks}>
          {sc.options.map((o) => {
            const on = shakeAns[sc.id] === o.id;
            const isRight = o.id === sc.answerId;
            return (
              <li key={o.id}>
                <label className={`${s.check} ${graded && on ? (isRight ? s.checkOk : s.checkBad) : ''}`}>
                  <input
                    type="radio"
                    name={`shake-${sc.id}`}
                    checked={on}
                    disabled={graded}
                    onChange={() => setShakeAns((c) => ({ ...c, [sc.id]: o.id }))}
                  />
                  <span>
                    {o.text}
                    {graded ? (
                      <span className={s.checkWhy}>{isRight ? '✓ Đúng. ' : '✗ '}{o.why}</span>
                    ) : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </SimPanel>

      {/* ── nộp bài ───────────────────────────────────────────────── */}
      <SimPanel title="Kết thúc ca trực">
        <SimReadout
          cells={[
            { label: 'Xếp tủ', value: `${tally.p1ok}/${tally.p1total}`, tone: 'accent' },
            { label: 'Sự cố nhiệt độ', value: `${tally.p2ok}/${tally.p2total}`, tone: 'accent' },
            { label: 'Đọc VVM', value: `${tally.p3ok}/${tally.p3total}`, tone: 'accent' },
            { label: 'Thử nghiệm lắc', value: `${tally.p4ok}/${tally.p4total}`, tone: 'accent' },
          ]}
        />
        <div className={s.btnRow}>
          <SimButton primary onClick={onGrade} disabled={graded}>Nộp kết quả ca trực</SimButton>
          <SimButton onClick={reset}>Làm lại từ đầu</SimButton>
        </div>
        {graded ? (
          <>
            <div className={s.warnBox}>
              <b>Hậu quả nếu quyết định sai theo hướng &quot;cứ dùng&quot;:</b> tiêm một liều vắc xin đã
              hỏng thì người được tiêm không có miễn dịch bảo vệ nhưng lại tưởng mình đã được bảo vệ. Lỗi
              này không gây triệu chứng gì ngay nên chỉ lộ ra khi dịch bùng phát — hoặc không bao giờ lộ
              ra. Vắc xin hấp phụ nhôm bị đông băng còn làm tăng phản ứng tại chỗ.
            </div>
            <div className={s.warnBox}>
              <b>Hậu quả nếu quyết định sai theo hướng &quot;bỏ cho chắc&quot;:</b> bỏ vắc xin còn dùng được
              làm lãng phí ngân sách và có thể gây thiếu vắc xin cho buổi tiêm — cũng là một sai sót, chỉ
              là ít nguy hiểm hơn.
            </div>
          </>
        ) : null}
      </SimPanel>
    </SimShell>
  );
}

/* ── biểu đồ nhiệt độ 24 giờ ───────────────────────────────────────── */
function TempChart({ temps }: { temps: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    const CW = 640, CH = 260;
    const M = { l: 44, r: 16, t: 16, b: 34 };
    const lo = Math.min(-4, ...temps) - 1;
    const hi = Math.max(14, ...temps) + 1;
    const X = (i: number) => M.l + (i / (temps.length - 1)) * (CW - M.l - M.r);
    const Y = (t: number) => CH - M.b - ((t - lo) / (hi - lo)) * (CH - M.t - M.b);

    c.clearRect(0, 0, CW, CH);
    c.fillStyle = '#0b1220';
    c.fillRect(0, 0, CW, CH);

    // dải an toàn +2…+8 °C
    c.fillStyle = 'rgba(52,211,153,0.15)';
    c.fillRect(M.l, Y(MAX_C), CW - M.l - M.r, Y(MIN_C) - Y(MAX_C));
    c.fillStyle = 'rgba(52,211,153,0.85)';
    c.font = '11px Inter, system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillText('Khoảng cho phép +2 … +8 °C', M.l + 7, Y(MAX_C) + 14);

    // mốc đông băng 0 °C
    c.strokeStyle = 'rgba(125,211,252,0.85)';
    c.lineWidth = 1.5;
    c.setLineDash([6, 4]);
    c.beginPath(); c.moveTo(M.l, Y(0)); c.lineTo(CW - M.r, Y(0)); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#7dd3fc';
    c.fillText('0 °C — dưới mức này là đông băng', M.l + 7, Y(0) - 5);

    // trục
    c.strokeStyle = 'rgba(255,255,255,0.25)';
    c.beginPath(); c.moveTo(M.l, M.t); c.lineTo(M.l, CH - M.b); c.lineTo(CW - M.r, CH - M.b); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.textAlign = 'right';
    for (let t = Math.ceil(lo / 2) * 2; t <= hi; t += 2) {
      c.fillText(String(t), M.l - 6, Y(t) + 3);
      c.strokeStyle = 'rgba(255,255,255,0.05)';
      c.beginPath(); c.moveTo(M.l, Y(t)); c.lineTo(CW - M.r, Y(t)); c.stroke();
    }
    c.textAlign = 'center';
    for (let i = 0; i < temps.length; i += 4) c.fillText(`${i}h`, X(i), CH - M.b + 16);
    c.fillText('Giờ trong ngày', (M.l + CW - M.r) / 2, CH - 6);

    // đường nhiệt độ
    c.strokeStyle = '#22d3ee';
    c.lineWidth = 2.4;
    c.beginPath();
    temps.forEach((t, i) => (i === 0 ? c.moveTo(X(i), Y(t)) : c.lineTo(X(i), Y(t))));
    c.stroke();
    // điểm ra ngoài khoảng
    temps.forEach((t, i) => {
      if (t >= MIN_C && t <= MAX_C) return;
      c.fillStyle = t < MIN_C ? '#7dd3fc' : '#f87171';
      c.beginPath(); c.arc(X(i), Y(t), 3.6, 0, Math.PI * 2); c.fill();
    });

    // đỉnh và đáy
    const mx = Math.max(...temps), mn = Math.min(...temps);
    c.fillStyle = '#f1f5f9';
    c.font = 'bold 12px Inter, system-ui, sans-serif';
    c.textAlign = 'right';
    c.fillText(`cao nhất ${fmt(mx, 1)} °C · thấp nhất ${fmt(mn, 1)} °C`, CW - M.r, M.t + 10);
  }, [temps]);
  return (
    <div className={s.canvasWrap}>
      <canvas ref={ref} width={640} height={260} />
    </div>
  );
}

/* ── VVM: hình vuông trong vòng tròn, ô vuông sẫm dần ──────────────── */
function VvmSvg({ inner }: { inner: number }) {
  // Vòng tròn tham chiếu cố định, trùng độ sẫm với mốc 3 (điểm loại bỏ).
  const ringL = 92 - 0.72 * 80;
  const innerL = 92 - inner * 80;
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Chỉ thị VVM, ô vuông ở mức ${Math.round(inner * 100)}%`}>
      <circle cx="60" cy="60" r="54" fill={`hsl(25 35% ${ringL}%)`} />
      <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
      <rect x="36" y="36" width="48" height="48" rx="4" fill={`hsl(25 35% ${innerL}%)`} />
      <rect x="36" y="36" width="48" height="48" rx="4" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
    </svg>
  );
}

/* ── hai lọ thử nghiệm lắc, cặn lắng theo thời gian ────────────────── */
function ShakeCanvas({ suspect, control }: { suspect: 'cham' | 'nhanh'; control: 'cham' | 'nhanh' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rateRef = useRef({ suspect, control });
  rateRef.current = { suspect, control };

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    const CW = 640, CH = 260;
    let raf = 0;
    const speed = (r: 'cham' | 'nhanh') => (r === 'nhanh' ? 1.7 : 0.45);

    const vial = (x: number, label: string, sub: string, frac: number) => {
      const w = 74, h = 168, y = 40;
      // thân lọ
      c.fillStyle = 'rgba(255,255,255,0.05)';
      c.fillRect(x, y, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(x, y, w, h);
      // nút cao su
      c.fillStyle = 'rgba(148,163,184,0.5)';
      c.fillRect(x + 12, y - 14, w - 24, 14);
      // dịch: phần trên trong dần, phần dưới là cặn
      const sed = Math.max(4, frac * 46);
      c.fillStyle = `rgba(226,232,240,${0.52 - 0.4 * frac})`;
      c.fillRect(x + 1, y + 1, w - 2, h - 2 - sed);
      c.fillStyle = 'rgba(241,245,249,0.95)';
      c.fillRect(x + 1, y + h - 1 - sed, w - 2, sed);
      // nhãn
      c.textAlign = 'center';
      c.fillStyle = '#f1f5f9';
      c.font = 'bold 13px Inter, system-ui, sans-serif';
      c.fillText(label, x + w / 2, y + h + 24);
      c.font = '11.5px Inter, system-ui, sans-serif';
      c.fillStyle = 'rgba(255,255,255,0.68)';
      c.fillText(sub, x + w / 2, y + h + 42);
    };

    const draw = (t: number) => {
      c.clearRect(0, 0, CW, CH);
      c.fillStyle = '#0b1220';
      c.fillRect(0, 0, CW, CH);
      const cycle = (t % 9000) / 9000;
      vial(150, 'Lọ đối chứng', 'đã làm đông rồi để tan', Math.min(1, cycle * speed(rateRef.current.control)));
      vial(420, 'Lọ nghi ngờ', 'lấy từ tủ sau sự cố', Math.min(1, cycle * speed(rateRef.current.suspect)));
      c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.font = '12px Inter, system-ui, sans-serif';
      c.fillText('Quan sát tốc độ lắng cặn của hai lọ (vòng lặp 30 phút thu gọn)', 24, 24);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={s.canvasWrap}>
      <canvas ref={ref} width={640} height={260} />
    </div>
  );
}
