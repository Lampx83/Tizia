'use client';

import * as React from 'react';
import { docTienDo, fetchContent } from '@/lib/sim';
import css from './the-gioi.module.css';

// Khung điều khiển của thế giới 3D. Phần 3D ở public/sim3d/the-gioi/the-gioi.js, phòng của từng trường ở DB (space-sets).

type Phong = { sim: string; name: string };
type Dao = { id: string; a: number; ten: string; mau: string; phong: Phong[] };
type Gan = { sim: string; ten: string; muc: number };
type World = {
  dao: Dao[]; P: Phong[]; den(id: string): void; vao(): void; cuChi(k: string, n?: number): void; can(v: [number, number] | null): void; vaoVr(): void; doiNv(n: number[]): void; soi(b: boolean): void;
  doiHo(h: Record<string, number>): void; muc(p: Phong): number; nguoiO(): Record<string, number>; dispose(): void;
};
type Mod = { createWorld(el: HTMLElement, o: object): Promise<World>; NV: Record<'than' | 'vien' | 'mat' | 'kinh' | 'kieu', string[]>; CAU: string[] };
declare global { interface Window { TiziaTheGioi?: Mod } }

const K_DONE = 'tizia:space:done', K_NV = 'tizia:nhan-vat', K_CHU = 'tizia:space:uid', K_CHO = 'tizia:the-gioi';
const doc = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ghi = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } };
const docNv = (s: string | null) => { const a = (s || '').split('-').map(Number); return a.length === 5 && a.every((n) => Number.isInteger(n) && n >= 0 && n < 12) ? a : null; };

function napDongCo(): Promise<Mod> {
  if (window.TiziaTheGioi) return Promise.resolve(window.TiziaTheGioi);
  if (!document.querySelector('script[type="importmap"]')) {
    const im = document.createElement('script'); im.type = 'importmap';
    im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
    document.head.appendChild(im);
  }
  return new Promise((ok, loi) => {
    window.addEventListener('tizia-the-gioi', () => ok(window.TiziaTheGioi!), { once: true });
    const sc = document.createElement('script'); sc.type = 'module';
    sc.textContent = "import('/sim3d/the-gioi/the-gioi.js?v=2').then((m) => { window.TiziaTheGioi = m; window.dispatchEvent(new Event('tizia-the-gioi')); }, (e) => { console.error(e); window.dispatchEvent(new Event('tizia-the-gioi-loi')); });";
    window.addEventListener('tizia-the-gioi-loi', () => loi(new Error('tai')), { once: true }); document.head.appendChild(sc);
  });
}

