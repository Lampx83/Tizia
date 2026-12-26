// Hoa thức, hoa đồ và mặt cắt ngang bầu, vẽ thẳng từ dữ liệu mẫu hoa.
// Góc: 0 = phía trục cụm hoa (trên), tăng theo chiều kim đồng hồ.
import * as React from 'react';

type Ring = { n: number; start: number; dinh?: boolean; kieu?: string; tieu?: boolean; moi?: boolean };
export type SoDo = {
  bract: boolean;
  lua?: boolean; // họ Lúa: vẽ mày hoa và mày cực nhỏ thay đài, tràng
  E?: { n: number; start: number };
  K?: Partial<Ring> & { at?: [number, number][] };
  C?: Partial<Ring> & { co?: boolean; xoan?: number };
  P?: Partial<Ring>[];
  A?: { n?: number; start?: number; vong?: number; dinh?: boolean; tren?: boolean; at?: [number, number][]; bo9?: boolean; lep?: number[]; lepBen?: number[]; moi?: boolean | number; xoan?: number; boNhieu?: number; dinhBao?: boolean; motO?: boolean };
  D?: number[] | string;
  G?: { start?: number; roi?: number };
};
export type Cat = { n: number; kieu: string; noan: number; gia?: boolean; roi?: boolean; motO?: boolean; xien?: number; start?: number; tam?: boolean; phat?: number; tuong?: boolean };

const R = Math.PI / 180;
const pt = (th: number, r: number, cx = 0, cy = 0): [number, number] => [cx + r * Math.sin(th * R), cy - r * Math.cos(th * R)];
const f = (n: number) => n.toFixed(1);

/** Lát cắt ngang một phiến: dày ở giữa, mỏng ở hai mép; tilt < 0 thì mép cuối chui vào trong. */
function crescent(th: number, half: number, r: number, thick: number, tilt = 0, keel = 0) {
  const out: string[] = [], inn: string[] = [], N = 18;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1, a = th + t * half, rr = r + tilt * t, w = thick * Math.sqrt(Math.max(0, 1 - t * t * 0.96));
    out.push(pt(a, rr + w / 2 + keel * Math.max(0, 1 - Math.abs(t) * 7)).map(f).join(','));
    inn.unshift(pt(a, rr - w / 2).map(f).join(','));
  }
  return 'M' + out.concat(inn).join('L') + 'Z';
}
function arc(a0: number, a1: number, r: number) {
  const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 6));
  return 'M' + Array.from({ length: n + 1 }, (_, i) => pt(a0 + ((a1 - a0) * i) / n, r).map(f).join(',')).join('L');
}
/** Vị trí từng phiến theo tiền khai hoa: [lệch bán kính, độ nghiêng]. */
function overlap(kieu: string | undefined, n: number, i: number): [number, number, number] {
  const step = 360 / n / 2;
  if (kieu === 'van') return [0, 6, step * 1.22];
  if (kieu === 'van-manh') return [0, 0, step * 0.93];
  if (n === 5) return ([[4, 0], [-4, 0], [4, 0], [-4, 0], [0, -5]] as [number, number][]).map((p) => [...p, step * 1.16] as [number, number, number])[i];
  if (n === 3) return ([[4, 0], [-4, 0], [0, -5]] as [number, number][]).map((p) => [...p, step * 1.06] as [number, number, number])[i];
  return [i % 2 ? -4 : 4, 0, step * 1.08];
}

