'use client';

// Gắn bàn kiểm nghiệm 3D (public/sim3d/qc-lab.js) vào trang. Trang giữ toàn bộ số liệu và cách chấm;
// file này chỉ chuyển số liệu của lô và tiến độ từng phép thử sang cảnh 3D.

import * as React from 'react';

export type Tram = 'kl' | 'ra' | 'dc' | 'mm' | 'hl';
export type DuLieu3D = {
  maLo: string; vien: { r: number; kieu: 'tron' | 'dai' | 'sui'; mau: string; bong: boolean };
  khoiLuong: number[]; klTb: number; klMuc: number[];
  raPhut: number[]; raGioiHan: number; phut(p: number): number; acid: number; pAcid: number; nhietDo: string; chuKy: number; dia: boolean;
  doCung: number[]; dcTb: number; lucMax: number;
  soVienMm: number; matPhanTram: number; vong: number; tocDo: number;
  hl1: number[]; hl2: number[]; gd2?: boolean;
};
export type Ban = { lo(d: DuLieu3D): void; dat(k: Tram, p: number): void; gd2(mo: boolean): void; nhin(id: Tram | 'all'): void; dispose(): void };
type Tao = (el: HTMLElement, cb: { onPick(id: Tram): void; onLost(): void }) => Ban;
declare global { interface Window { TiziaQc?: Tao; __qc?: Ban } }

function nap(): Promise<Tao> {
  if (window.TiziaQc) return Promise.resolve(window.TiziaQc);
  if (!document.querySelector('script[type="importmap"]')) {
    const im = document.createElement('script'); im.type = 'importmap';
    im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
    document.head.appendChild(im);
  }
  return new Promise((ok, loi) => {
    const hen = setTimeout(() => loi(new Error('quá lâu')), 20000);
    window.addEventListener('tizia-qc', () => { clearTimeout(hen); ok(window.TiziaQc!); }, { once: true });
    const sc = document.createElement('script'); sc.type = 'module';
    sc.textContent = "import { createQc } from '/sim3d/qc-lab.js?v=1'; window.TiziaQc = createQc; window.dispatchEvent(new Event('tizia-qc'));";
    document.head.appendChild(sc);
  });
}

export function Ban3D({ ban, duLieu, nhin, onPick, onLoi, className }: {
  ban: React.RefObject<Ban | null>;
  duLieu: DuLieu3D | null;
  nhin: Tram | 'all';
  onPick(id: Tram): void;
  /** Máy không chạy được WebGL: trang chuyển sang hình 2D. */
  onLoi(): void;
  className?: string;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const cb = React.useRef({ onPick, onLoi, duLieu, nhin });
  React.useEffect(() => { cb.current = { onPick, onLoi, duLieu, nhin }; });
  const [san, setSan] = React.useState(false);

  React.useEffect(() => {
    let huy = false, b: Ban | null = null;
    nap().then((tao) => {
      if (huy || !box.current) return;
      b = tao(box.current, { onPick: (id) => cb.current.onPick(id), onLost: () => cb.current.onLoi() });
      ban.current = b; window.__qc = b;
      if (cb.current.duLieu) b.lo(cb.current.duLieu);
      b.nhin(cb.current.nhin); setSan(true);
    }).catch((e) => { console.warn('[qc-vien-nen] không dựng được 3D, dùng hình 2D:', e?.message || e); if (!huy) cb.current.onLoi(); });
    return () => { huy = true; ban.current = null; b?.dispose(); };
  }, [ban]);

  React.useEffect(() => { if (san && duLieu) ban.current?.lo(duLieu); }, [san, duLieu, ban]);
  React.useEffect(() => { if (san) ban.current?.nhin(nhin); }, [san, nhin, ban]);

  return <div ref={box} className={className} role="img" aria-label="Bàn kiểm nghiệm 3D gồm cân phân tích, máy thử độ rã, máy đo độ cứng, trống thử mài mòn và máy định lượng" />;
}
