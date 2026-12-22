'use client';

import * as React from 'react';
import s from './bao-che.module.css';

export type Bai = { id: string; ten: string };
type Mo = (o: { host: HTMLElement; items: Bai[] }) => Promise<{ stop(): void } | null>;
declare global { interface Window { TiziaKe?: Mo } }

function nap(): Promise<Mo> {
  if (window.TiziaKe) return Promise.resolve(window.TiziaKe);
  if (!document.querySelector('script[type="importmap"]')) {
    const im = document.createElement('script'); im.type = 'importmap';
    im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
    document.head.appendChild(im);
  }
  return new Promise((ok) => {
    window.addEventListener('tizia-ke', () => ok(window.TiziaKe!), { once: true });
    const sc = document.createElement('script'); sc.type = 'module';
    sc.textContent = "import { moKe } from '/js/3d/ke-thuoc.js?v=1'; window.TiziaKe = moKe; window.dispatchEvent(new Event('tizia-ke'));";
    document.head.appendChild(sc);
  });
}

// Các liên kết dựng sẵn ở máy chủ: có JS thì đặt đúng chỗ từng món trên kệ 3D,
// không có WebGL thì vẫn là danh sách bấm được.
export default function KeThuoc({ items }: { items: Bai[] }) {
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    let huy = false, ke: { stop(): void } | null = null;
    void nap().then((mo) => (huy || !box.current ? null : mo({ host: box.current, items }))).then((k) => { if (huy) k?.stop(); else ke = k; });
    return () => { huy = true; ke?.stop(); };
  }, [items]);
  return (
    <div ref={box} className={s.ke}>
      {items.map((b) => <a key={b.id} data-id={b.id} href={`/bao-che-lab.html?recipe=${encodeURIComponent(b.id)}`}><span>{b.ten}</span></a>)}
    </div>
  );
}
