'use client';

// Ba hoạt ảnh ngắn của phòng kiểm nghiệm viên nén, tách khỏi page.tsx cho dễ đọc:
//   GioRa       — giỏ 6 ống nghiệm nâng hạ trong môi trường, viên rã dần
//   TrongMaiMon — trống mài mòn quay, đếm số vòng
//   KepDoCung   — hai má kẹp ép viên tới khi vỡ
// Mỗi hoạt ảnh chỉ nhận `tienDo` 0→1 do trang điều khiển, tự nó không giữ trạng thái.

import * as React from 'react';

const W = 440;

function useVeCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  h: number,
  ve: (c: CanvasRenderingContext2D) => void,
  deps: React.DependencyList,
) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, h);
    ve(ctx);
  }, deps);
}

/** Giỏ 6 ống nghiệm của máy thử độ rã. `thoiGianPhut` là mốc thời gian hiện tại. */
export function GioRa({
  tienDo, thoiGianPhut, thoiGianRa, nhietDoC, chuKyMoiPhut,
}: {
  tienDo: number;
  thoiGianPhut: number;
  /** Thời gian rã của từng ống (phút). */
  thoiGianRa: number[];
  nhietDoC: number;
  chuKyMoiPhut: number;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const H = 250;

  useVeCanvas(ref, H, (c) => {
    // cốc môi trường
    c.fillStyle = 'rgba(56,189,248,0.1)';
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 2;
    c.beginPath(); c.roundRect(24, 54, W - 48, 160, 10); c.fill(); c.stroke();

    // giỏ nâng hạ: hành trình 55 mm, 29–32 chu kỳ mỗi phút
    const pha = Math.sin(tienDo * Math.PI * 2 * 14);
    const dy = pha * 16;

    for (let i = 0; i < 6; i++) {
      const x = 48 + i * ((W - 120) / 5);
      const top = 62 + dy;
      // ống nghiệm
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(x - 16, top, 32, 118, 4); c.stroke();
      // lưới đáy
      c.strokeStyle = 'rgba(255,255,255,0.6)';
      c.beginPath(); c.moveTo(x - 16, top + 118); c.lineTo(x + 16, top + 118); c.stroke();

      // viên thuốc teo dần tới lúc rã
      // Chưa chạy thì chưa có mảng thời gian rã → viên còn nguyên, không phải vụn.
      const tRa = thoiGianRa[i] ?? 0;
      const conLai = tRa > 0 ? Math.max(0, 1 - thoiGianPhut / tRa) : 1;
      if (conLai > 0.02) {
        const r = 6 + conLai * 7;
        c.fillStyle = `rgba(248,250,252,${0.35 + conLai * 0.6})`;
        c.beginPath(); c.ellipse(x, top + 108 - r * 0.4, r, r * 0.6, 0, 0, Math.PI * 2); c.fill();
      } else {
        // hạt vụn sau khi rã
        c.fillStyle = 'rgba(203,213,225,0.55)';
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2 + tienDo * 3;
          c.beginPath();
          c.arc(x + Math.cos(ang) * 9, top + 106 + Math.sin(ang) * 4, 1.8, 0, Math.PI * 2);
          c.fill();
        }
      }

      // nhãn ống
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.font = '10px Inter, system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(`${i + 1}`, x, 232);
      c.fillStyle = conLai > 0.02 ? 'rgba(251,191,36,0.9)' : 'rgba(52,211,153,0.9)';
      c.fillText(conLai > 0.02 ? '…' : `${tRa.toFixed(1)}′`, x, 244);
    }

    // mặt môi trường
    c.strokeStyle = 'rgba(56,189,248,0.55)';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 24; x <= W - 24; x += 6) {
      const y = 70 + Math.sin(x / 18 + tienDo * 22) * 2.2;
      if (x === 24) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.62)';
    c.font = '11px Inter, system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillText(`Môi trường ${nhietDoC} °C · ${chuKyMoiPhut} chu kỳ/phút · hành trình 55 mm`, 24, 38);
    c.textAlign = 'right';
    c.fillText(`${thoiGianPhut.toFixed(1)} phút`, W - 24, 38);
  }, [tienDo, thoiGianPhut, thoiGianRa, nhietDoC, chuKyMoiPhut]);

  return <canvas ref={ref} width={W} height={H} style={{ display: 'block', width: '100%', height: 'auto' }} />;
}

