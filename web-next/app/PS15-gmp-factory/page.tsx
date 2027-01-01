'use client';

import * as React from 'react';
import { markSpaceDone, submitAttempt } from '@/lib/sim';
import './gmp-trang.css';

type KetQua = { score: number; correct: number; total: number; durationMs: number; loi: Record<string, number> };
type NhaMay = { dispose(): void };
type Mo = (el: HTMLElement, o: { xong(k: KetQua): void }) => Promise<NhaMay>;
declare global { interface Window { TiziaGmp?: Mo } }

// Động cơ 3D là module tĩnh trong public/sim3d/gmp, nạp bằng importmap như các phòng thí nghiệm khác.
function napDongCo(): Promise<Mo> {
  if (window.TiziaGmp) return Promise.resolve(window.TiziaGmp);
  if (!document.querySelector('link[data-gmp]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/sim3d/gmp/gmp.css?v=3'; l.dataset.gmp = '1'; document.head.appendChild(l);
  }
  if (!document.querySelector('script[type="importmap"]')) {
    const im = document.createElement('script'); im.type = 'importmap';
    im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
    document.head.appendChild(im);
  }
  return new Promise((ok, loi) => {
    window.addEventListener('tizia-gmp', () => ok(window.TiziaGmp!), { once: true });
    const sc = document.createElement('script'); sc.type = 'module';
    sc.textContent = "import { moNhaMay } from '/sim3d/gmp/nha-may.js?v=3'; window.TiziaGmp = moNhaMay; window.dispatchEvent(new Event('tizia-gmp'));";
    sc.onerror = () => loi(new Error('tai')); document.head.appendChild(sc);
  });
}

export default function NhaMayGmp() {
  const box = React.useRef<HTMLDivElement>(null);
  const [loi, setLoi] = React.useState('');
  const [ve, setVe] = React.useState('/space?domain=pharmacy&b=gmp');

  React.useEffect(() => {
    const q = new URLSearchParams(location.search), d = q.get('domain'), b = q.get('b');
    if (q.get('tu') === 'the-gioi') setVe('/the-gioi');
    else if (d && b) setVe(`/space?domain=${encodeURIComponent(d)}&b=${encodeURIComponent(b)}`);
    let huy = false, may: NhaMay | null = null;
    (async () => {
      try {
        const mo = await napDongCo(); if (huy || !box.current) return;
        const x = await mo(box.current, {
          xong: (k) => {
            markSpaceDone('PS15-gmp-factory');
            void submitAttempt({ version: 'PS15-gmp-tour', score: k.score, correct: k.correct, total: k.total, durationMs: k.durationMs, details: { kind: 'gmp-factory-tour', loi: k.loi } });
          },
        });
        if (huy) x.dispose(); else may = x;
      } catch (e) { console.error(e); if (!huy) setLoi('Máy này chưa mở được cảnh 3D. Thử tải lại trang hoặc dùng Chrome, Edge, Safari bản mới.'); }
    })();
    return () => { huy = true; may?.dispose(); };
  }, []);

  return (
    <div className="gm-page">
      <h1 className="sr-only">Nhà máy GMP 3D: vận hành dây chuyền viên nén bao phim</h1>
      <a className="gm-ve" href={ve} aria-label="Quay lại">←</a>
      <div ref={box} className="gm-root" />
      {loi ? <p className="gm-loi" role="alert">{loi}</p> : null}
    </div>
  );
}
