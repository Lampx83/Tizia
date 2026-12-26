'use client';

import * as React from 'react';
import { SimButton, SimRange, SimShell, useSimToast } from '@/components/sim/SimShell';
import { fetchContent, markSpaceDone, submitAttempt } from '@/lib/sim';
import { CumHoa, FloralDiagram, Formula, Ovary, type Cat, type Phieu, type SoDo } from './figures';
import css from './phan-tich-hoa.module.css';

// Phòng "Phân tích hoa": mô hình 3D dựng bằng mã trong public/sim3d (flowers*.js, canh*.js, qua-hat*.js,
// flower-lab.js), số liệu và đáp án ở DB collection pharm-phan-tich-hoa.

type Dap = { doiXung: string | string[]; gioi: string; K?: string[]; C?: string[]; P?: string[]; A: string[]; G: string[]; bau: string; o: string[]; dinhNoan: string };
type Qua = { ten: string; mo: string; hat: string; dung?: string; dap: Record<string, string[]>; bo: Record<string, { ten: string; mo: string }>; luuY: string[]; nguon: string[] };
type Mau = {
  id: string; ten: string; la: string; ho: string; hoVi: string; lop: string; he?: string; mua: string; boPhanDung: string;
  mau: { id: string; ten: string }[]; canh?: { id: string; kieu: string; so: string; mo: string }; canhQua?: { id: string; kieu: string; so?: string; mo: string }; bo: Record<string, { ten: string; mo: string }>; dap: Dap; tkh?: string; epi?: boolean; phu?: { E?: string };
  vong?: Record<string, string>; so: SoDo; cat: Cat; dauHieu: string[]; luuY: string[]; nguon: string[]; qua?: Qua;
};
type Buoc = { id: number; goi?: string; a: [string, string | number]; b: [string, string | number] };
type Khoa = { id: string; loai: 'khoa'; buoc: Buoc[] };
type Part = { part: string; w: string; total: number; out: number; n: number };
type Pick = { part: string; w: string; on: string | null; out: boolean; fixed: boolean } | null;
type Lab = {
  load(id: string, labels: Record<string, string>): { parts: Part[]; cm: number }; setTool(t: string): void; view(v: string): void; cut(on: boolean | 'ngang'): void;
  explode(v: number): void; pluckWhorl(w?: string): number; reset(): void; image(): string; dispose(): void;
};
declare global { interface Window { TiziaFlowerLab?: { create(el: HTMLElement, cb: object): Lab } } }

