'use client';

import * as React from 'react';
import { SimButton, SimShell, useSimToast } from '@/components/sim/SimShell';
import { fetchContent, markSpaceDone, submitAttempt } from '@/lib/sim';
import { speak, stopSpeaking } from '@/lib/tts';
import css from './sat-hach.module.css';

// Phòng sát hạch lái xe đủ hạng. Phần 3D, vật lý và chấm điểm ở public/sim3d/sat-hach (phong.js là cửa vào);
// hạng xe, mức điểm từng lỗi và lời loa ở DB, collection driving-sat-hach.

type Hang = { hang: string; ten: string; xe: string; tuDong?: number; haiBanh?: number; baBanh?: number; toanBo?: number };
type Luat = { luat: string; ten: string; den?: string; tu?: string; phut: Record<string, number> };
type Loi = { ma: string; ten: string; tru: number | 'X' | Record<string, number | 'X'> };
type Bai = { ma: string; ten: string; lam: string; loa: string };
type Dong = { id: string; kind: string };
type Hud = {
  bai: string; toiBai: string; stt: number; diem: number; tg: number; batDau: boolean; hen: boolean; xong: boolean; no: boolean; day: boolean; khan: boolean; guong: boolean; trai: boolean; phai: boolean;
  phanhTay: boolean; xi: number; so: number | string; tuSo: number; d: number | null; den: string; nguy: boolean; nhin: string; lui: boolean; ghep: number; nhanh: number;
};
type Tin = { loai: string; ma?: string; ten?: string; tru?: number | 'X'; dat?: boolean; lyDo?: string };
type KetQua = { diem: number; dat: boolean | null; lyDo: string; t: number; toiDa: number; loi: { ma: string; ten: string; tru: number | 'X'; bai: string; t: number }[] };
type Phan = 'hinh' | 'tinh-huong' | 'duong';
type Che = 'luyen' | 'thi' | 'mau';
type Lab = {
  mo(o: object): void; lenh(k: string, v?: unknown): void; nhan(k: string, v: number | null): void; vaoVr(): void; ketQua(): KetQua; dispose(): void;
  trang: { san: { moc: { ma: string }[] } } | null;
};
declare global { interface Window { TiziaSatHach?: { create(el: HTMLElement, cb: object): Lab } } }