/** Trống mài mòn quay 100 vòng ở 25 vòng/phút. */
export function TrongMaiMon({ tienDo, soVien, soVongTong }: { tienDo: number; soVien: number; soVongTong: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const H = 220;
  const vong = Math.round(tienDo * soVongTong);

  useVeCanvas(ref, H, (c) => {
    const cx = W / 2, cy = 108, R = 78;
    const goc = tienDo * soVongTong * Math.PI * 2 * 0.25;

    c.strokeStyle = 'rgba(255,255,255,0.3)';
    c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.04)';
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();

    // vách cong hất viên
    c.save();
    c.translate(cx, cy); c.rotate(goc);
    c.strokeStyle = 'rgba(148,163,184,0.85)'; c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, R * 0.55, -0.6, 0.6); c.stroke();
    c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.stroke();
    c.restore();

    // viên lăn trong trống
    const n = Math.min(soVien, 14);
    for (let i = 0; i < n; i++) {
      const a = goc * 0.8 + (i / n) * Math.PI * 2;
      const r = R * (0.42 + 0.38 * ((i % 4) / 4));
      c.fillStyle = 'rgba(248,250,252,0.88)';
      c.beginPath();
      c.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, 4.4, a, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.font = '11px Inter, system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillText(`${soVien} viên trong trống · 25 vòng/phút`, 20, 26);
    c.textAlign = 'right';
    c.fillText(`${vong}/${soVongTong} vòng`, W - 20, 26);
  }, [tienDo, soVien, soVongTong]);

  return <canvas ref={ref} width={W} height={H} style={{ display: 'block', width: '100%', height: 'auto' }} />;
}

/** Hai má kẹp ép viên tới khi vỡ, hiện lực đang tác dụng. */
export function KepDoCung({ tienDo, lucN, lucToiDaN }: { tienDo: number; lucN: number; lucToiDaN: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const H = 180;
  const vo = tienDo >= 1;

  useVeCanvas(ref, H, (c) => {
    const cx = W / 2, cy = 92;
    const ep = tienDo * 14;

    // má kẹp
    c.fillStyle = '#64748b';
    c.fillRect(cx - 120 + ep, cy - 34, 42, 68);
    c.fillRect(cx + 78 - ep, cy - 34, 42, 68);

    if (!vo) {
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.ellipse(cx, cy, 40 - ep * 0.35, 17, 0, 0, Math.PI * 2);
      c.fill();
      // vết nứt hiện dần
      if (tienDo > 0.6) {
        c.strokeStyle = `rgba(100,116,139,${(tienDo - 0.6) * 2.5})`;
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(cx - 6, cy - 14); c.lineTo(cx + 3, cy); c.lineTo(cx - 4, cy + 14); c.stroke();
      }
    } else {
      c.fillStyle = '#e2e8f0';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        c.beginPath();
        c.ellipse(cx + Math.cos(a) * (24 + i), cy + Math.sin(a) * 13, 6, 4, a, 0, Math.PI * 2);
        c.fill();
      }
    }

    // thanh lực
    const w = (W - 60) * Math.min(1, lucN / lucToiDaN);
    c.fillStyle = 'rgba(255,255,255,0.1)';
    c.beginPath(); c.roundRect(30, 148, W - 60, 12, 6); c.fill();
    c.fillStyle = vo ? '#f87171' : '#0284c7';
    c.beginPath(); c.roundRect(30, 148, Math.max(6, w), 12, 6); c.fill();

    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = '11px Inter, system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillText(vo ? 'Viên đã vỡ' : 'Đang ép…', 30, 140);
    c.textAlign = 'right';
    c.fillText(`${lucN.toFixed(0)} N`, W - 30, 140);
  }, [tienDo, lucN, lucToiDaN]);

  return <canvas ref={ref} width={W} height={H} style={{ display: 'block', width: '100%', height: 'auto' }} />;
}