const VONG: Record<string, string> = { E: 'Đài phụ', B: 'Lá bắc', K: 'Đài', P: 'Bao hoa', C: 'Tràng', A: 'Nhị', D: 'Đĩa mật', G: 'Nhụy' };
const VONG_QUA: Record<string, string> = { B: 'Mày hoa', K: 'Bao hoa còn lại', Q1: 'Vỏ quả', Q2: 'Vỏ quả giữa', Q3: 'Phần trong', Q4: 'Vách, trục', X1: 'Phần phụ của hạt', X2: 'Hạt, vỏ hạt', X3: 'Nội nhũ, ngoại nhũ', X4: 'Cây mầm' };
const TREN_CANH: Record<string, string> = { hoa: 'Hoa đã nở', 'hoa-duc': 'Hoa đực', 'hoa-cai': 'Hoa cái', nu: 'Nụ', la: 'Lá', truc: 'Trục mang hoa', mau: 'Mấu trên trục', cuong: 'Cuống hoa', 'tan-con': 'Tán con', 'cuong-la': 'Cuống lá', qua: 'Quả non', 'la-bac': 'Lá bắc', 'tua-cuon': 'Tua cuốn', 'choi-la': 'Chồi ngọn, lá non', gai: 'Gai ở nách lá', 'mat-nuoc': 'Mặt nước', coc: 'Cọc cho dây quấn', 'be-chia': 'Bẹ chìa (lá kèm dính thành ống)', 'la-kem': 'Lá kèm', cu: 'Rễ củ, thân rễ', mo: 'Mo', than: 'Thân', re: 'Rễ', 'be-la': 'Bẹ lá', nhanh: 'Nhánh của cụm hoa', 'seo-mo': 'Vết sẹo của mo đã rụng', guong: 'Gương sen xanh (đế hoa lớn lên)', 'guong-non': 'Gương sen non, cánh vừa rụng', 'guong-gia': 'Gương sen già', giot: 'Giọt nước đọng trên lá' };
// Trên cành mang quả, vài bộ phận đổi tên so với lúc còn hoa
const TREN_CANH_QUA: Record<string, string> = { ...TREN_CANH, 'qua-chin': 'Quả chín', 'qua-non': 'Quả non', cuong: 'Cuống quả', truc: 'Trục mang quả', dai: 'Đài khô còn lại', dau: 'Đế và tổng bao còn lại', mo: 'Phần mo khô còn lại', 'la-bac': 'Lá bắc khô', 'nhanh-kho': 'Đầu nhánh, chỗ hoa đực đã rụng' };
const LUA: Record<string, [string, string][]> = {
  doiXung: [['deu', 'Hoa đều *'], ['khong-deu', 'Hoa không đều ↑']],
  gioi: [['luong', 'Lưỡng tính ⚥'], ['duc', 'Đực ♂'], ['cai', 'Cái ♀']],
  bh: [['kc', 'Có đài và tràng'], ['p', 'Giống nhau, bao hoa (P)']],
  bau: [['tren', 'Bầu trên'], ['duoi', 'Bầu dưới'], ['giua', 'Bầu giữa']],
  dinhNoan: [['trung-tru', 'Trung trụ'], ['ben', 'Bên (vách bầu)'], ['mep', 'Mép'], ['day', 'Gốc (đáy)'], ['noc', 'Nóc (treo)']],
};
const TKH: Record<string, string> = { van: 'vặn', 'van-manh': 'van', lop: 'lợp', co: 'cờ' };
const CAU: { k: keyof Phieu; hoi: string; goi: string }[] = [
  { k: 'doiXung', hoi: 'Đối xứng', goi: 'Nhìn từ trên: có mấy mặt phẳng chia hoa thành hai nửa giống nhau?' },
  { k: 'gioi', hoi: 'Giới tính', goi: 'Có đủ cả nhị và nhụy không?' },
  { k: 'bh', hoi: 'Đài và tràng', goi: 'Hai vòng ngoài khác nhau, hay giống nhau?' },
  { k: 'K', hoi: 'Đài (K)', goi: 'Đếm lá đài. Dính nhau thì ghi trong ngoặc.' },
  { k: 'C', hoi: 'Tràng (C)', goi: 'Gắp ra: rời từng cánh hay ra cả khối?' },
  { k: 'P', hoi: 'Bao hoa (P)', goi: 'Đếm số phiến từng vòng.' },
  { k: 'A', hoi: 'Bộ nhị (A)', goi: 'Đếm nhị. Trên 10 thì ghi ∞. Dính nhau thì ghi trong ngoặc.' },
  { k: 'G', hoi: 'Lá noãn (G)', goi: 'Đếm số núm, số thuỳ bầu; xem mặt cắt ngang.' },
  { k: 'bau', hoi: 'Vị trí bầu', goi: 'Bổ dọc hoa: bầu nằm trên hay dưới chỗ đính đài, tràng?' },
  { k: 'o', hoi: 'Số ô của bầu', goi: 'Đếm trên mặt cắt ngang.' },
  { k: 'dinhNoan', hoi: 'Đính noãn', goi: 'Noãn bám vào đâu: trục giữa, vách, mép, gốc hay nóc?' },
];
const LUA_QUA: Record<string, [string, string][]> = {
  loai: [['hach', 'Quả hạch'], ['mong', 'Quả mọng'], ['cam', 'Quả loại cam'], ['bi', 'Quả loại bí'], ['dai', 'Quả đại'], ['dau', 'Quả loại đậu'], ['cai', 'Quả loại cải'], ['hop', 'Quả hộp'], ['nang', 'Quả nang'], ['be', 'Quả đóng (quả bế)'], ['be-doi', 'Quả đóng đôi'], ['hach-nho', 'Bốn quả hạch nhỏ'], ['thoc', 'Quả thóc'], ['tu', 'Quả tụ'], ['kep', 'Quả kép']],
  vo: [['kho', 'Khô (quả khô)'], ['nac', 'Nạc, mọng nước (quả thịt)']],
  mo: [['co', 'Tự mở'], ['khong', 'Không tự mở']],
  soHat: [['1', '1 hạt'], ['2', '2 hạt'], ['vai', 'Vài hạt (3–5)'], ['nhieu', 'Nhiều hạt']],
  phu: [['khong', 'Không có'], ['mong', 'Mồng'], ['mao', 'Mào'], ['the-dau', 'Thể dầu'], ['canh', 'Cánh'], ['ao-hat', 'Áo hạt'], ['long', 'Lông']],
  noiNhu: [['co', 'Có'], ['khong', 'Không có']],
  laMam: [['1', '1 lá mầm'], ['2', '2 lá mầm']],
};
const CAU_QUA: { k: string; hoi: string; goi: string }[] = [
  { k: 'loai', hoi: 'Loại quả', goi: 'Tách tầng rồi xem: vỏ có mấy lớp, nứt thành mấy mảnh?' },
  { k: 'vo', hoi: 'Vỏ quả khi chín', goi: 'Cắt ngang: vỏ mỏng khô hay dày, mọng nước?' },
  { k: 'mo', hoi: 'Cách mở', goi: 'Chín rồi, hạt có tự ra ngoài được không?' },
  { k: 'soHat', hoi: 'Số hạt một quả', goi: 'Đếm khi bổ dọc hoặc tách tầng.' },
  { k: 'phu', hoi: 'Phần phụ của hạt', goi: 'Chuyển sang Hạt: ngoài vỏ hạt còn lớp hay viền nào không?' },
  { k: 'noiNhu', hoi: 'Nội nhũ', goi: 'Bổ dọc hạt: quanh cây mầm còn lớp dự trữ riêng không?' },
  { k: 'laMam', hoi: 'Số lá mầm', goi: 'Tách tầng hạt rồi đếm.' },
];
// đường đi đúng trong khoá tới một họ: danh sách bước, phần tử cuối là tên họ
const duongToi = (k: Khoa | null, ho: string, tu: string | number = 1): (string | number)[] | null => {
  if (typeof tu === 'string') return tu === ho ? [tu] : null;
  const b = k?.buoc.find((x) => x.id === tu); if (!b) return null;
  for (const [, d] of [b.a, b.b]) { const r = duongToi(k, ho, d); if (r) return [tu, ...r]; }
  return null;
};
const chuan = (m: Mau): Phieu => ({ doiXung: [m.dap.doiXung].flat()[0], gioi: m.dap.gioi, bh: m.dap.P ? 'p' : 'kc', K: m.dap.K?.[0], C: m.dap.C?.[0], P: m.dap.P?.[0], A: m.dap.A[0], G: m.dap.G[0], bau: m.dap.bau, o: m.dap.o[0], dinhNoan: m.dap.dinhNoan });
const dung = (m: Mau, k: keyof Phieu, v?: string) => {
  if (!v) return false; const c = chuan(m); if (k === 'bh') return v === c.bh;
  const d = m.dap[k as keyof Dap]; return Array.isArray(d) ? d.includes(v) : d === v;
};
const hoiCua = (p: Phieu) => CAU.filter((c) => (c.k === 'K' || c.k === 'C' ? p.bh !== 'p' : c.k === 'P' ? p.bh === 'p' : true));
const tron = <T,>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export default function Page() {
  const [items, setItems] = React.useState<Mau[] | null>(null);
  const [khoa, setKhoa] = React.useState<Khoa | null>(null);
  const [id, setId] = React.useState(''); const [mauId, setMauId] = React.useState('');
  const [an, setAn] = React.useState(false);
  const [parts, setParts] = React.useState<Part[]>([]); const [phanCanh, setPhanCanh] = React.useState<string[]>([]); const [pick, setPick] = React.useState<Pick>(null);
  const [tool, setTool] = React.useState('xem'); const [cut, setCut] = React.useState(false); const [ngang, setNgang] = React.useState(false); const [no, setNo] = React.useState(0);
  const [p, setP] = React.useState<Phieu>({}); const [dia, setDia] = React.useState(''); const [dias, setDias] = React.useState<Mau[]>([]);
  const [duong, setDuong] = React.useState<number[]>([1]); const [hoKq, setHoKq] = React.useState('');
  const [cham, setCham] = React.useState(false); const [xong, setXong] = React.useState<string[]>([]);
  const [loi, setLoi] = React.useState(''); const [ready, setReady] = React.useState(false);
  const [the, setThe] = React.useState<'phieu' | 'khoa' | 'dia' | 'tach' | 'kq'>('phieu');
  const [q, setQ] = React.useState<Record<string, string>>({}); const [chamQ, setChamQ] = React.useState(false); const [theQ, setTheQ] = React.useState<'phieu' | 'tach' | 'kq'>('phieu');
  const [toast, say] = useSimToast(4200);
  const box = React.useRef<HTMLDivElement>(null), lab = React.useRef<Lab | null>(null), t0 = React.useRef(Date.now());
  const sBar = React.useRef<HTMLElement>(null), sTxt = React.useRef<HTMLSpanElement>(null);
  const m = items?.find((x) => x.id === id) || null;
  const hangMau = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => { const h = hangMau.current, e = h?.querySelector<HTMLElement>(`.${css.segOn}`); if (h && e) h.scrollLeft += e.getBoundingClientRect().left - h.getBoundingClientRect().left - (h.clientWidth - e.offsetWidth) / 2; }, [mauId]);

  React.useEffect(() => {
    fetchContent<Mau | Khoa>('pharm-phan-tich-hoa').then((all) => {
      const hoa = all.filter((x): x is Mau => 'dap' in x);
      if (!hoa.length) { setLoi('Chưa tải được dữ liệu mẫu hoa. Hãy tải lại trang.'); return; }
      setItems(hoa); setKhoa((all.find((x) => 'loai' in x) as Khoa) || null);
      // mở thẳng một loài từ nơi khác: /phan-tich-hoa?hoa=dau-tam
      const xin = new URLSearchParams(window.location.search).get('hoa'), dau = hoa.find((x) => x.id === xin) || hoa[0];
      setId(dau.id); setMauId(dau.id);
    });
  }, []);

  // nạp động cơ 3D (module tĩnh, dùng importmap)
  React.useEffect(() => {
    let huy = false;
    const start = () => {
      if (huy || lab.current || !box.current || !window.TiziaFlowerLab) return;
      try {
        lab.current = window.TiziaFlowerLab.create(box.current, {
          onPick: setPick, onChange: (i: { parts: Part[]; phan: string[] }) => { setParts(i.parts); setPhanCanh(i.phan); },
          onScale: (pxCm: number) => {
            const nice = [20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].find((c) => c * pxCm <= 130) || 0.01;
            if (sBar.current) sBar.current.style.width = nice * pxCm + 'px';
            if (sTxt.current) sTxt.current.textContent = nice >= 1 ? nice + ' cm' : String(nice * 10).replace('.', ',') + ' mm';
          },
        });
        setReady(true);
      } catch { setLoi('Trình duyệt này không mở được đồ hoạ 3D (WebGL). Hãy thử Chrome, Edge hoặc Safari bản mới.'); }
    };
    if (!document.querySelector('script[type="importmap"]')) {
      const im = document.createElement('script'); im.type = 'importmap';
      im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
      document.head.appendChild(im);
    }
    window.addEventListener('tizia-flower-lab', start);
    if (window.TiziaFlowerLab) start();
    else if (!document.getElementById('tizia-flower-lab')) {
      const sc = document.createElement('script'); sc.id = 'tizia-flower-lab'; sc.type = 'module'; sc.src = '/sim3d/flower-lab.js?v=21';
      sc.onerror = () => setLoi('Không tải được phần dựng hình 3D. Kiểm tra mạng rồi tải lại trang.'); document.head.appendChild(sc);
    }
    return () => { huy = true; window.removeEventListener('tizia-flower-lab', start); lab.current?.dispose(); lab.current = null; setReady(false); };
  }, []);

  React.useEffect(() => {
    if (!ready || !mauId || !lab.current) return;
    const quaHat = /:(qua|qua-gia|hat)$/.test(mauId);
    setPick(null); setCut(false); setNo(0); if (quaHat) setNgang(false); if (/:canh(-qua)?$|^tieu-hoi:cum$/.test(mauId)) { setTool('xem'); setNgang(false); }
    try { lab.current.load(mauId, an ? { E: 'Vòng 1', B: 'Vòng', K: 'Vòng', P: 'Vòng', C: 'Vòng', A: 'Vòng', D: 'Vòng', G: 'Vòng trong cùng' } : quaHat ? VONG_QUA : { ...VONG, ...items?.find((x) => x.id === id)?.vong }); } catch { setLoi('Mẫu này chưa dựng được, hãy chọn mẫu khác.'); }
  }, [ready, mauId, an, id, items]);
  React.useEffect(() => { lab.current?.setTool(tool); }, [tool, ready]);

  const mo = React.useCallback((x: Mau, blind: boolean) => {
    setId(x.id); setMauId(x.id); setAn(blind); setP({}); setDia(''); setDuong([1]); setHoKq(''); setCham(false); setNgang(false); setThe('phieu'); setQ({}); setChamQ(false); setTheQ('phieu'); t0.current = Date.now();
  }, []);
  const theoTen = React.useMemo(() => (items || []).slice().sort((a, b) => a.ten.localeCompare(b.ten, 'vi')), [items]);
  const mauAnDanh = () => { if (items) mo(tron(items.filter((x) => x.id !== id))[0], true); };
  React.useEffect(() => { if (!items || !m) return; const ho = new Set([m.ho]); setDias(tron([m, ...tron(items).filter((x) => !ho.has(x.ho) && ho.add(x.ho)).slice(0, 3)])); /* mỗi họ một hoa đồ: hai loài cùng họ có khi giống hệt nhau */ }, [items, m]);

  const luaCua = React.useMemo(() => {
    const u: Record<string, [string, string][]> = { ...LUA };
    (['K', 'C', 'P', 'A', 'G', 'o'] as const).forEach((k) => { const s = new Set<string>(); items?.forEach((x) => (x.dap[k] || []).forEach((v) => s.add(v))); u[k] = [...s].sort((a, b) => a.replace(/[()]/g, '').localeCompare(b.replace(/[()]/g, ''), 'vi', { numeric: true })).map((v) => [v, v]); });
    return u;
  }, [items]);

  const cau = hoiCua(p), du = cau.every((c) => p[c.k]) && !!dia && !!hoKq;
  const diem = () => { if (!m) return { ok: 0, all: 1 }; const ok = cau.filter((c) => dung(m, c.k, p[c.k])).length + (dia === m.id ? 1 : 0) + (hoKq === m.ho ? 1 : 0); return { ok, all: cau.length + 2 }; };
  const chamBai = () => {
    if (!m) return; const { ok, all } = diem(), score = Math.round((ok / all) * 100); setCham(true); setTool('xem'); setThe('kq');
    say(`${score >= 70 ? '🌸 Đạt' : 'Chưa đạt'}: đúng ${ok}/${all} mục.`);
    submitAttempt({ version: 'phan-tich-hoa', score, correct: ok, total: all, durationMs: Date.now() - t0.current, details: { mau: m.id, anDanh: an } });
    if (score >= 70) { markSpaceDone('phan-tich-hoa'); setXong((x) => (x.includes(m.id) ? x : [...x, m.id])); }
  };
  const laQua = /:(qua|qua-gia|hat)$/.test(mauId), qh = laQua ? m?.qua || null : null, laHat = mauId.endsWith(':hat');
  const cauQ = CAU_QUA.filter((c) => m?.qua?.dap[c.k]), daQ = cauQ.filter((c) => q[c.k]).length, okQ = cauQ.filter((c) => m?.qua?.dap[c.k].includes(q[c.k])).length;
  const chamQua = () => {
    if (!m) return; const score = Math.round((okQ / cauQ.length) * 100); setChamQ(true); setTool('xem'); setTheQ('kq');
    say(`${score >= 70 ? 'Đạt' : 'Chưa đạt'}: đúng ${okQ}/${cauQ.length} mục.`);
    submitAttempt({ version: 'phan-tich-hoa', score, correct: okQ, total: cauQ.length, durationMs: Date.now() - t0.current, details: { mau: m.id, phan: 'qua-hat' } });
    if (score >= 70) markSpaceDone('phan-tich-hoa');
  };
  const boCua = (x: string) => (laQua ? m?.qua?.bo[x] : m?.bo[x]);
  const catNgang = () => { if (!laQua) { setNgang(!ngang); return; } lab.current?.cut(ngang ? false : 'ngang'); setNgang(!ngang); setCut(false); };
  const catDoc = () => { lab.current?.cut(!cut); setCut(!cut); if (laQua) setNgang(false); };
  const coQua = !!m?.canhQua && m.canhQua.id === mauId, cum = coQua ? m!.canhQua! : m?.canh?.id === mauId ? m.canh : null, canh = !!cum, nhanCanh = coQua ? TREN_CANH_QUA : TREN_CANH;
  const hien = !an || cham, bo = canh && pick && nhanCanh[pick.part] ? { ten: nhanCanh[pick.part], mo: '' } : pick ? boCua(pick.part) : null, buoc = khoa?.buoc.find((b) => b.id === duong[duong.length - 1]);
  const chonKhoa = (d: string | number) => { if (typeof d === 'number') setDuong((x) => [...x, d]); else setHoKq(d); };
  // các lựa chọn đã bấm trong khoá, và bước đầu tiên lệch với mẫu (chỉ báo khi tên loài đang hiện)
  const daChon = [...duong.slice(1), ...(hoKq ? [hoKq] : [])].map((toi, i) => { const b = khoa?.buoc.find((x) => x.id === duong[i]); return !b ? '' : b.a[1] === toi ? b.a[0] : /^Không như vậy/.test(b.b[0]) ? `Không phải: ${b.a[0].charAt(0).toLowerCase()}${b.a[0].slice(1)}` : b.b[0]; });
  const hoSai = !!hoKq && !!m && hien && hoKq !== m.ho, hoTen = (h: string) => items?.find((x) => x.ho === h)?.hoVi || h;
  const dungDuong = hoSai && m ? duongToi(khoa, m.ho) : null, buocSai = dungDuong ? [...duong.slice(1), hoKq].findIndex((x, i) => x !== dungDuong[i + 1]) : -1;
  // khoá ra họ sai (chưa chấm): mở lại đúng bước lệch đầu tiên để chọn lại, bỏ các bước sau nó vì đã đi nhầm nhánh
  const suaLai = hoSai && !cham && buocSai >= 0 ? khoa?.buoc.find((b) => b.id === duong[buocSai]) : undefined;
  const chonLai = (d: string | number) => { const dau = duong.slice(0, buocSai + 1); if (typeof d === 'number') { setDuong([...dau, d]); setHoKq(''); } else { setDuong(dau); setHoKq(d); } };
  const veBuoc = (i: number) => { setHoKq(''); setDuong(duong.slice(0, i + 1)); };
  const vongCon = [...new Map(parts.map((x) => [x.w, x])).keys()], kq = diem();
  const nut = (v: string, t: string) => <SimButton key={v} onClick={() => lab.current?.view(v)}>{t}</SimButton>;

  const daDien = cau.filter((c) => p[c.k]).length;
  const cacThe = [['phieu', `Phiếu ${daDien}/${cau.length}`], ['khoa', hoSai ? 'Khoá: xem lại' : hoKq ? `Khoá: ${hoKq}` : 'Khoá định họ'], ['dia', dia ? 'Hoa đồ ✓' : 'Hoa đồ'], ['tach', 'Bộ phận'], ...(cham ? [['kq', 'Kết quả']] : [])] as [typeof the, string][];

  const cacTheQ = [['phieu', `Phiếu quả và hạt ${daQ}/${cauQ.length}`], ['tach', 'Bộ phận'], ...(chamQ ? [['kq', 'Kết quả']] : [])] as [typeof theQ, string][];
  const tab = laQua ? theQ : the;

  return (
    <SimShell full accent="#f08bb4" backHref="/space?b=garden&domain=pharmacy" backLabel="Vườn dược liệu" title="🌸 Phân tích hoa"
      status={laQua ? (chamQ ? { text: `${okQ}/${cauQ.length} mục đúng`, tone: okQ / cauQ.length >= 0.7 ? 'ok' : 'warn' } : undefined) : cham ? { text: `${kq.ok}/${kq.all} mục đúng`, tone: kq.ok / kq.all >= 0.7 ? 'ok' : 'warn' } : undefined} toast={toast}
      hint={<>Chọn một mẫu, xoay để quan sát, dùng kẹp tách từng vòng từ ngoài vào trong, bổ dọc và cắt ngang bầu. Mỗi loài còn có Quả và Hạt để bổ dọc, cắt ngang, tách lớp và điền phiếu riêng. Sau đó điền phiếu, chọn hoa đồ và tra khoá để định họ. Gạch dưới chữ G là bầu trên, gạch trên là bầu dưới; ngoặc đơn là dính liền; ∞ là trên 10.</>}
      source={<><b>Đáp án, thuật ngữ và ký hiệu:</b> <i>Giáo trình Lý thuyết Thực vật dược</i>, Trường Cao đẳng Y tế Hà Nội, NXB Y học. <b>Kích thước, chi tiết từng loài:</b> Flora of China; Watson &amp; Dallwitz, <i>The Families of Flowering Plants</i>; riêng dâm bụt có thêm Flora of North America. Mô hình 3D dựng theo số đo trong các mô tả này; độ cong, sắc độ và số hạt phấn là phần vẽ thêm cho giống mẫu tươi.</>}>
      <div className={css.room}>
        <div className={css.stage}>
          <div className={css.top}>
            {m ? <div className={css.name}>
              <select className={css.chon} aria-label="Chọn mẫu hoa" value={an ? '_an' : id} onChange={(e) => { const x = items?.find((y) => y.id === e.target.value); if (x) mo(x, false); else mauAnDanh(); }}>
                <option value="_an">Mẫu ẩn danh</option>
                <optgroup label="Chọn loài">{theoTen.map((x) => <option key={x.id} value={x.id}>{x.ten}{xong.includes(x.id) ? ' ✓' : ''}</option>)}</optgroup>
              </select>
              {an ? <button type="button" className={css.doi} onClick={mauAnDanh}>Đổi mẫu khác</button> : null}
              {hien ? <i>{an ? `${m.ten}, ` : ''}{m.la}</i> : null}
              <span className={css.seg} ref={hangMau}>{(hien ? m.mau : m.mau.slice(0, 2)).map((v) => <button key={v.id} type="button" className={mauId === v.id ? css.segOn : ''} onClick={() => setMauId(v.id)}>{v.ten}</button>)}</span>
            </div> : null}
          </div>

          <div className={css.giua}>
            <div className={css.khung}>
              <div ref={box} className={css.canvas} aria-label="Mô hình 3D, kéo để xoay" />
              {loi || !ready || !items ? <div className={css.cover}>{loi || 'Đang dựng mô hình…'}</div> : null}
            </div>
            {ngang && m && !laQua ? <div className={css.ovary}><svg viewBox="-110 -110 220 220" width={190} height={190} role="img" aria-label="Sơ đồ mặt cắt ngang bầu"><Ovary cat={m.cat} r={98} start={m.so.G?.start} /></svg>Mặt cắt ngang bầu{m.cat.gia ? ' (nét đứt: vách giả)' : ''}</div> : null}
          </div>

          <div className={css.chu}>
            <div className={css.scale}><span ref={sTxt} /><i ref={sBar} /></div>
            <div className={css.info} aria-live="polite">{pick ? <><b>{hien ? bo?.ten || VONG[pick.w] || VONG_QUA[pick.w] || 'Bộ phận' : 'Bộ phận chưa đặt tên'}</b> {hien ? bo?.mo : 'Hãy tự xác định đây là vòng nào.'}{pick.on && hien && !laQua ? <span className={css.muted}> Đính trên {m?.bo[pick.on]?.ten.toLowerCase()}.</span> : null}</> : cum ? <><b>{cum.kieu}</b> {hien ? cum.mo : null}</> : qh && hien ? (laHat ? <><b>Hạt</b> {qh.hat}</> : <><b>{chamQ ? qh.ten : 'Quả'}</b> {qh.mo}</>) : <span className={css.muted}>Chạm vào một bộ phận để xem tên.</span>}</div>
          </div>

          <div className={`${css.tools} ${cum ? css.toolsCanh : ''}`}>
            {cum ? (cum.so ? <div className={css.cum}><CumHoa so={cum.so} /></div> : null) : <div className={css.bar}>
              <SimButton primary={tool === 'xem'} onClick={() => setTool('xem')}>👆 Xem</SimButton>
              <SimButton primary={tool === 'gap'} onClick={() => { setTool('gap'); say('Chạm vào từng bộ phận để gắp ra bảng. Chạm vào bộ phận trên bảng để đặt lại.'); }}>🥢 Kẹp gắp</SimButton>
              <SimButton primary={cut} onClick={catDoc}>🔪 Bổ dọc</SimButton>
              <SimButton primary={ngang} onClick={catNgang}>⭕ {laQua ? 'Cắt ngang' : 'Cắt ngang bầu'}</SimButton>
              <SimButton onClick={() => { lab.current?.reset(); lab.current?.explode(0); setNo(0); if (laQua && (cut || ngang)) { lab.current?.cut(false); setCut(false); setNgang(false); } }}>Lắp lại</SimButton>
            </div>}
            <div className={css.bar}>
              {nut('hoa', 'Chính')}{nut('tren', 'Từ trên')}{nut('nghieng', 'Bên')}{canh || laQua ? null : nut('bau', 'Cận bầu')}{parts.some((x) => x.out) ? nut('khay', 'Bảng') : null}
              {canh ? null : <div className={css.slider}><SimRange label="Tách tầng" value={no} min={0} max={100} unit="%" onChange={(v) => { setNo(v); lab.current?.explode(v / 100); }} /></div>}
            </div>
          </div>
        </div>

        <aside className={css.side}>
          <div className={css.tabs} role="tablist">{laQua ? cacTheQ.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={theQ === k} onClick={() => setTheQ(k)}>{t}</button>) : cacThe.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={the === k} onClick={() => setThe(k)}>{t}</button>)}</div>
          <div className={css.pane}>
            {qh && tab === 'phieu' ? cauQ.map((c) => { const ok = chamQ ? qh.dap[c.k].includes(q[c.k]) : null; return (
              <label key={c.k} title={c.goi} className={`${css.row} ${ok === true ? css.okRow : ok === false ? css.badRow : ''}`}>
                <span>{c.hoi}</span>
                <select value={q[c.k] || ''} disabled={chamQ} onChange={(e) => setQ({ ...q, [c.k]: e.target.value })}><option value="">Chọn…</option>{LUA_QUA[c.k].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                {ok === false ? <span className={css.verdict}>Đáp án: {LUA_QUA[c.k].find(([v]) => v === qh.dap[c.k][0])?.[1]}</span> : !q[c.k] && !chamQ && cauQ.find((x) => !q[x.k])?.k === c.k ? <small className={css.goi}>{c.goi}</small> : null}
              </label>); }) : null}
            {qh && tab === 'kq' && chamQ && m ? <>
              <p className={css.text}><b>{qh.ten}.</b> {qh.mo}</p>
              <p className={css.text}><b>Hạt.</b> {qh.hat}</p>
              {qh.dung ? <p className={css.text}><b>Bộ phận dùng làm thuốc:</b> {qh.dung}.</p> : null}
              <p className={css.text}><b>Lưu ý</b></p><ul className={css.list}>{qh.luuY.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className={css.muted}>Nguồn: {qh.nguon.join('; ')}.</p>
            </> : null}

            {!laQua && the === 'phieu' ? <>
              {m && mauId !== m.id ? <p className={css.text}>Phiếu này dùng cho mục <b>Hoa</b>.</p> : null}
              {cau.map((c) => { const ok = cham && m ? dung(m, c.k, p[c.k]) : null, dd = m ? chuan(m)[c.k] : undefined; return (
                <label key={c.k} title={c.goi} className={`${css.row} ${ok === true ? css.okRow : ok === false ? css.badRow : ''}`}>
                  <span>{c.hoi}</span>
                  <select value={p[c.k] || ''} disabled={cham} onChange={(e) => setP({ ...p, [c.k]: e.target.value || undefined })}><option value="">Chọn…</option>{luaCua[c.k]?.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                  {ok === false ? <span className={css.verdict}>{dd ? <>Đáp án: {luaCua[c.k]?.find(([v]) => v === dd)?.[1] || dd}</> : 'Hoa này không tách theo cách đã chọn ở mục Đài và tràng.'}</span> : !p[c.k] && !cham && cau.find((x) => !p[x.k])?.k === c.k ? <small className={css.goi}>{c.goi}</small> : null}
                </label>); })}
              <div className={css.formula}><Formula p={p} /></div>
            </> : null}

            {!laQua && the === 'khoa' ? <>
              {hoKq && m ? <>
                <p className={css.text}>{!hien ? <>Theo các lựa chọn của bạn: <b>{hoKq}</b> ({hoTen(hoKq)}).</>
                  : hoSai ? <><b>{m.ten} không thuộc {hoTen(hoKq)}.</b> {suaLai ? `Xem lại từ bước ${buocSai + 1}.` : buocSai >= 0 ? `Bước ${buocSai + 1} chọn chưa đúng.` : null}{cham ? ` Mẫu này thuộc ${m.hoVi} (${m.ho}).` : null}</>
                    : <>Đúng: {m.ten} thuộc <b>{m.ho}</b>, {m.hoVi}.</>}</p>
                <ol className={css.duong}>{(suaLai ? daChon.slice(0, buocSai) : daChon).map((t, i) => <li key={i}><button type="button" disabled={cham} className={i === buocSai ? css.duongSai : ''} onClick={() => veBuoc(i)}>{t}</button></li>)}</ol>
                {suaLai ? <><p className={css.text}><b>Bước {buocSai + 1}.</b> {suaLai.goi || 'Hoa của bạn thuộc bên nào?'}</p>{[suaLai.a, suaLai.b].map(([t, d]) => { const cu = d === (duong[buocSai + 1] ?? hoKq); return <SimButton key={t} disabled={cu} className={`${css.keyBtn} ${cu ? css.keySai : ''}`} onClick={() => chonLai(d)}>{t}{cu ? <small>Đã chọn, chưa đúng</small> : null}</SimButton>; })}</> : null}
              </>
                : buoc ? <><p className={css.muted}>Bước {duong.length}. {buoc.goi || 'Hoa của bạn thuộc bên nào?'}</p>{[buoc.a, buoc.b].map(([t, d]) => <SimButton key={t} className={css.keyBtn} onClick={() => chonKhoa(d)}>{t}</SimButton>)}</> : null}
              {(duong.length > 1 || hoKq) && !suaLai ? <div className={css.bar}><SimButton disabled={cham} onClick={() => { if (hoKq) setHoKq(''); else setDuong(duong.slice(0, -1)); }}>← Bước trước</SimButton></div> : null}
            </> : null}

            {!laQua && the === 'dia' ? <>
              <div className={css.dias}>{dias.map((x, i) => <button key={x.id} type="button" disabled={cham} aria-pressed={dia === x.id} className={`${css.dia} ${dia === x.id ? css.diaOn : ''} ${cham && m && x.id === m.id ? css.diaOk : ''} ${cham && m && dia === x.id && x.id !== m.id ? css.diaBad : ''}`} onClick={() => setDia(x.id)}><FloralDiagram so={x.so} cat={x.cat} size={170} label={`Hoa đồ ${i + 1}`} /></button>)}</div>
              <details className={css.muted}><summary>Chú giải</summary>Chấm tròn phía trên: trục mang hoa. Tam giác dẹp dưới cùng: lá bắc. Tam giác dẹp màu lục: lá đài. Lưỡi liềm hồng: cánh hoa hoặc bao hoa. Vàng: nhị, hình chữ B là bao phấn hai ô, chữ D là một ô. Giữa: mặt cắt bầu, vòng tròn nhỏ là noãn. Đường tròn mảnh nối các phần: dính nhau. Vạch nối nhị với tràng: nhị đính trên tràng. Dấu ×: nhị tiêu giảm.</details>
            </> : null}

            {tab === 'tach' ? <>
              {canh ? null : <SimButton onClick={() => lab.current?.pluckWhorl(vongCon.length ? parts.find((x) => x.out < x.total)?.w : undefined)}>🥢 Gắp cả vòng tiếp theo</SimButton>}
              <table className={css.count}><tbody>
                {canh ? phanCanh.map((x) => <tr key={x}><td><b>{nhanCanh[x] || x}</b></td></tr>) : parts.map((x, i) => <tr key={x.part}><td>{hien ? <><b>{boCua(x.part)?.ten || nhanCanh[x.part] || x.part}</b><br /><span className={css.muted}>{boCua(x.part)?.mo}</span></> : `Bộ phận ${i + 1}`}</td><td>{x.out}/{x.total}</td></tr>)}
              </tbody></table>
            </> : null}

            {!laQua && the === 'kq' && cham && m ? <>
              <p className={css.text}><b>{m.ten}</b>, {m.hoVi} ({m.ho}). {m.mua}. Bộ phận dùng: {m.boPhanDung}.</p>
              <div className={css.fig}><FloralDiagram so={m.so} cat={m.cat} size={230} label={`Hoa đồ ${m.ten}`} />{m.tkh ? `Tiền khai hoa của tràng: ${TKH[m.tkh]}` : null}</div>
              <div className={css.formula}><Formula p={chuan(m)} E={m.phu?.E} noi={m.epi} /></div>
              <p className={css.text}><b>{m.lop.charAt(0).toUpperCase() + m.lop.slice(1)}</b> ({m.lop === 'lớp Hành' ? 'Liliopsida' : 'Magnoliopsida'}){m.he ? `, ${m.he}` : null}. Dấu hiệu nhận ra họ:</p><ul className={css.list}>{m.dauHieu.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className={css.text}><b>Lưu ý</b></p><ul className={css.list}>{m.luuY.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className={css.muted}>Nguồn: {m.nguon.join('; ')}.</p>
            </> : null}
          </div>
          <div className={css.foot}>
            {laQua ? (chamQ ? <SimButton primary onClick={() => { setQ({}); setChamQ(false); setTheQ('phieu'); t0.current = Date.now(); }}>Làm lại phiếu này</SimButton> : <SimButton primary disabled={daQ < cauQ.length} onClick={chamQua}>Chấm phiếu</SimButton>) : cham && m ? <SimButton primary onClick={() => mo(m, false)}>Làm lại mẫu này</SimButton> : <SimButton primary disabled={!du} onClick={chamBai}>Chấm phiếu</SimButton>}
            {laQua ? null : !du && !cham ? <span className={css.muted}>Còn {[daDien < cau.length && 'phiếu', !hoKq && 'khoá định họ', !dia && 'hoa đồ'].filter(Boolean).join(', ')}</span> : null}
            <SimButton aria-label="Lưu ảnh" title="Lưu ảnh" onClick={() => { const a = document.createElement('a'); a.href = lab.current?.image() || ''; a.download = `phan-tich-hoa-${an ? 'mau' : mauId.replace(':', '-')}.png`; a.click(); }}>📷</SimButton>
          </div>
        </aside>
      </div>
    </SimShell>
  );
}