const NHOM = [['A1', 'A', 'B1'], ['B', 'C1', 'C', 'D1', 'D2', 'D'], ['BE', 'C1E', 'CE', 'D1E', 'D2E', 'DE']];
const HET_TT12 = '2027-02-28';
const gio = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function SatHachPage() {
  const [ds, setDs] = React.useState<{ hang: Hang[]; luat: Luat[]; loi: Map<string, Loi>; bai: Map<string, Bai> } | null>(null);
  const [loi, setLoi] = React.useState('');
  const [ready, setReady] = React.useState(false);
  const [h, setH] = React.useState('B');
  const [phan, setPhan] = React.useState<Phan>('hinh');
  const [che, setChe] = React.useState<Che>('luyen');
  const [luat, setLuat] = React.useState('tt12');
  const [tuDong, setTuDong] = React.useState(false);
  const [tu, setTu] = React.useState(0);
  const [dsBai, setDsBai] = React.useState<string[]>([]);
  const [hud, setHud] = React.useState<Hud | null>(null);
  const [kq, setKq] = React.useState<KetQua | null>(null);
  const [tro, setTro] = React.useState(true);
  const [dan, setDan] = React.useState(true);
  const [tieng, setTieng] = React.useState(true);
  const [coVr, setCoVr] = React.useState(false);
  const [toast, say] = useSimToast(3200);
  const box = React.useRef<HTMLDivElement>(null), lab = React.useRef<Lab | null>(null), vKmh = React.useRef<HTMLElement>(null), vRpm = React.useRef<HTMLElement>(null), vl = React.useRef<HTMLDivElement>(null), con = React.useRef<HTMLElement>(null), tua = React.useRef<HTMLElement>(null);
  const dsRef = React.useRef(ds), tiengRef = React.useRef(tieng), cheRef = React.useRef<Che>(che), ngu = React.useRef({ h, phan });
  React.useEffect(() => { dsRef.current = ds; tiengRef.current = tieng; cheRef.current = che; ngu.current = { h, phan }; });

  React.useEffect(() => {
    fetchContent<Dong>('driving-sat-hach').then((all) => {
      const loc = <T,>(k: string) => all.filter((x) => x.kind === k) as unknown as T[];
      if (!loc<Hang>('hang').length) { setLoi('Chưa tải được dữ liệu phòng lái xe. Hãy tải lại trang.'); return; }
      setDs({ hang: loc<Hang>('hang'), luat: loc<Luat>('luat'), loi: new Map(loc<Loi>('loi').map((x) => [x.ma, x])), bai: new Map(loc<Bai>('bai').map((x) => [x.ma, x])) });
    });
    if (new Date().toISOString().slice(0, 10) > HET_TT12) setLuat('tt108');
    const q = new URLSearchParams(window.location.search).get('hang'); if (q && NHOM.flat().includes(q.toUpperCase())) setH(q.toUpperCase());
  }, []);

  const nhanTin = React.useCallback((q: Tin) => {
    const d = dsRef.current, noi = (s: string) => { if (tiengRef.current) speak(s, { rate: 1.05 }); };
    if (q.loai === 'bai' && q.ma) { const b = d?.bai.get(q.ma); if (b) noi(b.loa); }
    else if (q.loai === 'lenh') noi('Bắt đầu.');
    else if (q.loai === 'loi') { say(<><b>{q.ten}</b>{q.tru === 'X' ? ' · đình chỉ' : ` · trừ ${q.tru}`}</>); noi(q.ten || ''); }
    else if (q.loai === 'dung-dung') say('Đúng rồi');
    else if (q.loai === 'ghep-xong') { say('Đã ghép đúng ô, cho xe ra'); noi('Ghép xe thành công.'); }
    else if (q.loai === 'nguy') noi('Nguy hiểm!');
    else if (q.loai === 'lech') say('Đi lệch đường thi. Theo mũi tên, hoặc bấm Làm lại.');
    else if (q.loai === 'nhac' && q.ten) say(q.ten);
    else if (q.loai === 'ket') {
      const r = lab.current?.ketQua(); if (!r) return; noi(r.dat ? 'Chúc mừng, bạn đã đạt.' : 'Bạn chưa đạt.'); setTimeout(() => setKq({ ...r, loi: [...r.loi] }), 900);
      if (cheRef.current === 'thi') { submitAttempt({ version: 'sat-hach-lai-xe', score: Math.max(0, Math.round((r.diem / r.toiDa) * 100)), correct: r.dat ? 1 : 0, total: 1, durationMs: Math.round(r.t * 1000), details: { hang: ngu.current.h, phan: ngu.current.phan, loi: r.loi.map((x) => x.ma) } }); if (r.dat) markSpaceDone('sat-hach-lai-xe'); }
    }
  }, [say]);

  React.useEffect(() => {
    let huy = false;
    const start = () => {
      if (huy || lab.current || !box.current || !window.TiziaSatHach) return;
      try {
        lab.current = window.TiziaSatHach.create(box.current, {
          onHud: setHud, onTin: nhanTin, onVr: setCoVr, tenBai: (ma?: string) => (ma && dsRef.current?.bai.get(ma)?.ten) || '',
          onNhanh: (k: number, r: number, c: number, p: number, g: number, lai: number) => {
            const ghi = (e: HTMLElement | null, s: string) => { if (e && e.textContent !== s) e.textContent = s; };
            ghi(vKmh.current, String(Math.round(k))); ghi(vRpm.current, String(Math.round(r / 50) * 50));
            if (tua.current) tua.current.style.width = `${Math.min(100, (r / 6000) * 100)}%`; if (con.current) con.current.style.height = `${Math.round(c * 100)}%`; if (vl.current) vl.current.style.transform = `rotate(${Math.round(-lai * 150)}deg)`;
          },
        });
        setReady(true);
      } catch (e) { console.error(e); setLoi('Trình duyệt này không mở được đồ hoạ 3D (WebGL). Hãy thử Chrome, Edge hoặc Safari bản mới.'); }
    };
    if (!document.querySelector('script[type="importmap"]')) {
      const im = document.createElement('script'); im.type = 'importmap';
      im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
      document.head.appendChild(im);
    }
    window.addEventListener('tizia-sat-hach', start);
    if (window.TiziaSatHach) start();
    else if (!document.getElementById('tizia-sat-hach')) {
      const sc = document.createElement('script'); sc.id = 'tizia-sat-hach'; sc.type = 'module'; sc.src = '/sim3d/sat-hach/phong.js?v=1';
      sc.onerror = () => setLoi('Không tải được phần dựng hình 3D. Kiểm tra mạng rồi tải lại trang.'); document.head.appendChild(sc);
    }
    return () => { huy = true; window.removeEventListener('tizia-sat-hach', start); stopSpeaking(); lab.current?.dispose(); lab.current = null; setReady(false); };
  }, [nhanTin]);

  const x = ds?.hang.find((q) => q.hang === h), phanCo: Phan[] = x?.haiBanh ? ['hinh', 'tinh-huong'] : x?.baBanh ? ['hinh'] : ['hinh', 'duong'];
  const phanDung = phanCo.includes(phan) ? phan : 'hinh', lu = phanDung === 'duong' ? 'tt12' : phanDung === 'tinh-huong' ? 'tt108' : luat;
  const mo = React.useCallback((tuBai: number, cheMoi: Che) => {
    if (!lab.current || !ds || !x) return; setKq(null); stopSpeaking();
    const phut = phanDung === 'tinh-huong' ? 5 : phanDung === 'duong' ? 99 : ds.luat.find((l) => l.luat === lu)?.phut[h] || 20;
    try { lab.current.mo({ hang: { ...x, id: x.hang }, phan: phanDung, luat: lu, bang: ds.loi, phut, tuDong: tuDong && !!x.tuDong, che: cheMoi, tu: cheMoi === 'luyen' ? tuBai : 0 }); setDsBai((lab.current.trang?.san.moc || []).map((m) => m.ma)); } catch (e) { console.error(e); setLoi('Sân này chưa dựng được, hãy chọn hạng khác.'); }
  }, [ds, x, phanDung, lu, h, tuDong]);
  React.useEffect(() => { if (ready) mo(tu, che); }, [ready, mo, tu, che]);
  React.useEffect(() => { lab.current?.lenh('tro', tro); }, [tro, ready]);
  React.useEffect(() => { lab.current?.lenh('dan', dan); }, [dan, ready]);
  React.useEffect(() => { lab.current?.lenh('am', tieng); if (!tieng) stopSpeaking(); }, [tieng, ready]);

  const L = (k: string, v?: unknown) => lab.current?.lenh(k, v);
  const giu = (k: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); lab.current?.nhan(k, 1); },
    onPointerUp: () => lab.current?.nhan(k, 0), onPointerCancel: () => lab.current?.nhan(k, 0), onLostPointerCapture: () => lab.current?.nhan(k, 0), onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const keo = React.useRef<{ x: number; v: number } | null>(null);
  const banhLai = {
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); keo.current = { x: e.clientX, v: 0 }; lab.current?.nhan('vl', 0); },
    onPointerMove: (e: React.PointerEvent) => { if (keo.current) lab.current?.nhan('vl', Math.max(-1, Math.min(1, -(e.clientX - keo.current.x) / 82))); },
    onPointerUp: () => { keo.current = null; lab.current?.nhan('vl', null); }, onPointerCancel: () => { keo.current = null; lab.current?.nhan('vl', null); },
  };

  const u = hud, moTo = !!x?.haiBanh, auto = tuDong && !!x?.tuDong, bai = u ? ds?.bai.get(u.bai) : null, toiB = u ? ds?.bai.get(u.toiBai) : null, tt8 = lu === 'tt108', mau = che === 'mau';
  // nút nên bấm tiếp trước khi xuất phát
  const goi = !u || mau || u.xong ? '' : !u.no ? 'may' : !u.batDau ? (!moTo && !x?.baBanh && !u.day ? 'day' : (moTo && tt8 && !u.guong) ? 'guong' : ((moTo || x?.baBanh) && tt8 && !u.trai) ? 'ntrai' : ((moTo || x?.baBanh) && tt8 && !u.phai) ? 'nphai' : u.xi !== 1 && !x?.baBanh && !(moTo && !tt8) ? 'xi-trai' : u.hen ? '' : 'san-sang') : u.nguy && !u.khan ? 'khan' : !u.nguy && u.khan ? 'khan' : (u.so === 0 || u.so === 'P' || u.so === 'N') && !u.bai.endsWith('ket-thuc') ? 'so' : u.phanhTay && !moTo ? 'phanh-tay' : '';
  const viec = !u ? '' : u.nguy ? 'Dừng ngay và bật đèn khẩn cấp' : u.xong ? '' : !u.batDau ? ({ may: 'Đề máy', day: 'Thắt dây an toàn', guong: 'Chỉnh gương', ntrai: 'Ngoái nhìn bên trái', nphai: 'Ngoái nhìn bên phải', 'xi-trai': 'Bật xi nhan trái', 'san-sang': 'Bấm Sẵn sàng' } as Record<string, string>)[goi] || 'Chờ hiệu lệnh' : u.ghep === 2 ? 'Đã ghép xong, cho xe ra' : bai ? bai.lam : toiB ? `Tới: ${toiB.ten}` : '';
  const nut = (k: string, t: React.ReactNode, on: boolean, phu: string, mau2 = '') => <button key={k} type="button" className={`${css.nut} ${on ? css[mau2 || 'bat'] : ''} ${goi === k ? css.goi : ''}`} onClick={() => L(k)} aria-pressed={on} title={phu} disabled={mau} data-goi={goi === k || undefined}>{t}</button>;
  React.useEffect(() => { if (window.innerWidth <= 860) document.querySelector('[data-goi]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [goi]);
  const so: (number | string)[] = auto ? ['P', 'R', 'N', 'D'] : [...(moTo ? [] : ['R']), 0, 1, 2, 3, 4, ...(x && !['A1', 'B1'].includes(h) ? [5] : [])];
  const tenHinh = { hinh: 'Trong hình', duong: 'Trên đường', 'tinh-huong': 'Tình huống' };

  return (
    <SimShell
      full accent="#ffb62e" backHref="/space?domain=driving" backLabel="Trường Lái xe" title="Sát hạch lái xe"
      hint={<>Bàn phím: ← → đánh lái · ↑ ga · ↓ phanh · C côn · 1–5, R, 0 vào số (F, J tăng giảm) · Z X xi nhan · B dây an toàn · P phanh tay · H khẩn cấp · I đề máy · Q E ngoái nhìn · V đổi góc nhìn · K còi · Enter sẵn sàng. Cắm vô lăng hoặc tay cầm vào máy cũng lái được.</>}
      source={<>Hình thi và kích thước xe theo QCVN 15:2026/BCA. Điểm trừ theo Thông tư 12/2025/TT-BCA (áp dụng đến 28/02/2027) và Thông tư 108/2026/TT-BCA (nội dung mới từ 01/03/2027; bài tình huống hạng A1, A từ 01/01/2028). Cách xếp các hình trong sân và đoạn đường phố là minh hoạ, mỗi trung tâm bố trí khác nhau. Phần trên đường đang chấm theo Thông tư 12/2025.</>}
    >
      <div className={css.phong}>
        <div className={css.chon}>
          <div className={css.hang} role="group" aria-label="Hạng giấy phép lái xe">
            {NHOM.map((g, i) => <span key={i} className={css.cum}>{g.map((k) => <button key={k} type="button" className={k === h ? css.dang : ''} aria-pressed={k === h} title={ds?.hang.find((q) => q.hang === k)?.ten} onClick={() => { setH(k); setTu(0); }}>{k}</button>)}</span>)}
          </div>
          <div className={css.seg}>{phanCo.map((k) => <button key={k} type="button" className={k === phanDung ? css.dang : ''} onClick={() => { setPhan(k); setTu(0); }}>{tenHinh[k]}</button>)}</div>
          <div className={css.seg}>{([['luyen', 'Luyện'], ['thi', 'Thi thử'], ['mau', 'Xem mẫu']] as [Che, string][]).map(([k, t]) => <button key={k} type="button" className={k === che ? css.dang : ''} onClick={() => { setChe(k); setTu(0); }}>{t}</button>)}</div>
        </div>

        <div className={`${css.trang} ${u?.nguy ? css.nguy : ''} ${u?.batDau ? css.dangThi : ''}`}>
          <b className={css.ten}>{u?.nguy ? 'Nguy hiểm!' : bai ? bai.ten : u?.batDau ? 'Đi theo đường' : `Hạng ${h} · ${x?.ten || ''}`}</b>
          <span className={`${css.viec} ${toast ? css.nhac : ''}`} aria-live="polite">{toast || viec}</span>
          {u?.den ? <i className={`${css.den} ${css['den_' + u.den]}`} aria-label={`Đèn ${u.den}`} /> : null}
          {u && u.d !== null ? <span className={`${css.vach} ${u.d >= 0 && u.d <= 0.5 ? css.dung : ''}`}>{u.d >= 0 ? `Vạch ${u.d.toFixed(2).replace('.', ',')} m` : 'Quá vạch'}</span> : null}
          {che === 'luyen' && dsBai.length > 1 && !x?.baBanh && !x?.toanBo ? <select className={css.sel} value={tu} onChange={(e) => { setTu(Number(e.target.value)); e.target.blur(); }} aria-label="Bắt đầu từ bài">{dsBai.map((m, i) => <option key={i} value={i}>Từ bài {i + 1}. {ds?.bai.get(m)?.ten || m}</option>)}</select> : null}
          {phanDung === 'hinh' ? <select className={css.sel} value={luat} onChange={(e) => { setLuat(e.target.value); e.target.blur(); }} aria-label="Cách chấm">{ds?.luat.map((l) => <option key={l.luat} value={l.luat}>{l.luat === 'tt12' ? 'Chấm như hiện nay' : 'Chấm từ 1/3/2027'}</option>)}</select> : null}
          <span className={css.do}>{u ? gio(u.tg) : '00:00'}</span>
          <strong className={`${css.diem} ${u && u.diem < (x?.toanBo && phanDung === 'duong' ? 20 : 100) ? css.giam : ''}`}>{u?.diem ?? 100}</strong>
        </div>

        <div className={css.khung} ref={box} />
        {!ready || !ds ? <div className={css.cho}>{loi || 'Đang dựng sân…'}</div> : loi ? <div className={css.cho}>{loi}</div> : null}
        {kq ? (
          <div className={css.ket} role="dialog" aria-label="Kết quả">
            <div>
              <h2 className={kq.dat ? css.dat : css.truot}>{kq.dat ? `Đạt · ${kq.diem} điểm` : kq.loi.some((l) => l.tru === 'X') ? 'Bị đình chỉ' : `Chưa đạt · ${kq.diem} điểm`}</h2>
              <p>Hạng {h} · {tenHinh[phanDung]} · {gio(kq.t)}{kq.lyDo ? ` · ${kq.lyDo}` : ''}</p>
              {kq.loi.length ? <ul>{kq.loi.map((l, i) => <li key={i}><span>{ds?.bai.get(l.bai)?.ten || 'Trên sân'}</span><b>{l.ten}</b><em>{l.tru === 'X' ? 'đình chỉ' : `−${l.tru}`}</em></li>)}</ul> : <p>Không mắc lỗi nào.</p>}
              <div className={css.hangNut}>
                <SimButton primary onClick={() => mo(tu, che)}>Làm lại</SimButton>
                {!mau && kq.loi.length > 0 && !x?.toanBo && !x?.baBanh ? <SimButton onClick={() => { const i = dsBai.indexOf(kq.loi[kq.loi.length - 1].bai); setKq(null); setChe('luyen'); setTu(Math.max(0, i)); if (che === 'luyen' && tu === Math.max(0, i)) mo(Math.max(0, i), 'luyen'); }}>Luyện bài vừa sai</SimButton> : null}
                {che !== 'thi' ? <SimButton onClick={() => { setKq(null); setTu(0); setChe('thi'); }}>Thi thử</SimButton> : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className={css.lai}>
          <div className={css.volang} {...banhLai} aria-label="Vô lăng, kéo ngang để đánh lái"><div ref={vl}>
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="9" />{moTo ? <path d="M8 50h84" stroke="currentColor" strokeWidth="9" /> : <path d="M10 50h80M50 50v40" stroke="currentColor" strokeWidth="9" />}<circle cx="50" cy="50" r="11" fill="currentColor" /><path d="M46 3h8v11h-8z" fill="#ffb62e" /></svg>
          </div></div>
          <div className={css.giua}>
            <div className={css.dayNut}>
              {nut('may', u?.no ? 'Tắt máy' : 'Đề máy', !!u?.no, 'Phím I')}
              {!moTo && !x?.baBanh ? nut('day', 'Dây an toàn', !!u?.day, 'Phím B') : null}
              {moTo && tt8 ? nut('guong', 'Gương', !!u?.guong, 'Phím G') : null}
              {(moTo || x?.baBanh) && tt8 ? <><button type="button" className={`${css.nut} ${u?.trai ? css.bat : ''} ${goi === 'ntrai' ? css.goi : ''}`} {...giu('ntrai')} disabled={mau}>Nhìn trái</button><button type="button" className={`${css.nut} ${u?.phai ? css.bat : ''} ${goi === 'nphai' ? css.goi : ''}`} {...giu('nphai')} disabled={mau}>Nhìn phải</button></> : null}
              {nut('xi-trai', '◀ Xi nhan', u?.xi === 1, 'Phím Z', 'vang')}
              {!moTo && !x?.baBanh ? nut('khan', 'Khẩn cấp', !!u?.khan, 'Phím H', 'doNut') : null}
              {nut('xi-phai', 'Xi nhan ▶', u?.xi === -1, 'Phím X', 'vang')}
              {!moTo ? nut('phanh-tay', 'Phanh tay', !!u?.phanhTay, 'Phím P', 'doNut') : null}
              {!mau && u && !u.batDau && che !== undefined ? nut('san-sang', u.hen ? 'Chờ lệnh…' : 'Sẵn sàng', u.hen, 'Phím Enter') : null}
              <button type="button" className={`${css.nut} ${tieng ? css.bat : ''}`} aria-pressed={tieng} onClick={() => setTieng(!tieng)}>Âm thanh</button>
              <button type="button" className={css.nut} onClick={() => mo(tu, che)}>Làm lại</button>
            </div>
            <div className={css.dayNut}>
              <span className={css.dongHo}><b ref={vKmh}>0</b> km/h<i><u ref={tua} /></i><span ref={vRpm}>0</span></span>
              <span className={`${css.soXe} ${goi === 'so' ? css.goi : ''}`}>{so.map((k) => { const v = k === 'R' && !auto ? -1 : k; return <button key={k} type="button" className={u?.so === v ? css.dang : ''} onClick={() => L('so', v)} disabled={mau} aria-pressed={u?.so === v}>{k === 0 ? 'N' : k}</button>; })}</span>
              {x?.tuDong ? <button type="button" className={css.nut} onClick={() => setTuDong(!tuDong)} title="Đổi xe số sàn hoặc số tự động">{tuDong ? 'Số tự động' : 'Số sàn'}</button> : null}
              <button type="button" className={css.nut} onClick={() => L('nhin')} title="Phím V">{u?.nhin === 'trong' ? 'Từ ghế lái' : u?.nhin === 'sau' ? 'Sau xe' : 'Từ trên'}</button>
              {mau ? <button type="button" className={css.nut} onClick={() => L('nhanh', (u?.nhanh || 1) >= 4 ? 1 : (u?.nhanh || 1) * 2)}>Tốc độ ×{u?.nhanh || 1}</button> : null}
              {!mau && !auto && !['A1'].includes(h) ? <button type="button" className={`${css.nut} ${tro ? css.bat : ''}`} aria-pressed={tro} onClick={() => setTro(!tro)} title="Máy tự đạp và nhả côn">Trợ côn</button> : null}
              {che === 'luyen' ? <button type="button" className={`${css.nut} ${dan ? css.bat : ''}`} aria-pressed={dan} onClick={() => setDan(!dan)}>Mũi tên</button> : null}
              {coVr ? <button type="button" className={css.nut} onClick={() => lab.current?.vaoVr()}>Kính VR</button> : null}
            </div>
          </div>
          <div className={css.ban}>
            {!tro && !auto && !['A1'].includes(h) ? <button type="button" className={css.pedal} {...giu('con')} disabled={mau}><i ref={con} />Côn</button> : null}
            <button type="button" className={css.pedal} {...giu('phanh')} disabled={mau}>Phanh</button>
            <button type="button" className={`${css.pedal} ${css.ga}`} {...giu('ga')} disabled={mau}>Ga</button>
          </div>
        </div>
      </div>
    </SimShell>
  );
}
