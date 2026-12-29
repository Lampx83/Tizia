'use client';

import * as React from 'react';
import { fetchContent, markSpaceDone, submitAttempt } from '@/lib/sim';

type Lab = { dispose(): void };
type Create = (el: HTMLElement, id: string, data: unknown, cb: { done(r: { total: number; ms: number }): void }) => Promise<Lab>;
declare global { interface Window { TiziaLab?: Create } }

// Nạp động cơ 3D (module tĩnh trong public/sim3d/lab) bằng importmap, giống phòng Phân tích hoa.
function napDongCo(): Promise<Create> {
  if (window.TiziaLab) return Promise.resolve(window.TiziaLab);
  if (!document.querySelector('script[type="importmap"]')) {
    const im = document.createElement('script'); im.type = 'importmap';
    im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
    document.head.appendChild(im);
  }
  return new Promise((ok, loi) => {
    window.addEventListener('tizia-lab', () => ok(window.TiziaLab!), { once: true });
    const sc = document.createElement('script'); sc.type = 'module';
    sc.textContent = "import { createLab } from '/sim3d/lab/core.js?v=2'; window.TiziaLab = createLab; window.dispatchEvent(new Event('tizia-lab'));";
    sc.onerror = () => loi(new Error('tai')); document.head.appendChild(sc);
  });
}

// ma: mã bài ghi vào kết quả học (các phòng cũ chuyển sang 3D giữ mã cũ để điểm không đứt đoạn)
export default function LabMount({ bai, ten, ve, noiDung = false, ma = `thi-nghiem-${bai}` }: { bai: string; ten: string; ve: [string, string]; noiDung?: boolean; ma?: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [loi, setLoi] = React.useState('');
  const [nha, setNha] = React.useState(`/space?domain=${ve[0]}&b=${ve[1]}`);

  React.useEffect(() => {
    // quay lại đúng toà nhà vừa đi ra (một bài có thể nằm ở nhiều trường)
    const q = new URLSearchParams(location.search), d = q.get('domain'), b = q.get('b'), tu = q.get('tu') || '';
    if (tu === 'the-gioi') setNha('/the-gioi');
    else if (/^\/on-tap\/[a-z0-9/-]+$/.test(tu)) setNha(tu);
    else if (d && b) setNha(`/space?domain=${encodeURIComponent(d)}&b=${encodeURIComponent(b)}`);
    let huy = false, lab: Lab | null = null;
    (async () => {
      try {
        const [tao, all] = await Promise.all([napDongCo(), noiDung ? fetchContent<{ bai?: string }>('thi-nghiem') : []]);
        if (huy || !box.current) return;
        const x = await tao(box.current, bai, all.filter((i) => i.bai === bai), {
          done: ({ total, ms }) => { markSpaceDone(ma); void submitAttempt({ version: ma, score: 100, correct: total, total, durationMs: ms }); },
        });
        if (huy) x.dispose(); else lab = x;
      } catch (e) { console.error(e); if (!huy) setLoi('Máy này chưa mở được thí nghiệm 3D. Thử tải lại trang hoặc dùng Chrome, Edge, Safari bản mới.'); }
    })();
    return () => { huy = true; lab?.dispose(); };
  }, [bai, noiDung, ma]);

  return (
    <div className="tn-page">
      <div className="tn-top"><a href={nha} aria-label="Quay lại">←</a></div>
      <div ref={box} className="tn-root" aria-label={ten} />
      {loi ? <div className="tn-msg" role="alert">{loi}</div> : null}
    </div>
  );
}
