'use client';

// ─────────────────────────────────────────────────────────────────────────
// Soi đơn thuốc — phát hiện vấn đề dùng thuốc (DRP) ở nhà thuốc GPP.
//
// Mỗi lượt hiện một đơn thuốc ảo kèm hồ sơ người bệnh. Sinh viên bấm vào đúng
// dòng thuốc có vấn đề, chọn nhóm DRP và hướng can thiệp, rồi soi thêm phần
// hình thức của đơn theo quy định kê đơn ngoại trú. Hệ thống chấm cả ba việc:
// tìm được bao nhiêu, bỏ sót gì, và báo nhầm gì — báo nhầm BỊ TRỪ ĐIỂM để tập
// thói quen không "báo bừa". Trong bộ đơn có cả đơn đúng, không có vấn đề.
//
// Nội dung (đơn thuốc, hồ sơ, danh sách vấn đề và nguồn) nằm ở DB — collection
// `pharm-soi-don`, nguồn gốc ở public/js/scenarios/_data/pharm-soi-don.js.
// Trang chỉ giữ bộ dự phòng tối thiểu để còn chạy khi DB chưa seed.
// ─────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SimShell, SimPanel, SimReadout, SimButton, useSimToast, type Tone,
} from '@/components/sim/SimShell';
import { fetchContent, submitAttempt, markSpaceDone, clamp } from '@/lib/sim';
import s from './soi-don.module.css';

const COLLECTION = 'pharm-soi-don';
const ALIAS = 'soi-don';
const ACCENT = '#16a34a';
const WHOLE = '__don__'; // mã dòng giả cho "vấn đề của cả đơn"

type RxItem = {
  id: string; name: string; form: string; dose: string; qty: string;
  route: string; timing: string; days: number | null;
};
type Issue = {
  id: string; itemIds: string[]; type: string; fix: string;
  title: string; why: string; source: string;
};
type Rx = {
  id: string; title: string; clinic: string; date: string; clean: boolean;
  patient: {
    name: string; sex: string; ageText: string; weightKg: number | null; idNo: string;
    address: string; dx: string; allergies: string; kidney: string;
    comorbid: string[]; currentMeds: string[]; story: string;
  };
  items: RxItem[];
  issues: Issue[];
  formIssues: string[];
  debrief: string;
};

const DRP_TYPES = [
  { id: 'chi-dinh', label: 'Chỉ định không phù hợp', icon: '🎯' },
  { id: 'chong-chi-dinh', label: 'Chống chỉ định hoặc dị ứng', icon: '⛔' },
  { id: 'lieu', label: 'Liều quá cao hoặc quá thấp', icon: '⚖️' },
  { id: 'khoang-cach', label: 'Khoảng cách liều sai', icon: '⏱️' },
  { id: 'trung-lap', label: 'Trùng hoạt chất hoặc trùng nhóm', icon: '👯' },
  { id: 'tuong-tac', label: 'Tương tác thuốc', icon: '🔀' },
  { id: 'thieu-thuoc', label: 'Thiếu thuốc cần thiết', icon: '➕' },
  { id: 'duong-dung', label: 'Đường dùng hoặc dạng bào chế không phù hợp', icon: '💊' },
  { id: 'thoi-diem', label: 'Thời điểm dùng sai', icon: '🕗' },
  { id: 'theo-doi', label: 'Thiếu theo dõi', icon: '🔬' },
];

const DRP_ACTIONS = [
  { id: 'ngung', label: 'Đề nghị ngừng thuốc' },
  { id: 'giam-lieu', label: 'Đề nghị giảm liều' },
  { id: 'tang-lieu', label: 'Đề nghị tăng liều' },
  { id: 'gian-khoang-cach', label: 'Giãn khoảng cách giữa các liều' },
  { id: 'doi-thuoc', label: 'Đổi sang thuốc khác an toàn hơn' },
  { id: 'doi-dang', label: 'Đổi dạng bào chế hoặc đường dùng' },
  { id: 'doi-thoi-diem', label: 'Đổi thời điểm uống' },
  { id: 'them-thuoc', label: 'Thêm thuốc còn thiếu' },
  { id: 'them-theo-doi', label: 'Thêm xét nghiệm hoặc dặn dò theo dõi' },
];

