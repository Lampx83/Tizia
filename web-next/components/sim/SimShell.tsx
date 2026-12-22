'use client';

import * as React from 'react';
import s from './sim.module.css';

// ─────────────────────────────────────────────────────────────────────────
// Khung chung cho các phòng mô phỏng trường Dược.
//
// Mỗi phòng chỉ cần lo phần chuyên môn (mô hình, canvas, chấm điểm); thanh đầu
// trang, lối quay lại đúng toà nhà, ô mục tiêu, khối số liệu, thanh trượt, nút
// và dòng nguồn tham chiếu đều lấy ở đây để 12 phòng trông như một hệ.
//
// ⚠️ Lối quay lại /space phải là <a> chứ không phải <Link>: /space nạp engine
// cũ bằng importmap, điều hướng bằng <Link> sẽ bỏ qua importmap (xem memory
// reference_web_next_ui_kit).
// ─────────────────────────────────────────────────────────────────────────

export type Tone = 'ok' | 'warn' | 'bad' | 'accent' | 'neutral';

const toneClass: Record<Tone, string> = {
  ok: s.toneOk,
  warn: s.toneWarn,
  bad: s.toneBad,
  accent: s.toneAccent,
  neutral: '',
};
const badgeClass: Record<Tone, string> = {
  ok: s.badgeOk,
  warn: s.badgeWarn,
  bad: s.badgeBad,
  accent: s.badgeOk,
  neutral: '',
};

export function SimShell({
  accent = '#fbbf24',
  backHref,
  backLabel,
  title,
  status,
  hint,
  source,
  toast,
  children,
}: {
  /** Màu nhấn của phòng (trùng accent toà nhà trong bản đồ khuôn viên). */
  accent?: string;
  /** Lối quay lại toà nhà, vd '/space?b=lab_qc&domain=pharmacy'. */
  backHref: string;
  backLabel: string;
  title: React.ReactNode;
  /** Huy hiệu trạng thái góc phải (đạt / chưa đạt / đang đo…). */
  status?: { text: React.ReactNode; tone?: Tone };
  /** Ô mục tiêu đầu trang — nói rõ sinh viên phải làm gì. */
  hint?: React.ReactNode;
  /** Nguồn chuyên môn (dược điển, thông tư, hướng dẫn) đặt cuối trang. */
  source?: React.ReactNode;
  toast?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={s.root} style={{ ['--sim-accent' as string]: accent }}>
      <div className={s.topbar}>
        <a className={s.back} href={backHref}>← {backLabel}</a>
        <span className={s.heading}>{title}</span>
        <span className={s.spacer} />
        {status ? (
          <span className={`${s.badge} ${badgeClass[status.tone || 'neutral']}`}>{status.text}</span>
        ) : null}
      </div>

      <div className={s.body}>
        {hint ? <div className={s.hint}>{hint}</div> : null}
        {children}
      </div>

      {source ? <div className={s.source}>{source}</div> : null}
      {toast ? <div className={s.toast}>{toast}</div> : null}
    </div>
  );
}

/** Khối nội dung có khung, kèm tiêu đề nhỏ. */
export function SimPanel({
  title, actions, children, className,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className ? `${s.panel} ${className}` : s.panel}>
      {title || actions ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {title ? <h2 className={s.panelTitle} style={{ flex: 1, margin: 0 }}>{title}</h2> : <span style={{ flex: 1 }} />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Dãy ô số liệu đọc nhanh (Cmax, RSD, f2…). */
export function SimReadout({ cells }: { cells: { label: React.ReactNode; value: React.ReactNode; tone?: Tone }[] }) {
  return (
    <div className={s.readout}>
      {cells.map((c, i) => (
        <div key={i} className={`${s.cell} ${toneClass[c.tone || 'neutral']}`}>
          <div className={s.cellValue}>{c.value}</div>
          <div className={s.cellLabel}>{c.label}</div>
        </div>
      ))}
    </div>
  );
}

/** Thanh trượt tham số, có nhãn + giá trị hiện tại + ghi chú. */
export function SimRange({
  label, value, unit, min, max, step = 1, note, onChange, disabled,
}: {
  label: React.ReactNode;
  value: number;
  unit?: string;
  min: number;
  max: number;
  step?: number;
  note?: React.ReactNode;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className={s.range}>
      <span className={s.rangeLabel}>
        <span>{label}</span>
        <b>{value}{unit ? ' ' + unit : ''}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {note ? <span className={s.rangeNote}>{note}</span> : null}
    </label>
  );
}

export function SimButton({
  primary, className, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={[s.btn, primary ? s.btnPrimary : '', className || ''].filter(Boolean).join(' ')}
    />
  );
}

/**
 * Lời nhắn nổi tự tắt sau vài giây. Trả về [nút nội dung, hàm hiện].
 * Dùng: const [toast, say] = useSimToast(); … say('🎯 Đạt rồi!')
 */
export function useSimToast(ms = 3500): [React.ReactNode, (msg: React.ReactNode) => void] {
  const [msg, setMsg] = React.useState<React.ReactNode>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = React.useCallback((m: React.ReactNode) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), ms);
  }, [ms]);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return [msg, say];
}

export const simStyles = s;
