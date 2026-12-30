// ============================================================
// Thế giới chung (/the-gioi): ai đang ở đó, đi tới đâu, vẫy tay, nói câu có sẵn.
//
// Nhiều người dùng là trẻ em nên:
//   - chỉ gửi TÊN GỌI (từ cuối của họ tên), không gửi họ tên đầy đủ hay mã người dùng;
//   - không có ô chat tự do, chỉ có số thứ tự câu trong danh sách của giao diện.
// Không ghi gì vào DB. Khách chưa đăng nhập vẫn vào được với tên "Khách".
// ============================================================
import { WebSocketServer } from 'ws';

const NHIP = 100, HET_HAN = 45_000, GAN = 90, TOI_DA = 400, MOI_IP = 80, BIEN = 160;
export const DUONG = '/ws-thegioi';

export function tenGoi(user) {
  const s = String(user?.display_name || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').trim().split(/\s+/).pop();
  return s ? s.slice(0, 14) : 'Bạn';
}
/** Ngoại hình: [vỏ, viền, mắt, kính, kiểu] của robot, mỗi số từ 0 tới 11. */
export const nhanVat = (a) => Array.from({ length: 5 }, (_, i) => { const n = Array.isArray(a) ? a[i] : 0; return Number.isInteger(n) && n >= 0 && n < 12 ? n : 0; });
const so = (v, m) => (Number.isFinite(v) ? Math.round(Math.max(-m, Math.min(m, v)) * 100) / 100 : null);

/** Phần lõi, không dính tới mạng: gửi bằng hàm gui(obj) của từng người. */
export function taoPhong({ gio = Date.now } = {}) {
  const ng = new Map(); let id = 0, dem = 0;
  const moi = (o, tru) => { for (const p of ng.values()) if (p !== tru) p.gui(o); }, the = (p) => [p.id, p.ten, p.nv, p.x, p.z, p.r, p.s];
  return {
    ng,
    vao(ten, nv, gui, x = 0, z = 14) {
      const p = { id: ++id, ten, nv: nhanVat(nv), gui, x: so(x, BIEN) ?? 0, z: so(z, BIEN) ?? 14, r: 0, s: 0, moi: true, luc: gio(), cua: gio(), n: 0 };
      gui({ t: 'chao', id: p.id, ten, ds: [...ng.values()].map(the) }); ng.set(p.id, p); moi({ t: 'v', p: the(p) }, p); return p;
    },
    ra(p) { if (ng.delete(p.id)) moi({ t: 'r', id: p.id }); },
    nhan(p, m) {
      if (!m || typeof m !== 'object' || !ng.has(p.id)) return; const t = gio(); p.luc = t; if (t - p.cua > 1000) { p.cua = t; p.n = 0; } if (++p.n > 20) return;
      if (m.t === 'd' && Array.isArray(m.p)) { const [x, z, r, s] = [so(m.p[0], BIEN), so(m.p[1], BIEN), so(m.p[2], 7), m.p[3]]; if (x === null || z === null || r === null) return; Object.assign(p, { x, z, r, s: s === 1 || s === 2 ? s : 0, moi: true }); }
      else if (m.t === 'c' && ['tay', 'nhay', 'noi'].includes(m.k)) { if (t - (p.cu || 0) < 700) return; p.cu = t; moi({ t: 'c', id: p.id, k: m.k, n: Number.isInteger(m.n) && m.n >= 0 && m.n < 20 ? m.n : 0 }, p); }
      else if (m.t === 'nv') { p.nv = nhanVat(m.nv); moi({ t: 'nv', id: p.id, nv: p.nv }, p); }
    },
    /** Gửi vị trí mới: người ở gần mỗi nhịp, người ở xa mỗi giây. */
    nhip() {
      dem++; const xa = dem % 10 === 0, doi = [...ng.values()].filter((p) => p.moi || p.xa); if (!doi.length) return;
      for (const q of ng.values()) { const ds = []; for (const p of doi) if (p !== q && (xa || (p.moi && Math.hypot(p.x - q.x, p.z - q.z) < GAN))) ds.push([p.id, p.x, p.z, p.r, p.s]); if (ds.length) q.gui({ t: 'd', ds }); }
      for (const p of doi) { p.xa = !xa; p.moi = false; }
    },
    het(ms = HET_HAN) { const t = gio(); return [...ng.values()].filter((p) => t - p.luc > ms); },
    tatCa: moi,
  };
}

const phong = taoPhong();
/** Có người vừa làm xong một phòng 3D: báo cho cả thế giới biết. */
export function baoXong(user, version) {
  const m = /^thi-nghiem-([a-z0-9-]{1,40})$/.exec(String(version || '')); if (m && phong.ng.size) phong.tatCa({ t: 'xong', ten: tenGoi(user), sim: m[1] });
}

const cookie = (req, ten) => { for (const p of String(req.headers.cookie || '').split(';')) { const [k, ...v] = p.trim().split('='); if (k === ten) { try { return decodeURIComponent(v.join('=')); } catch { return null; } } } return null; };
const dungNguon = (req) => { const o = req.headers.origin; if (!o) return false; try { const h = new URL(o).hostname; return [req.headers.host, req.headers['x-forwarded-host']].some((x) => String(x || '').split(',')[0].trim().split(':')[0] === h) || h === 'localhost' || /(^|\.)tizia\.vn$/.test(h); } catch { return false; } };

export function attachTheGioi(server, { getSession, getUserById }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 }), ips = new Map();
  server.prependListener('upgrade', (req, socket, head) => {
    if ((req.url || '').split('?')[0] !== DUONG) return;
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (!dungNguon(req) || phong.ng.size >= TOI_DA || (ips.get(ip) || 0) >= MOI_IP) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => { ips.set(ip, (ips.get(ip) || 0) + 1); ws.on('close', () => { const n = (ips.get(ip) || 1) - 1; if (n > 0) ips.set(ip, n); else ips.delete(ip); }); wss.emit('connection', ws, req); });
  });
  wss.on('connection', (ws, req) => {
    let p = null, dang = false; const gui = (o) => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(JSON.stringify(o)); };
    const cho = setTimeout(() => { if (!p) ws.close(); }, 10_000);
    ws.on('message', async (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (p) { phong.nhan(p, m); return; } if (dang || m?.t !== 'vao') return; dang = true;
      let user = null; try { const s = cookie(req, 'tizia_sid'), ss = s && await getSession(s); user = ss ? await getUserById(ss.user_id) : null; } catch { /* coi như khách */ }
      if (ws.readyState === 1) p = phong.vao(user ? tenGoi(user) : 'Khách', m.nv, gui, m.x, m.z); p && (p.ws = ws);
    });
    ws.on('close', () => { clearTimeout(cho); if (p) phong.ra(p); }); ws.on('error', () => {});
  });
  setInterval(() => phong.nhip(), NHIP).unref?.();
  setInterval(() => { for (const p of phong.het()) { try { p.ws?.close(1000, 'idle'); } catch { /* đã đóng */ } phong.ra(p); } }, 15_000).unref?.();
}