const RX_FORM_CHECKS = [
  { id: 'ho-ten', label: 'Họ tên người bệnh' },
  { id: 'tuoi', label: 'Ngày tháng năm sinh hoặc tuổi' },
  { id: 'can-nang', label: 'Cân nặng (bắt buộc với trẻ dưới 72 tháng tuổi)' },
  { id: 'so-dinh-danh', label: 'Số định danh cá nhân, căn cước công dân hoặc hộ chiếu' },
  { id: 'dia-chi', label: 'Nơi thường trú hoặc tạm trú' },
  { id: 'chan-doan', label: 'Chẩn đoán' },
  { id: 'ham-luong', label: 'Mỗi thuốc ghi đủ tên và nồng độ hoặc hàm lượng' },
  { id: 'so-luong', label: 'Số lượng hoặc thể tích của mỗi thuốc' },
  { id: 'lieu-dung', label: 'Liều mỗi lần và số lần dùng trong ngày' },
  { id: 'duong-dung', label: 'Đường dùng của mỗi thuốc' },
  { id: 'thoi-diem', label: 'Thời điểm dùng của mỗi thuốc' },
  { id: 'so-ngay', label: 'Số ngày dùng của mỗi thuốc' },
  { id: 'nguoi-ke', label: 'Họ tên và chữ ký của người kê đơn' },
];

// Bộ dự phòng: một đơn có vấn đề và một đơn đúng — đủ để chạy trọn vòng chấm.
const FALLBACK: Rx[] = [
  {
    id: 'don-03',
    title: 'Nam 52 tuổi, tăng huyết áp trên nền hen phế quản',
    clinic: 'Phòng khám Tim mạch — Bệnh viện đa khoa khu vực',
    date: '19/5',
    clean: false,
    patient: {
      name: 'Lê Văn Tuấn', sex: 'Nam', ageText: '52 tuổi', weightKg: 70, idNo: '',
      address: 'Phường Trung Sơn', dx: 'Tăng huyết áp độ 2', allergies: 'Không ghi nhận',
      kidney: 'eGFR 76 mL/phút/1,73 m²',
      comorbid: ['Hen phế quản từ nhỏ, hiện dùng salbutamol xịt khi khó thở'],
      currentMeds: ['Salbutamol xịt định liều, dùng khi khó thở'],
      story: 'Huyết áp đo tại phòng khám 162/98 mmHg. Khoảng hai tháng nay mỗi tháng lên cơn khó thở một lần.',
    },
    items: [
      { id: 'r1', name: 'Propranolol 40 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Sáng và tối', days: 30 },
      { id: 'r2', name: 'Enalapril 10 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi sáng', days: 30 },
      { id: 'r3', name: 'Losartan 50 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi tối', days: 30 },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1'], type: 'chong-chi-dinh', fix: 'doi-thuoc',
        title: 'Thuốc chẹn beta không chọn lọc ở người hen phế quản',
        why: 'Propranolol chẹn cả thụ thể beta2 nên gây co thắt phế quản. Tờ thông tin sản phẩm liệt kê tiền sử hen phế quản hoặc co thắt phế quản vào phần chống chỉ định.',
        source: 'SmPC propranolol (emc, mục chống chỉ định)',
      },
      {
        id: 'i2', itemIds: ['r2', 'r3'], type: 'trung-lap', fix: 'ngung',
        title: 'Chẹn kép hệ renin–angiotensin',
        why: 'Enalapril và losartan cùng tác động một hệ. Cơ quan Quản lý Dược phẩm châu Âu kết luận không khuyến cáo phối hợp này ở bất kỳ người bệnh nào vì tăng nguy cơ tăng kali máu, tổn thương thận và tụt huyết áp.',
        source: 'EMA 2014 — hạn chế phối hợp các thuốc tác động hệ renin–angiotensin',
      },
      {
        id: 'i3', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không hẹn xét nghiệm kali máu và creatinin',
        why: 'Dùng thuốc tác động hệ renin–angiotensin thì phải theo dõi kali máu và chức năng thận.',
        source: 'EMA 2014',
      },
    ],
    formIssues: ['so-dinh-danh'],
    debrief: 'Hai lỗi đều xuất phát từ việc không đọc phần bệnh kèm. Đơn cũng thiếu số định danh cá nhân.',
  },
  {
    id: 'don-06',
    title: 'Nữ 45 tuổi, đái tháo đường type 2 mới chẩn đoán',
    clinic: 'Phòng khám Nội tiết — Bệnh viện đa khoa thành phố',
    date: '08/8',
    clean: true,
    patient: {
      name: 'Vũ Thị Lan', sex: 'Nữ', ageText: '45 tuổi', weightKg: 62, idNo: '0010450xxxxx',
      address: 'Phường Bạch Đằng', dx: 'Đái tháo đường type 2 mới chẩn đoán; Rối loạn lipid máu',
      allergies: 'Không ghi nhận', kidney: 'eGFR 82 mL/phút/1,73 m²',
      comorbid: [], currentMeds: [],
      story: 'Người bệnh không dùng thuốc nào khác, không có bệnh gan, không có thai.',
    },
    items: [
      { id: 'r1', name: 'Metformin 500 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Ngay sau ăn sáng và sau ăn tối', days: 30 },
      { id: 'r2', name: 'Atorvastatin 20 mg', form: 'Viên nén bao phim', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi tối', days: 30 },
      { id: 'r3', name: 'Paracetamol 500 mg', form: 'Viên nén', dose: '1 viên khi đau đầu, tối đa 6 viên/ngày', qty: '10 viên', route: 'Uống', timing: 'Khi đau, cách nhau ít nhất 4 giờ', days: 5 },
    ],
    issues: [],
    formIssues: [],
    debrief:
      'Đơn này không có vấn đề. Kết luận "không có vấn đề" cũng là một kết luận chuyên môn — báo bừa ở đây là làm phiền bác sĩ và làm người bệnh mất tin tưởng.',
  },
];