/** Tiến độ và ngoại hình đi theo tài khoản (user-state); khách thì chỉ lưu trên máy. */
async function dongBo(): Promise<{ ho: Record<string, number>; nv: number[] | null }> {
  let ho = docTienDo(), nv = docNv(doc(K_NV));
  try {
    const me = (await (await fetch('/api/auth/me', { credentials: 'same-origin' })).json())?.user;
    if (!me?.id) return { ho, nv };
    const r = await fetch('/api/user-state', { credentials: 'same-origin' }); if (!r.ok) return { ho, nv };
    const s = await r.json(), chu = doc(K_CHU);
    if (chu && chu !== String(me.id)) { ho = {}; nv = null; } // máy dùng chung: không lấy tiến độ của người trước
    let xa: Record<string, number> = {}; try { const v = JSON.parse(s[K_DONE]?.value || '{}'); xa = Array.isArray(v) ? Object.fromEntries(v.map((x: string) => [x, 1])) : v; } catch { /* bản hỏng thì bỏ */ }
    const gop = { ...xa }; for (const [k, v] of Object.entries(ho)) gop[k] = typeof gop[k] === 'number' ? Math.max(gop[k], v) : v;
    const nvXa = docNv(s[K_NV]?.value || null); ho = gop; nv = nvXa || nv;
    ghi(K_CHU, String(me.id)); ghi(K_DONE, JSON.stringify(ho)); if (nv) ghi(K_NV, nv.join('-'));
    if (JSON.stringify(gop) !== JSON.stringify(xa)) void luuXa({ [K_DONE]: JSON.stringify(ho) });
  } catch { /* mất mạng: dùng bản trên máy */ }
  return { ho, nv };
}
const luuXa = (o: Record<string, string>) => fetch('/api/user-state', { method: 'PUT', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(() => {});

export default function TheGioi() {
  const khung = React.useRef<HTMLDivElement>(null), the = React.useRef<World | null>(null), can = React.useRef<HTMLDivElement>(null);
  const [tien, setTien] = React.useState(0), [san, setSan] = React.useState(false), [loi, setLoi] = React.useState(false), [gan, setGan] = React.useState<Gan | null>(null), [dau, setDau] = React.useState(true);
  const [so, setSo] = React.useState(0), [vr, setVr] = React.useState(false), [tin, setTin] = React.useState(''), [mo, setMo] = React.useState<'' | 'ban-do' | 'nhan-vat' | 'noi'>(''), [nv, setNv] = React.useState<number[]>([0, 0, 0, 0, 0]), [mod, setMod] = React.useState<Mod | null>(null);
  const hoRef = React.useRef<Record<string, number>>({}), [dang, setDang] = React.useState(false), [chamTay, setChamTay] = React.useState(false);

  React.useEffect(() => {
    let huy = false, w: World | null = null, hen = 0;
    setChamTay(matchMedia('(pointer: coarse)').matches);
    (async () => {
      try {
        const [m, spaces, d] = await Promise.all([napDongCo(), fetchContent<object>('space-sets'), dongBo()]);
        if (huy || !khung.current) return;
        const nv0 = d.nv || [Math.floor(Math.random() * m.NV.than.length), Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), Math.floor(Math.random() * m.NV.kieu.length)];
        if (!d.nv) ghi(K_NV, nv0.join('-')); hoRef.current = d.ho; setNv(nv0); setMod(m);
        let luu = null; try { luu = JSON.parse(sessionStorage.getItem(K_CHO) || 'null'); } catch { /* bỏ qua */ }
        w = await m.createWorld(khung.current, { spaces, ho: d.ho, nv: nv0, luu, cb: {
          tien: setTien, gan: setGan, soNguoi: setSo, vr: setVr, diDau: () => setDau(false),
          luu: (v: object) => { try { sessionStorage.setItem(K_CHO, JSON.stringify(v)); } catch { /* bỏ qua */ } },
          vao: (p: Phong) => { setDang(true); const k = `tham:${p.sim}`, h = docTienDo(); if (!h[k]) { const v = JSON.stringify({ ...h, [k]: 1 }); ghi(K_DONE, v); if (doc(K_CHU)) void luuXa({ [K_DONE]: v }); } },
          tin: (t: string) => { setTin(t); clearTimeout(hen); hen = window.setTimeout(() => setTin(''), 5000); },
        } });
        if (huy) { w.dispose(); return; } the.current = w; setSan(true);
        const den = new URLSearchParams(location.search).get('den'); if (den) w.den(den);
      } catch (e) { console.error(e); if (!huy) setLoi(true); }
    })();
    const ve = () => { setDang(false); const h = docTienDo(); hoRef.current = h; the.current?.doiHo(h); }; window.addEventListener('pageshow', ve);
    return () => { huy = true; clearTimeout(hen); window.removeEventListener('pageshow', ve); w?.dispose(); the.current = null; };
  }, []);

  const moBang = (k: typeof mo) => { const n = mo === k ? '' : k; if ((mo === 'nhan-vat') !== (n === 'nhan-vat')) the.current?.soi(n === 'nhan-vat'); setMo(n); };
  React.useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && mo) moBang(mo); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  const chonNv = (i: number, v: number) => { const n = nv.map((x, j) => (j === i ? v : x)); setNv(n); the.current?.doiNv(n); ghi(K_NV, n.join('-')); if (doc(K_CHU)) void luuXa({ [K_NV]: n.join('-') }); };

  const dayCan = (e: React.PointerEvent) => {
    const b = can.current!.getBoundingClientRect(), r = b.width / 2; let x = (e.clientX - b.left - r) / (r * 0.72), y = (e.clientY - b.top - r) / (r * 0.72); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    can.current!.style.setProperty('--x', `${x * r * 0.5}px`); can.current!.style.setProperty('--y', `${y * r * 0.5}px`); the.current?.can([x, y]);
  };
  const thaCan = () => { can.current?.style.setProperty('--x', '0px'); can.current?.style.setProperty('--y', '0px'); the.current?.can(null); };

  const w = the.current, rieng = w ? [...new Map(w.P.map((p) => [p.sim, p])).values()] : [], tong = rieng.length, dem = w ? rieng.filter((p) => w.muc(p) > 0).length : 0, o = mo === 'ban-do' && w ? w.nguoiO() : {};
  return (
    <div className={css.trang}>
      <div ref={khung} className={css.canh} />
      {!san && !loi && <div className={css.cho} role="status"><div><i style={{ width: `${8 + tien * 92}%` }} /></div><p>Đang dựng thế giới</p></div>}
      {loi && <div className={css.cho} role="alert"><p>Máy này chưa mở được thế giới 3D. <a href="/school">Vào trường theo danh sách</a></p></div>}
      {san && <>
        <div className={css.tren}>
          {so > 1 && <span className={css.so}><i />{so} người<em> đang ở đây</em></span>}
          {vr && <button type="button" onClick={() => w?.vaoVr()}>Kính VR</button>}
          <button type="button" aria-expanded={mo === 'nhan-vat'} onClick={() => moBang('nhan-vat')}>Robot của tôi</button>
          <button type="button" aria-expanded={mo === 'ban-do'} onClick={() => moBang('ban-do')}>Bản đồ <b>{dem}/{tong}</b></button>
        </div>

        {gan && !mo && <button type="button" className={css.vao} disabled={dang} onClick={() => w?.vao()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/sim-thumb/${gan.sim}.jpg`} alt="" width={96} height={60} onError={(e) => { e.currentTarget.hidden = true; }} />
          <span><b>{gan.ten}</b><em>{dang ? 'Đang mở…' : gan.muc === 2 ? 'Vào lại' : 'Vào phòng'}</em></span>
        </button>}
        {dau && !gan && !mo && <p className={css.nhac}>{chamTay ? 'Chạm xuống đất để đi, kéo để nhìn quanh' : 'Bấm xuống đất hoặc dùng phím mũi tên để đi, kéo chuột để nhìn quanh'}</p>}
        {tin && <p className={css.tin} role="status">{tin}</p>}

        <div className={css.cuChi}>
          {mo === 'noi' && mod && <div className={css.cauNoi} data-bang>{mod.CAU.map((c, i) => <button key={c} type="button" onClick={() => { w?.cuChi('noi', i); setMo(''); }}>{c}</button>)}</div>}
          <button type="button" onClick={() => w?.cuChi('tay')}>Vẫy tay</button>
          <button type="button" onClick={() => w?.cuChi('nhay')}>Nhảy</button>
          <button type="button" aria-expanded={mo === 'noi'} onClick={() => moBang('noi')}>Nói</button>
        </div>
        {chamTay && <div ref={can} className={css.can} aria-hidden="true" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dayCan(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) dayCan(e); }} onPointerUp={thaCan} onPointerCancel={thaCan}><i /></div>}

        {mo === 'nhan-vat' && mod && <section className={css.nv} data-bang aria-label="Robot của tôi">
          {(['than', 'vien', 'mat', 'kinh'] as const).map((k, i) => <div key={k}><span>{{ than: 'Vỏ', vien: 'Viền', mat: 'Mắt', kinh: 'Kính' }[k]}</span><p>{mod.NV[k].map((c, j) => <button key={c} type="button" className={css.mau} style={{ background: c }} aria-label={`Màu ${j + 1}`} aria-pressed={nv[i] === j} onClick={() => chonNv(i, j)} />)}</p></div>)}
          <div><span>Kiểu</span><p>{mod.NV.kieu.map((c, j) => <button key={c} type="button" className={css.kieu} aria-pressed={nv[4] === j} onClick={() => chonNv(4, j)}>{c}</button>)}</p></div>
          <button type="button" className={css.xong} onClick={() => moBang('nhan-vat')}>Xong</button>
        </section>}

        {mo === 'ban-do' && w && <section className={css.banDo} data-bang aria-label="Bản đồ" onClick={(e) => { if (e.target === e.currentTarget) moBang('ban-do'); }}>
          <svg viewBox="0 0 640 640" role="group" aria-label="Bấm vào một trường để bay tới đó">
            {w.dao.map((d) => <line key={d.id} x1={320 + Math.sin(d.a) * 70} y1={320 - Math.cos(d.a) * 70} x2={320 + Math.sin(d.a) * 236} y2={320 - Math.cos(d.a) * 236} stroke="rgba(255,255,255,.4)" strokeWidth="9" strokeLinecap="round" />)}
            <g className={css.nutDao} role="button" tabIndex={0} aria-label="Về quảng trường" onClick={() => { w.den(''); setMo(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { w.den(''); setMo(''); } }}>
              <circle cx="320" cy="320" r="78" fill="#fff" /><text x="320" y="318" className={css.lon}>{dem}</text><text x="320" y="346" className={css.nho}>trên {tong} phòng</text>
            </g>
            {w.dao.map((d) => {
              const x = 320 + Math.sin(d.a) * 250, y = 320 - Math.cos(d.a) * 250, r = 56, C = 2 * Math.PI * r, n = d.phong.length, a = d.phong.filter((p) => w.muc(p) > 0).length, b = d.phong.filter((p) => w.muc(p) === 2).length, di = () => { w.den(d.id); setMo(''); };
              return <g key={d.id} className={css.nutDao} role="button" tabIndex={0} aria-label={`${d.ten}: ${a} trên ${n} phòng`} onClick={di} onKeyDown={(e) => { if (e.key === 'Enter') di(); }}>
                <circle cx={x} cy={y} r="62" fill="#fff" /><circle cx={x} cy={y} r="48" fill={d.mau} />
                <circle cx={x} cy={y} r={r} fill="none" stroke="#e3eaf0" strokeWidth="8" />
                <circle cx={x} cy={y} r={r} fill="none" stroke="#ffc53d" strokeWidth="8" strokeDasharray={`${C * a / Math.max(1, n)} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
                <circle cx={x} cy={y} r={r} fill="none" stroke="#2fbf6b" strokeWidth="8" strokeDasharray={`${C * b / Math.max(1, n)} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
                {d.id === 'medicine' ? <><text x={x} y={y - 12} className={css.ten}>Y – Điều</text><text x={x} y={y + 7} className={css.ten}>dưỡng</text></> : <text x={x} y={y - 1} className={css.ten}>{d.ten}</text>}
                <text x={x} y={y + (d.id === 'medicine' ? 28 : 21)} className={css.nho}>{a}/{n}</text>
                {o[d.id] ? <><circle cx={x + 44} cy={y - 44} r="17" fill="#1f7a8c" /><text x={x + 44} y={y - 38} className={css.nguoi}>{o[d.id]}</text></> : null}
              </g>;
            })}
          </svg>
          <p className={css.chuThich}><i style={{ background: '#ffc53d' }} />đã ghé<i style={{ background: '#2fbf6b' }} />đã làm xong</p>
        </section>}
      </>}
    </div>
  );
}