function Whorl({ w, r, fill, thick, keel }: { w: Partial<Ring>; r: number; fill: string; thick: number; keel?: number }) {
  const n = w.n || 0, start = w.start || 0;
  return (
    <g>
      {w.dinh ? <circle r={w.kieu === 'van-manh' ? r : r - thick} fill="none" stroke={fill} strokeWidth={2} /> : null}
      {Array.from({ length: n }, (_, i) => {
        const [dr, tilt, half] = overlap(w.kieu, n, i), th = start + (i * 360) / n;
        return w.tieu ? <circle key={i} cx={pt(th, r)[0]} cy={pt(th, r)[1]} r={3.6} fill={fill} />
          : <path key={i} d={crescent(th, half, r + dr, thick, tilt, keel)} fill={fill} stroke="#0b1220" strokeWidth={0.8} />;
      })}
    </g>
  );
}
/** Bao phấn: hình thận (chữ B) nếu hai ô, chữ D nếu một ô. */
function Anther({ th, r, k = 1, motO }: { th: number; r: number; k?: number; motO?: boolean }) {
  const [x, y] = pt(th, r);
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${th}) scale(${k})`}>
      {motO ? <path d="M-6.2,3 L6.2,3 C6.2,-6.4 -6.2,-6.4 -6.2,3Z" fill="#fbbf24" stroke="#7c4a03" strokeWidth={0.8} /> : <>
        <path d="M-6.4,1 C-7,-4.4 -1.4,-5.2 0,-1.6 C1.4,-5.2 7,-4.4 6.4,1 C5.8,4.8 -5.8,4.8 -6.4,1Z" fill="#fbbf24" stroke="#7c4a03" strokeWidth={0.8} />
        <circle cx={-3} cy={-0.4} r={1.2} fill="#7c4a03" /><circle cx={3} cy={-0.4} r={1.2} fill="#7c4a03" /></>}
    </g>
  );
}

/** Mặt cắt ngang bầu, tâm (0,0), bán kính r. */
export function Ovary({ cat, r, start = 0 }: { cat: Cat; r: number; start?: number }) {
  const W = '#a7c96b', H = '#22361a', O = '#fff7d6', sw = Math.max(1, r / 22), st = cat.start ?? start, n = cat.n;
  const ov = (x: number, y: number, k: number | string, q = 0.13) => <circle key={k} cx={f(x)} cy={f(y)} r={r * q} fill={O} stroke="#8a7a35" strokeWidth={sw * 0.7} />;
  const seg = (a: number, r0: number, r1: number, key: string, dash = false) => { const p = pt(a, r0), q = pt(a, r1); return <line key={key} x1={f(p[0])} y1={f(p[1])} x2={f(q[0])} y2={f(q[1])} stroke={W} strokeWidth={dash ? sw * 1.6 : sw * 3} strokeDasharray={dash ? `${sw * 3} ${sw * 2}` : undefined} />; };
  const wall = (k: React.ReactNode) => <g><circle r={r} fill={W} /><circle r={r * 0.8} fill={H} />{k}</g>;

  if (cat.roi) return <g>{[0, 180].map((a) => { const [x, y] = pt(a, r * 0.52), s = a ? 1 : -1; return <g key={a} transform={`translate(${f(x)} ${f(y)})`}><ellipse rx={r * 0.6} ry={r * 0.47} fill={W} /><ellipse rx={r * 0.44} ry={r * 0.31} fill={H} />{ov(-r * 0.14, -s * r * 0.16, 1, 0.11)}{ov(r * 0.14, -s * r * 0.16, 2, 0.11)}</g>; })}</g>;
  if (cat.kieu === 'mep') return wall(<><path d={`M${-r * 0.2},${-r * 0.86}L0,${-r * 0.5}L${r * 0.2},${-r * 0.86}Z`} fill={W} />{ov(-r * 0.2, -r * 0.42, 1, 0.16)}{ov(r * 0.2, -r * 0.42, 2, 0.16)}</>);
  if (cat.kieu === 'ben') {
    const b = Array.from({ length: n }, (_, i) => st + 180 / n + (i * 360) / n);
    return wall(<>{cat.gia ? <line x1={f(pt(b[0], r * 0.8)[0])} y1={f(pt(b[0], r * 0.8)[1])} x2={f(pt(b[1], r * 0.8)[0])} y2={f(pt(b[1], r * 0.8)[1])} stroke={W} strokeWidth={sw * 1.6} strokeDasharray={`${sw * 3} ${sw * 2}`} /> : null}
      {b.map((a) => cat.gia || cat.tuong
        ? <g key={a}><path d={crescent(a, 16, r * 0.76, r * 0.2)} fill={W} />{[-22, 22].map((d) => { const p = pt(a + d, r * 0.55); return ov(p[0], p[1], d, 0.15); })}</g>
        : <g key={a}>{seg(a, r * 0.82, r * 0.22, 's')}<path d={crescent(a, 30, r * 0.32, r * 0.13)} fill={W} />{[-34, 34].flatMap((d) => [0.42, 0.6].map((q) => { const p = pt(a + d * (0.42 / q) * 0.9, r * q); return ov(p[0], p[1], d + '-' + q, 0.095); }))}</g>)}</>);
  }
  if (cat.kieu === 'day') {
    if (cat.tam) { // bầu 3 cạnh, 1 ô
      const canh3 = (k: number) => 'M' + Array.from({ length: 60 }, (_, i) => pt(i * 6, r * k * (1 + 0.2 * Math.cos(3 * i * 6 * R))).map(f).join(',')).join('L') + 'Z';
      return <g><path d={canh3(0.86)} fill={W} /><path d={canh3(0.66)} fill={H} />{ov(0, 0, 1, 0.3)}</g>;
    }
    if (cat.phat) return wall(<>{Array.from({ length: n }, (_, i) => seg(st + 180 / n + (i * 360) / n, 0, r * 0.85, 'v' + i))}{Array.from({ length: n }, (_, i) => { const p = pt(st + (i * 360) / n, r * 0.45); return ov(p[0], p[1], i, i === 1 ? 0.24 : 0.09); })}</>);
    if (cat.motO) return wall(ov(0, 0, 1, 0.34));
    return <g>{[45, 135, 225, 315].map((a) => { const [x, y] = pt(a, r * 0.52); return <g key={a} transform={`translate(${f(x)} ${f(y)})`}><circle r={r * 0.47} fill={W} /><circle r={r * 0.3} fill={H} />{ov(0, 0, 1, 0.17)}</g>; })}<circle r={r * 0.14} fill="#e9d5e6" /></g>;
  }
  if (cat.kieu === 'noc') return wall(n === 1 ? ov(0, 0, 1, 0.36) : <>{Array.from({ length: n }, (_, i) => seg(st + 180 / n + (i * 360) / n, 0, r * 0.85, 'v' + i))}{Array.from({ length: n }, (_, i) => { const p = pt(st + (i * 360) / n, r * 0.42); return ov(p[0], p[1], i, 0.22); })}</>);
  // đính noãn trung trụ
  const x0 = cat.xien ? 45 : st;
  return wall(<>
    {Array.from({ length: n }, (_, i) => seg(x0 + 180 / n + (i * 360) / n, 0, r * 0.85, 'v' + i))}
    {cat.gia ? Array.from({ length: n }, (_, i) => seg(x0 + (i * 360) / n, r * 0.4, r * 0.85, 'g' + i, true)) : null}
    <circle r={r * (cat.gia ? 0.2 : n > 6 ? 0.26 : 0.16)} fill={W} />
    {Array.from({ length: n }, (_, i) => {
      const a = x0 + (i * 360) / n;
      if (cat.gia) return <g key={i}><path d={crescent(a, 52, r * 0.34, r * 0.24)} fill={W} />{[-58, -34, 34, 58].map((d) => { const p = pt(a + d * 0.95, r * 0.54); return ov(p[0], p[1], d, 0.085); })}</g>;
      if (cat.noan === 1) { const p = pt(a, r * 0.46); return ov(p[0], p[1], i, 0.08); }
      return <g key={i}>{[-1, 1].map((s) => { const p = pt(a + s * (n > 4 ? 15 : 21), r * 0.37); return ov(p[0], p[1], s, n > 4 ? 0.09 : 0.13); })}</g>;
    })}
  </>);
}

/** Hoa đồ. */
export function FloralDiagram({ so, cat, size = 260, label }: { so: SoDo; cat: Cat; size?: number; label?: string }) {
  const K = '#6fae4e', C = '#f08bb4', P = '#efc7d8', A = so.A, co = so.C?.co;
  const ringA = (A?.at ? A.at : Array.from({ length: A?.n || 0 }, (_, i) => [(A?.start || 0) + (i * 360) / (A?.n || 1), A?.vong ? i % 2 : 0] as [number, number])) as [number, number][];
  const rA = (v: number) => (A?.at && A.at.length > 12 ? 48 + v * 13 : 58 + v * 13);
  return (
    <svg viewBox="-160 -168 320 336" width={size} height={size * 1.05} role="img" aria-label={label || 'Hoa đồ'} style={{ maxWidth: '100%' }}>
      <circle cy={-156} r={6} fill="#cbd5e1" />
      {so.bract ? <path d={crescent(180, 24, 150, 8, 0, 9)} fill="#4d7f35" /> : null}
      {so.E ? <Whorl w={{ n: so.E.n, start: so.E.start, kieu: 'van-manh', dinh: true }} r={138} fill="#4d7f35" thick={7} /> : null}
      {so.lua ? <g stroke="#0b1220" strokeWidth={0.8}><path d={crescent(180, 78, 112, 10, 0, 9)} fill={K} /><path d={crescent(0, 46, 96, 8)} fill={K} />{[-34, 34].map((d) => { const [x, y] = pt(d, 100); return <circle key={d} cx={f(x)} cy={f(y)} r={4.5} fill={K} />; })}{[142, 218].map((a) => <path key={a} d={crescent(a, 15, 86, 9)} fill={P} />)}</g> : null}
      {so.K?.at ? so.K.at.map(([th, v], i) => <path key={i} d={crescent(th, 44, 112 + v * 12, 10, 0, 8)} fill={K} />) : so.K ? <Whorl w={so.K} r={118} fill={K} thick={10} keel={8} /> : null}
      {so.P ? so.P.map((w, i) => <Whorl key={i} w={{ ...w, kieu: 'le' }} r={i ? 92 : 112} fill={P} thick={11} />) : null}
      {co ? <g fill={C} stroke="#0b1220" strokeWidth={0.8}><path d={crescent(0, 86, 100, 11)} /><path d={crescent(100, 46, 88, 10)} /><path d={crescent(260, 46, 88, 10)} /><path d={crescent(153, 32, 77, 9)} /><path d={crescent(207, 32, 77, 9)} /><path d={arc(172, 188, 77)} fill="none" stroke={C} strokeWidth={2.5} /></g>
        : so.C?.xoan ? Array.from({ length: so.C.xoan }, (_, i) => <path key={i} d={crescent(i * 137.5, 27, 124 - i * 2.6, 6)} fill={C} stroke="#0b1220" strokeWidth={0.7} />)
        : so.C ? <Whorl w={so.C} r={92} fill={C} thick={11} /> : null}
      {so.C?.moi ? <g stroke="#0b1220" strokeWidth={3}>{[72, 288].map((a) => { const p = pt(a, 84), q = pt(a, 100); return <line key={a} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />; })}</g> : null}
      {A?.xoan ? Array.from({ length: A.xoan }, (_, i) => <Anther key={i} th={i * 137.5} r={76 - i * 0.75} k={0.62} />) : null}
      {A?.bo9 ? <g><path d={arc(36, 324, 56)} fill="none" stroke="#fbbf24" strokeWidth={2} />{Array.from({ length: 10 }, (_, i) => <Anther key={i} th={i * 36} r={56} k={0.9} />)}</g> : null}
      {A?.boNhieu ? Array.from({ length: A.boNhieu }, (_, g) => { const m = Number(A.moi), c = (g * 360) / A.boNhieu!; return <g key={g}><path d={arc(c - 27, c + 27, 66)} fill="none" stroke="#fbbf24" strokeWidth={2} />{Array.from({ length: m }, (_, i) => <Anther key={i} th={c + (i - (m - 1) / 2) * 11} r={66} k={0.66} />)}</g>; }) : null}
      {A && !A.xoan && !A.bo9 && !A.boNhieu ? <g>
        {A.dinh || A.dinhBao ? <circle r={A.dinhBao ? 52 : 64} fill="none" stroke="#fbbf24" strokeWidth={A.dinhBao ? 3 : 2} /> : null}
        {ringA.map(([th, v], i) => { const r = A.dinhBao ? 58 : rA(v), p = pt(th, r + 5), q = pt(th, 88); return <g key={i}>{A.tren ? <line x1={f(p[0])} y1={f(p[1])} x2={f(q[0])} y2={f(q[1])} stroke="#fbbf24" strokeWidth={1.6} /> : null}<Anther th={th} r={r} k={ringA.length > 12 ? 0.68 : 1.05} motO={A.motO} /></g>; })}
        {[...(A.lep || []), ...(A.lepBen || [])].map((th) => { const [x, y] = pt(th, 60); return <path key={th} d={`M${f(x - 4)},${f(y - 4)}l8,8m0,-8l-8,8`} stroke="#fca5a5" strokeWidth={2} />; })}
        {A.moi ? <path d={crescent(180, 52, 62, 12)} fill="#fbd9a0" stroke="#b91c1c" strokeWidth={1.2} /> : null}
      </g> : null}
      {so.D === 'vong' ? <circle r={46} fill="none" stroke="#bfe36b" strokeWidth={5} /> : Array.isArray(so.D) ? so.D.map((th) => { const [x, y] = pt(th, 38); return <ellipse key={th} cx={x} cy={y} rx={4} ry={9} fill="#bfe36b" />; }) : null}
      {so.G?.roi ? [[0, 0], ...Array.from({ length: so.G.roi - 1 }, (_, i) => pt((i * 360) / (so.G!.roi! - 1), 25))].map(([x, y], i) => <g key={i} transform={`translate(${f(x)} ${f(y)})`}><Ovary cat={cat} r={9} /></g>) : <Ovary cat={cat} r={33} start={so.G?.start} />}
    </svg>
  );
}

export type Phieu = Partial<Record<'doiXung' | 'gioi' | 'bh' | 'K' | 'C' | 'P' | 'A' | 'G' | 'bau' | 'o' | 'dinhNoan', string>>;
/** Hoa thức viết theo bảng 4.1 của giáo trình: k đài phụ, gạch dưới G = bầu trên, gạch trên = bầu dưới, G- = bầu giữa; cung nối = nhị đính trên tràng (bao hoa). */
export function Formula({ p, E, noi }: { p: Phieu; E?: string; noi?: boolean }) {
  const T = ({ k, v }: { k: string; v?: string }) => <span>{k}<sub>{v ?? '…'}</sub>{' '}</span>;
  return (
    <span style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 25, letterSpacing: 0.5, whiteSpace: 'nowrap' }}>
      {p.doiXung === 'deu' ? '*' : p.doiXung === 'khong-deu' ? '↑' : '…'}{' '}
      {p.gioi === 'luong' ? '⚥' : p.gioi === 'duc' ? '♂' : p.gioi === 'cai' ? '♀' : '…'}{' '}
      {E ? <T k="k" v={E} /> : null}
      {p.bh === 'p' ? null : <T k="K" v={p.K} />}
      <span style={{ position: 'relative', display: 'inline-block' }}>{p.bh === 'p' ? <T k="P" v={p.P} /> : <T k="C" v={p.C} />}<T k="A" v={p.A} />
        {noi ? <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-label="Nhị đính trên tràng" style={{ position: 'absolute', left: '12%', bottom: -9, width: '68%', height: 9 }}><path d="M2 1Q50 34 98 1" fill="none" stroke="currentColor" strokeWidth={1.6} vectorEffect="non-scaling-stroke" /></svg> : null}
      </span>{' '}
      <span style={{ borderBottom: p.bau === 'tren' ? '2px solid' : undefined, borderTop: p.bau === 'duoi' ? '2px solid' : undefined, lineHeight: 1 }}>G</span>{p.bau === 'giua' ? '-' : ''}<sub>{p.G ?? '…'}</sub>
    </span>
  );
}

/** Sơ đồ cách xếp hoa trên trục. Chấm to nở trước, chấm nhỏ nở sau; gạch lục là lá. */
export function CumHoa({ so }: { so: string }) {
  const L: string[] = [], la: string[] = [], o: [number, number, number, string?][] = [];
  const truc = (y0: number, y1: number) => L.push(`M60 ${y0}V${y1}`), nhanh = (x0: number, y0: number, x: number, y: number, r: number, c?: string) => { L.push(`M${x0} ${y0}L${x} ${y}`); o.push([x, y, r, c]); };
  const doi = (y: number, k = 1) => la.push(`M60 ${y}Q${60 - 14 * k} ${y - 16 * k} ${60 - 34 * k} ${y - 9 * k}`, `M60 ${y}Q${60 + 14 * k} ${y - 16 * k} ${60 + 34 * k} ${y - 9 * k}`);
  const mot = (y: number, s: number) => la.push(`M60 ${y}Q${60 + 16 * s} ${y + 4} ${60 + 36 * s} ${y - 2}`);
  if (so === 'don-nach' || so === 'don-tinh') { truc(116, 10); [92, 66, 40, 20].forEach((y, i) => { const s = i % 2 ? -1 : 1; mot(y, s); nhanh(60, y, 60 + 20 * s, y - 15, 7.5 - i * 1.5, so === 'don-tinh' ? (i % 2 ? '#f08bb4' : '#ffd24a') : undefined); }); }
  else if (so === 'don-cuong-ngan') { truc(116, 6); [100, 84, 66, 50, 34, 20].forEach((y, i) => nhanh(60, y, 60 + (i % 2 ? -9 : 9), y - 3, 7.5 - i)); }
  else if (so === 'don-ngon') { truc(116, 24); o.push([60, 20, 9]); L.push('M28 116V62'); la.push('M8 58Q28 66 48 58'); }
  else if (so === 'xim') { truc(116, 34); doi(92); doi(64, 0.8); o.push([60, 26, 9]); nhanh(60, 64, 42, 40, 6); nhanh(60, 64, 78, 42, 4.5); }
  else if (so === 'chac') { truc(116, 74); L.push('M60 74Q34 56 26 24', 'M60 74Q86 56 94 24'); nhanh(60, 74, 60, 46, 9); o.push([26, 20, 5], [94, 20, 5]); la.push('M38 50Q24 48 12 54', 'M82 50Q96 48 108 54'); }
  else if (so === 'chum') { truc(116, 8); [92, 78, 64, 50, 37, 25, 15].forEach((y, i) => nhanh(60, y, 60 + (i % 2 ? -1 : 1) * (24 - i * 2.4), y - 5, 8 - i)); o.push([60, 7, 1.8]); }
  else if (so === 'dinh-oc') { // mỗi trục kết thúc bằng một hoa, nhánh sau mọc đổi bên trái phải
    let x = 60, y = 116; [[78, 96], [46, 78], [73, 61], [50, 45], [68, 31], [56, 18]].forEach(([hx, hy], i) => { const gx = (x + hx) / 2, gy = (y + hy) / 2; L.push(`M${x} ${y}L${hx} ${hy}`); o.push([hx, hy, 8 - i]); x = gx; y = gy; });
  }
  else if (so === 'chum-mau') { truc(116, 8); mot(108, -1); [88, 68, 49, 32, 18].forEach((y, i) => [-1, 1].forEach((s) => { const k = 1 - i * 0.15; nhanh(60, y, 60 + 24 * k * s, y - 8, 6.5 * k); nhanh(60, y, 60 + 19 * k * s, y + 5, 5.5 * k); })); }
  else if (so === 'chum-ngan') { truc(116, 34); [[84, 26, 44], [84, 94, 44], [70, 36, 26], [70, 84, 26], [54, 49, 16], [54, 71, 16]].forEach(([y, x, yy], i) => nhanh(60, y, x, yy, 8.5 - i)); o.push([60, 20, 2.6]); }
  else if (so === 'vong') { truc(116, 6); [92, 62, 34, 13].forEach((y, i) => { doi(y, 1.1 - i * 0.2); [-17, -10, 10, 17].forEach((x) => o.push([60 + x * (1 - i * 0.16), y - Math.abs(x) / 5, 5 - i])); }); }
  else if (so === 'ngu') { truc(116, 24); [[92, 14], [92, 106], [76, 29], [76, 91], [60, 44], [60, 76]].forEach(([y, x]) => nhanh(60, y, x, 26, 6)); o.push([60, 22, 7]); }
  else if (so === 'tan') { truc(116, 72); [[18, 46], [102, 46], [38, 26], [82, 26], [60, 18]].forEach(([x, y], i) => nhanh(60, 72, x, y, 8 - i)); }
  else if (so === 'tan-kep') { truc(116, 80); [-58, -29, 0, 29, 58].forEach((a) => { const x = 60 + 44 * Math.sin(a * R), y = 80 - 44 * Math.cos(a * R); L.push(`M60 80L${f(x)} ${f(y)}`); [-50, -17, 17, 50].forEach((b) => nhanh(x, y, x + 13 * Math.sin((a + b) * R), y - 13 * Math.cos((a + b) * R), 2.6)); }); }
  else if (so === 'chum-kep') { truc(116, 8); [94, 76, 58, 41, 26].forEach((y, i) => { const s = i % 2 ? -1 : 1, d = 40 - i * 6, x = 60 + d * s, yy = y - 14 + i; L.push(`M60 ${y}L${x} ${yy}`); [0.45, 0.72].forEach((t, j) => nhanh(60 + d * s * t, y + (yy - y) * t, 60 + d * s * t + 3 * s, y + (yy - y) * t + (j ? 9 : -10), 4.4 - i * 0.4)); o.push([x, yy, 3.6 - i * 0.4]); }); o.push([60, 8, 2.4]); }
  else if (so === 'duoi-soc') { L.push('M14 14H106', 'M38 14V104', 'M84 14V58'); for (let i = 0; i < 9; i++) o.push([38 + (i % 2 ? 6 : -6), 30 + i * 8.6, 4.4, '#ffd24a']); for (let i = 0; i < 6; i++) o.push([84 + (i % 2 ? 6 : -6), 28 + i * 5.6, 5, '#f08bb4']); }
  else if (so === 'xim-co') { truc(116, 6); [92, 54].forEach((y, i) => { doi(y, 1.15 - i * 0.25); [[-9, -9, 6.4], [9, -9, 6.4], [-16, -2, 4.6], [16, -2, 4.6], [0, -13, 5]].forEach(([x, dy, r]) => o.push([60 + x, y + dy, r - i])); }); }
  else if (so === 'bong') { truc(116, 6); [100, 88, 76, 64, 52, 40, 28, 17].forEach((y, i) => o.push([60 + (i % 2 ? -5 : 5), y, 6.4 - i * 0.55])); }
  else if (so === 'bong-bac') { L.push('M60 118V12'); la.push('M60 74Q34 78 14 62', 'M60 74Q86 78 106 62', 'M60 74Q40 92 30 98', 'M60 74Q80 92 90 98'); for (let i = 0; i < 16; i++) o.push([60 + [-7, 0, 7, 0][i % 4], 66 - i * 3.4, 3.8 - i * 0.08, '#ffd24a']); }
  else if (so === 'bong-can') { L.push('M12 112H108', 'M34 112V26', 'M82 112V60'); la.push('M34 82Q18 74 10 58', 'M34 66Q50 58 56 42', 'M34 48Q20 40 14 24', 'M34 34Q46 26 50 12'); for (let i = 0; i < 11; i++) o.push([82 + (i % 2 ? 6 : -6) * (1 - i * 0.05), 60 - i * 4, 6 - i * 0.28, '#b6c878']); o.push([98, 34, 4.5], [67, 24, 4]); }
  else if (so === 'bong-mo') { L.push('M60 118V20'); la.push('M60 106Q30 96 36 60Q38 34 22 14', 'M60 106Q90 96 84 60Q82 34 98 14'); for (let i = 0; i < 6; i++) o.push([60 + (i % 2 ? 5 : -5), 96 - Math.floor(i / 2) * 8, 4.6]); for (let i = 0; i < 8; i++) o.push([60 + (i % 2 ? 4 : -4), 62 - Math.floor(i / 2) * 6, 3, '#ffd24a']); }
  else if (so === 'bong-mo-nhanh') { truc(116, 12); la.push('M60 112Q100 104 108 60'); [[92, -44, 66], [92, 34, 62], [70, -34, 38], [70, 28, 34], [48, 0, 10]].forEach(([y, dx, y1]) => { L.push(`M60 ${y}L${60 + dx} ${y1}`); [0.22, 0.45, 0.62, 0.78, 0.94].forEach((t, j) => o.push([60 + dx * t, y + (y1 - y) * t, j ? 2.8 : 5.6, j ? '#ffd24a' : undefined])); }); }
  else if (so === 'bong-kep') { truc(116, 16); [96, 80, 64, 48, 32].forEach((y) => [-1, 0, 1].forEach((s) => { const x = 60 + s * 9; L.push(`M${x} ${y - 4}L${x + s * 9} ${y - 26}`); o.push([x, y, 4.6, '#b6c878']); })); }
  return (
    <svg viewBox="0 0 120 120" width={104} height={104} role="img" aria-label="Sơ đồ cụm hoa">
      <path d={L.join('')} fill="none" stroke="#a9c58a" strokeWidth={2} strokeLinecap="round" /><path d={la.join('')} fill="none" stroke="#5fae52" strokeWidth={5} strokeLinecap="round" />
      {o.map(([x, y, r, c], i) => <circle key={i} cx={x} cy={y} r={r} fill={c || '#f08bb4'} stroke="#0b1220" strokeWidth={0.8} />)}
    </svg>
  );
}