type Flag = { target: string; type: string; fix: string };
type Verdict =
  | { kind: 'hit'; issue: Issue; flag: Flag; fixOk: boolean }
  | { kind: 'part'; issue: Issue; flag: Flag }
  | { kind: 'miss'; issue: Issue }
  | { kind: 'false'; flag: Flag };

export default function SoiDonPage() {
  const [cases, setCases] = useState<Rx[]>(FALLBACK);
  const [fromDb, setFromDb] = useState(false);
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [pickType, setPickType] = useState(DRP_TYPES[0].id);
  const [pickFix, setPickFix] = useState(DRP_ACTIONS[0].id);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [formTicks, setFormTicks] = useState<string[]>([]);
  const [result, setResult] = useState<{ verdicts: Verdict[]; formHit: string[]; formMiss: string[]; formFalse: string[]; score: number } | null>(null);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [toast, say] = useSimToast();

  useEffect(() => {
    let alive = true;
    fetchContent<Rx>(COLLECTION).then((items) => {
      if (!alive || !items.length) return;
      setCases(items);
      setFromDb(true);
      setIdx(0);
    });
    return () => { alive = false; };
  }, []);

  const rx = cases[Math.min(idx, cases.length - 1)];

  const reset = useCallback(() => {
    setSel(null);
    setFlags([]);
    setFormTicks([]);
    setResult(null);
  }, []);

  useEffect(() => { reset(); }, [idx, cases, reset]);

  const addFlag = useCallback(() => {
    if (!sel) return;
    setFlags((cur) => {
      if (cur.some((f) => f.target === sel && f.type === pickType)) return cur;
      return [...cur, { target: sel, type: pickType, fix: pickFix }];
    });
    say('Đã đánh dấu. Soi tiếp các dòng còn lại rồi nộp bài.');
  }, [sel, pickType, pickFix, say]);

  const grade = useCallback((declareClean: boolean) => {
    if (!rx) return;
    const myFlags = declareClean ? [] : flags;
    const used = new Set<string>();
    const verdicts: Verdict[] = [];

    // 1. Chiếu từng dấu của sinh viên lên danh sách vấn đề thật.
    for (const f of myFlags) {
      const exact = rx.issues.find(
        (it) => !used.has(it.id) && it.type === f.type && targetOf(it).includes(f.target),
      );
      if (exact) {
        used.add(exact.id);
        verdicts.push({ kind: 'hit', issue: exact, flag: f, fixOk: exact.fix === f.fix });
        continue;
      }
      const sameLine = rx.issues.find((it) => !used.has(it.id) && targetOf(it).includes(f.target));
      if (sameLine) {
        used.add(sameLine.id);
        verdicts.push({ kind: 'part', issue: sameLine, flag: f });
        continue;
      }
      verdicts.push({ kind: 'false', flag: f });
    }
    // 2. Những vấn đề chưa ai chạm tới.
    for (const it of rx.issues) if (!used.has(it.id)) verdicts.push({ kind: 'miss', issue: it });

    // 3. Phần hình thức.
    const myTicks = declareClean ? [] : formTicks;
    const formHit = rx.formIssues.filter((x) => myTicks.includes(x));
    const formMiss = rx.formIssues.filter((x) => !myTicks.includes(x));
    const formFalse = myTicks.filter((x) => !rx.formIssues.includes(x));

    // 4. Tính điểm. Báo nhầm bị trừ để tập thói quen không báo bừa.
    let pts = 0;
    for (const v of verdicts) {
      if (v.kind === 'hit') pts += 1 + (v.fixOk ? 0.5 : 0);
      else if (v.kind === 'part') pts += 0.5;
      else if (v.kind === 'false') pts -= 1;
    }
    pts += formHit.length * 0.5 - formFalse.length * 0.5;
    const baseMax = rx.issues.length * 1.5 + rx.formIssues.length * 0.5;
    const max = baseMax > 0 ? baseMax : 2;
    if (baseMax === 0) pts += 2; // đơn đúng: trả lời "không có vấn đề" là đúng trọn
    const score = clamp(Math.round((pts / max) * 100), 0, 100);

    const correct = verdicts.filter((v) => v.kind === 'hit').length + formHit.length;
    const total = rx.issues.length + rx.formIssues.length || 1;

    setResult({ verdicts, formHit, formMiss, formFalse, score });
    setDoneIds((cur) => (cur.includes(rx.id) ? cur : [...cur, rx.id]));
    submitAttempt({
      version: ALIAS,
      score,
      correct,
      total,
      details: {
        rx: rx.id,
        clean: rx.clean,
        flags: myFlags,
        formTicks: myTicks,
        missed: verdicts.filter((v) => v.kind === 'miss').map((v) => (v as { issue: Issue }).issue.id),
        falsePositives: verdicts.filter((v) => v.kind === 'false').length,
      },
    });
    markSpaceDone(ALIAS);
    const falses = verdicts.filter((v) => v.kind === 'false').length;
    say(
      falses > 0
        ? `Đạt ${score}/100 — có ${falses} dấu báo nhầm, mỗi dấu trừ 1 điểm.`
        : score === 100 ? '🎯 Soi sạch đơn, không bỏ sót, không báo nhầm.' : `Đạt ${score}/100.`,
    );
  }, [rx, flags, formTicks, say]);

  const flaggedTargets = useMemo(() => new Set(flags.map((f) => f.target)), [flags]);
  if (!rx) return null;

  const p = rx.patient;
  const statusTone: Tone = result ? (result.score >= 80 ? 'ok' : result.score >= 50 ? 'warn' : 'bad') : 'neutral';
  const statusText = result ? `${result.score}/100` : `Đơn ${idx + 1}/${cases.length}`;

  return (
    <SimShell trai={[1, 2]}
      accent={ACCENT}
      backHref="/space?b=gpp&domain=pharmacy"
      backLabel="Nhà thuốc GPP"
      title="🔎 Soi đơn thuốc — phát hiện vấn đề dùng thuốc"
      status={{ text: statusText, tone: statusTone }}
      toast={toast}
      hint={
        <>
          🎯 <b>Nhiệm vụ:</b> đọc hồ sơ người bệnh trước, rồi bấm vào <b>đúng dòng thuốc</b> có vấn đề,
          chọn nhóm DRP và hướng can thiệp. Soi thêm phần hình thức của đơn. Trong bộ đơn này{' '}
          <b>có cả đơn đúng</b> — đánh dấu nhầm bị trừ điểm, nên đừng báo bừa.
        </>
      }
      source={
        <>
          <b>Căn cứ chuyên môn:</b> nguồn của từng vấn đề hiện ngay trong phần kết quả (tờ hướng dẫn sử
          dụng, thông báo an toàn thuốc của MHRA và FDA, khuyến cáo của EMA, hướng dẫn IDSA/CDC, các tổng
          quan đã bình duyệt). Yêu cầu hình thức của đơn theo{' '}
          <b>Thông tư 26/2025/TT-BYT</b> về đơn thuốc và kê đơn thuốc hoá dược, sinh phẩm trong điều trị
          ngoại trú (hiệu lực 01/7/2025, thay Thông tư 52/2017/TT-BYT) — số điều, khoản cụ thể của từng
          mục <b>chưa đối chiếu được</b> với bản gốc đăng Công báo, khi dạy chính thức cần tra lại.
          {' '}Người bệnh trong các đơn là <b>nhân vật hư cấu</b>. Đây là <b>mô phỏng dạy học</b>, không thay
          thế tờ hướng dẫn sử dụng và hướng dẫn chuyên môn hiện hành.
          {!fromDb && ' · Đang chạy bộ dữ liệu dự phòng trong trang (chưa nạp được nội dung từ máy chủ).'}
        </>
      }
    >
      {/* ── chọn đơn ──────────────────────────────────────────────── */}
      <SimPanel title="Chọn đơn thuốc">
        <div className={s.caseBar}>
          {cases.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className={s.caseChip}
              data-on={i === idx ? '1' : '0'}
              data-done={doneIds.includes(c.id) ? '1' : '0'}
              onClick={() => setIdx(i)}
            >
              Đơn {i + 1}
            </button>
          ))}
        </div>
        <p className={s.note}><b>{rx.title}</b> · {rx.clinic} · ngày {rx.date}</p>
      </SimPanel>

      {/* ── hồ sơ người bệnh ──────────────────────────────────────── */}
      <SimPanel title="Hồ sơ người bệnh">
        <div className={s.profile}>
          <Field k="Họ tên" v={p.name} />
          <Field k="Giới · tuổi" v={`${p.sex} · ${p.ageText}`} />
          <Field k="Cân nặng" v={p.weightKg != null ? `${p.weightKg} kg` : null} />
          <Field k="Số định danh cá nhân" v={p.idNo || null} />
          <Field k="Nơi ở" v={p.address} />
          <Field k="Chức năng thận" v={p.kidney} />
          <Field k="Dị ứng" v={p.allergies} />
          <Field k="Chẩn đoán" v={p.dx} />
        </div>
        {p.comorbid.length ? (
          <p className={s.story}><b>Bệnh kèm:</b> {p.comorbid.join(' · ')}</p>
        ) : null}
        {p.currentMeds.length ? (
          <p className={s.story}><b>Thuốc đang dùng:</b> {p.currentMeds.join(' · ')}</p>
        ) : null}
        <p className={s.story}>{p.story}</p>
      </SimPanel>

      {/* ── đơn thuốc ─────────────────────────────────────────────── */}
      <SimPanel title="Đơn thuốc — bấm vào dòng có vấn đề">
        <div className={s.scroll}>
          <table className={s.rx}>
            <thead>
              <tr>
                <th style={{ width: 34 }}>#</th>
                <th>Thuốc</th>
                <th>Liều dùng</th>
                <th>Số lượng</th>
                <th>Đường dùng · thời điểm</th>
                <th style={{ width: 72 }}>Số ngày</th>
              </tr>
            </thead>
            <tbody>
              {rx.items.map((it, i) => (
                <tr
                  key={it.id}
                  className={s.rxRow}
                  data-on={sel === it.id ? '1' : '0'}
                  data-flagged={flaggedTargets.has(it.id) ? '1' : '0'}
                  onClick={() => setSel(it.id)}
                >
                  <td>{i + 1}</td>
                  <td><b>{it.name}</b><br /><span style={{ opacity: 0.6, fontSize: 11.5 }}>{it.form}</span></td>
                  <td>{it.dose}</td>
                  <td>{it.qty}</td>
                  <td>{it.route}{it.timing ? ` · ${it.timing}` : ''}</td>
                  <td>{it.days != null ? `${it.days} ngày` : <span className={s.missing}>không ghi</span>}</td>
                </tr>
              ))}
              <tr
                className={s.rxRow}
                data-on={sel === WHOLE ? '1' : '0'}
                data-flagged={flaggedTargets.has(WHOLE) ? '1' : '0'}
                onClick={() => setSel(WHOLE)}
              >
                <td>⚠️</td>
                <td colSpan={5}>
                  <b>Vấn đề của cả đơn</b> — thiếu thuốc cần thiết, thiếu theo dõi, phối hợp nhiều thuốc…
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {sel ? (
          <div className={s.marker}>
            <div style={{ fontSize: 13, marginBottom: 9 }}>
              Đang đánh dấu:{' '}
              <b>{sel === WHOLE ? 'cả đơn' : rx.items.find((i) => i.id === sel)?.name}</b>
            </div>
            <div className={s.markerRow}>
              <label className={s.sel}>
                <span>Nhóm vấn đề (DRP)</span>
                <select value={pickType} onChange={(e) => setPickType(e.target.value)}>
                  {DRP_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.icon} {t.label}</option>
                  ))}
                </select>
              </label>
              <label className={s.sel}>
                <span>Hướng can thiệp</span>
                <select value={pickFix} onChange={(e) => setPickFix(e.target.value)}>
                  {DRP_ACTIONS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className={s.btnRow}>
              <SimButton primary onClick={addFlag}>Đánh dấu vấn đề này</SimButton>
              <SimButton onClick={() => setSel(null)}>Bỏ chọn dòng</SimButton>
            </div>
          </div>
        ) : null}

        {flags.length ? (
          <ul className={s.flagList}>
            {flags.map((f, i) => (
              <li key={i} className={s.flag}>
                <span>
                  🚩 <b>{f.target === WHOLE ? 'Cả đơn' : rx.items.find((x) => x.id === f.target)?.name}</b>
                  {' — '}{DRP_TYPES.find((t) => t.id === f.type)?.label}
                  {' · '}{DRP_ACTIONS.find((a) => a.id === f.fix)?.label}
                </span>
                <button
                  type="button"
                  className={s.flagX}
                  onClick={() => setFlags((cur) => cur.filter((_, j) => j !== i))}
                >
                  Bỏ
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </SimPanel>

      {/* ── hình thức đơn ─────────────────────────────────────────── */}
      <SimPanel title="Soi hình thức đơn — đánh dấu mục còn THIẾU">
        <ul className={s.checks}>
          {RX_FORM_CHECKS.map((cItem) => (
            <li key={cItem.id}>
              <label className={s.check}>
                <input
                  type="checkbox"
                  checked={formTicks.includes(cItem.id)}
                  onChange={() =>
                    setFormTicks((cur) =>
                      cur.includes(cItem.id) ? cur.filter((x) => x !== cItem.id) : [...cur, cItem.id])
                  }
                />
                <span>{cItem.label}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className={s.btnRow}>
          <SimButton primary onClick={() => grade(false)} disabled={!!result}>
            Nộp bài soi đơn ({flags.length} dấu)
          </SimButton>
          <SimButton onClick={() => grade(true)} disabled={!!result}>
            Kết luận: đơn này không có vấn đề
          </SimButton>
          <SimButton onClick={reset}>Xoá hết dấu</SimButton>
        </div>
      </SimPanel>

      {/* ── kết quả ───────────────────────────────────────────────── */}
      {result ? (
        <SimPanel title={`Kết quả soi đơn — ${result.score}/100`}>
          <SimReadout
            cells={[
              { label: 'Tìm đúng', value: result.verdicts.filter((v) => v.kind === 'hit').length, tone: 'ok' },
              { label: 'Đúng dòng, sai nhóm', value: result.verdicts.filter((v) => v.kind === 'part').length, tone: 'warn' },
              { label: 'Bỏ sót', value: result.verdicts.filter((v) => v.kind === 'miss').length, tone: 'bad' },
              { label: 'Báo nhầm', value: result.verdicts.filter((v) => v.kind === 'false').length, tone: 'bad' },
            ]}
          />

          <div style={{ marginTop: 14 }}>
            {result.verdicts.map((v, i) => {
              if (v.kind === 'false') {
                return (
                  <div key={i} className={`${s.result} ${s.resFalse}`}>
                    <span className={s.resHead}>🟣 Báo nhầm (−1 điểm)</span> —{' '}
                    {v.flag.target === WHOLE ? 'cả đơn' : rx.items.find((x) => x.id === v.flag.target)?.name}:{' '}
                    {DRP_TYPES.find((t) => t.id === v.flag.type)?.label}. Dòng này không có vấn đề trong lời
                    giải. Báo nhầm làm bác sĩ mất tin vào góp ý của dược sĩ, nên là một sai sót thật chứ
                    không phải &quot;thừa còn hơn thiếu&quot;.
                  </div>
                );
              }
              const cls = v.kind === 'hit' ? s.resHit : v.kind === 'part' ? s.resPart : s.resMiss;
              const head = v.kind === 'hit'
                ? (v.fixOk ? '🟢 Tìm đúng, can thiệp đúng (+1,5 điểm)' : '🟢 Tìm đúng, can thiệp chưa sát (+1 điểm)')
                : v.kind === 'part' ? '🟡 Đúng dòng nhưng sai nhóm DRP (+0,5 điểm)' : '🔴 Bỏ sót';
              const where = v.issue.itemIds.length
                ? v.issue.itemIds.map((id) => rx.items.find((x) => x.id === id)?.name).filter(Boolean).join(' + ')
                : 'cả đơn';
              return (
                <div key={i} className={`${s.result} ${cls}`}>
                  <span className={s.resHead}>{head}</span> — <b>{where}</b>:{' '}
                  {DRP_TYPES.find((t) => t.id === v.issue.type)?.label} · {v.issue.title}
                  <br />{v.issue.why}
                  <br /><b>Can thiệp đúng:</b> {DRP_ACTIONS.find((a) => a.id === v.issue.fix)?.label}.
                  <span className={s.resSrc}>Nguồn: {v.issue.source}</span>
                </div>
              );
            })}

            {rx.formIssues.length || result.formFalse.length ? (
              <div className={`${s.result} ${result.formMiss.length || result.formFalse.length ? s.resPart : s.resHit}`}>
                <span className={s.resHead}>📄 Hình thức đơn</span>
                <br />
                {rx.formIssues.length
                  ? <>Đơn này thiếu: <b>{rx.formIssues.map((x) => labelOfForm(x)).join('; ')}</b>.{' '}
                    Bạn bắt được {result.formHit.length}/{rx.formIssues.length}.</>
                  : <>Đơn này đủ mục theo quy định.</>}
                {result.formFalse.length
                  ? <> Đánh dấu nhầm {result.formFalse.length} mục vốn đã có: {result.formFalse.map((x) => labelOfForm(x)).join('; ')} (mỗi mục −0,5 điểm).</>
                  : null}
              </div>
            ) : (
              <div className={`${s.result} ${s.resHit}`}>
                <span className={s.resHead}>📄 Hình thức đơn</span> — đủ mục theo quy định, bạn không đánh dấu nhầm.
              </div>
            )}
          </div>

          <p className={s.note}><b>Rút kinh nghiệm:</b> {rx.debrief}</p>

          <div className={s.btnRow}>
            <SimButton onClick={reset}>Soi lại đơn này</SimButton>
            {idx < cases.length - 1 ? (
              <SimButton primary onClick={() => setIdx(idx + 1)}>Đơn tiếp theo →</SimButton>
            ) : null}
          </div>
        </SimPanel>
      ) : null}
    </SimShell>
  );

  function labelOfForm(id: string): string {
    return RX_FORM_CHECKS.find((x) => x.id === id)?.label || id;
  }
}

/** Dòng mục tiêu của một vấn đề: dòng thuốc cụ thể, hoặc cả đơn. */
function targetOf(it: Issue): string[] {
  return it.itemIds.length ? it.itemIds : [WHOLE];
}

function Field({ k, v }: { k: string; v: string | null }) {
  const missing = !v;
  return (
    <div className={missing ? `${s.field} ${s.fieldMissing}` : s.field}>
      <span className={s.fieldKey}>{k}</span>
      {missing ? <span className={s.missing}>không ghi</span> : v}
    </div>
  );
}
