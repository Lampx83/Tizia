// Cho người lái mẫu thi trọn bài sát hạch trong Node (dùng cho các test sat-hach-*).
import * as H from '../../web-next/public/sim3d/sat-hach/hinh.js';
import { Xe } from '../../web-next/public/sim3d/sat-hach/xe.js';
import { Thi } from '../../web-next/public/sim3d/sat-hach/cham.js';
import { TaiXe } from '../../web-next/public/sim3d/sat-hach/tai-xe.js';
import { SAT_HACH } from '../../public/js/scenarios/_data/driving-sat-hach.js';

const bang = new Map(SAT_HACH.filter((d) => d.kind === 'loi').map((d) => [d.ma, d]));
export const hangs = SAT_HACH.filter((d) => d.kind === 'hang').map((d) => ({ ...d, id: d.hang }));
const cua = (id) => hangs.find((h) => h.id === id);
function sanCua(h, phan) {
  if (phan === 'duong') return H.sanDuong();
  if (h.haiBanh) return phan === 'tinh-huong' ? H.sanTinhHuong(h) : H.sanMoto(h);
  return h.baBanh ? H.sanB1(h) : h.toanBo ? H.sanKeo(h) : H.sanOto(h);
}
export function chay(id, phan = 'hinh', luat = 'tt12', { tuDong = false, pha } = {}) {
  const h = cua(id), san = sanCua(h, phan), xe = new Xe(h, { tuDong }), kE = phan === 'duong' && h.toanBo; xe.dat(san.xuatPhat);
  const nhom = phan === 'duong' ? (kE ? 'duong-e' : 'duong') : h.haiBanh ? 'moto' : h.baBanh ? 'b1' : h.toanBo ? 'keo' : 'oto', phut = phan === 'duong' ? 99 : phan === 'tinh-huong' ? 5 : SAT_HACH.find((d) => d.luat === luat).phut[id];
  let s = 7; const ngau = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const thi = new Thi({ san, xe, hang: h, luat, nhom, bangLoi: bang, thi: true, phut, ngau, nguong: kE ? 15 : 80, ...(kE ? { diem: 20 } : {}) }), tx = new TaiXe(xe, san, thi), dt = 1 / 60;
  for (let k = 0; k < 60 * 60 * 15 && !thi.xong; k++) { tx.buoc(dt); pha?.(xe, thi, san); xe.buoc(dt, san.cao); thi.buoc(dt); thi.tin.length = 0; }
  return thi;
}

export { SAT_HACH };
