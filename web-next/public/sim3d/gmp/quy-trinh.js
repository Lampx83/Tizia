// Quy trình làm viên nén bao phim (công thức minh hoạ cho một lô 120 kg) và số liệu phòng sạch.
// Tệp thuần tính toán, không đụng DOM hay three nên thử được trong Node (tests/unit/nha-may-gmp.test.mjs).
const { exp, sqrt, min, max, abs, log } = Math, kep = (x, a, b) => min(b, max(a, x));

export const LO = { khoiLuong: 120, vien: 600, soVien: 200000, thanhPhan: [['Paracetamol', 100], ['Tinh bột ngô', 10.8], ['PVP K30', 3.6], ['Croscarmellose natri', 3.6], ['Magnesi stearat', 1.2], ['Silic dioxyd keo', 0.8]] };

// ── EU GMP Annex 1 (2022), bảng 1: số hạt tối đa trong 1 m³, cỡ ≥ 0,5 µm. null: không định trước, nhà máy tự lập giới hạn.
export const HAT = { A: { nghi: 3520, chay: 3520 }, B: { nghi: 3520, chay: 352000 }, C: { nghi: 352000, chay: 3520000 }, D: { nghi: 3520000, chay: null } };
/** Cấp sạch cao nhất mà số hạt đo được còn đạt. */
export const xepCap = (hat, trangThai = 'nghi') => ['A', 'B', 'C', 'D'].find((c) => HAT[c][trangThai] === null || hat <= HAT[c][trangThai]) ?? null;
// ── Chênh áp (Pa so với ngoài trời). Viên uống sinh bụi: hành lang sạch cao hơn phòng để bụi không ra ngoài.
export const CHENH = 10;
export function xetChenhAp(hanhLang, phong) {
  const d = hanhLang - phong;
  return { d, bui: d <= 0 ? 'ra' : d < CHENH ? 'yeu' : 'giu', ngoai: phong > 0, dat: d >= CHENH && phong > 0 };
}

// ── Kho: chỉ lấy lô ĐẠT, hạn dùng gần nhất xuất trước (FEFO)
export const KIEN = [
  { id: 'k1', ten: 'Paracetamol', ma: 'NL-012', lo: '2611A', ks: '26-0418', hd: '11/2029', tt: 'dat' }, { id: 'k2', ten: 'Paracetamol', ma: 'NL-012', lo: '2602C', ks: '26-0097', hd: '02/2029', tt: 'dat' },
  { id: 'k3', ten: 'Paracetamol', ma: 'NL-012', lo: '2512B', ks: '26-0455', hd: '12/2028', tt: 'bietTru' }, { id: 'k4', ten: 'Paracetamol', ma: 'NL-012', lo: '2510D', ks: '25-0871', hd: '10/2028', tt: 'loai' },
];
const thang = (hd) => { const [m, y] = hd.split('/').map(Number); return y * 12 + m; };
export const chonKien = (ds) => ds.filter((k) => k.tt === 'dat').sort((a, b) => thang(a.hd) - thang(b.hd))[0]?.id;
// ── Thay đồ khu viên uống: cất đồ cá nhân, qua ghế, rửa tay, rồi mặc từ trên xuống dưới, găng sau cùng
export const MAC = ['do', 'ghe', 'rua', 'mu', 'khau', 'ao', 'gang'];

// ── Cân: đúng khi lệch không quá 0,5 %
/** Kiểm cân trước khi dùng bằng quả cân chuẩn (mục 16.23). Giới hạn lệch là số minh hoạ. */
export const CHUAN = { kg: 2, lech: 0.002 };
export const canChuanDat = (doc) => abs(doc - CHUAN.kg) <= CHUAN.lech + 1e-9;
export const CAN = { dich: 3.6, bi: 0.18, lech: 0.005 };
export const canDat = (kg) => abs(kg - CAN.dich) <= CAN.dich * CAN.lech + 1e-9;

// ── Trộn ướt: công suất động cơ (kW) theo lượng dịch dính đã phun (kg). Lên dốc, sang đoạn bằng (hạt vừa), rồi tụt khi nhão.
export const congSuat = (x) => 3.2 + 5.2 / (1 + exp(-(x - 14) * 0.85)) + (x > 21 ? -min(3.5, (x - 21) * 0.55) : 0);
export const hatUot = (x) => (x < 16.5 ? 'kho' : x <= 21 ? 'dat' : 'nhao');
// ── Sấy tầng sôi. am: độ ẩm hạt (%), T: nhiệt gió vào (°C), gio: mức quạt (%). Trả độ ẩm sau dt phút và nhiệt độ hạt.
export const SAY = { dau: 18, toiHan: 6, bang: 0.6, thap: 1.5, cao: 2.5 };
export const soi = (gio) => (gio < 42 ? 'nam' : gio > 82 ? 'bay' : 'soi');
export function say(am, T, gio, dt) {
  const uot = 14 + 0.25 * T, k = soi(gio) === 'nam' ? 0.25 : 1, v = 0.00036 * (T - uot) * gio * k;
  const f = am > SAY.toiHan ? 1 : (am - SAY.bang) / (SAY.toiHan - SAY.bang);
  const moi = max(SAY.bang, am - v * max(0, f) * dt);
  return { am: moi, hat: am > SAY.toiHan ? uot : uot + (T - 6 - uot) * (1 - max(0, f)) };
}
export const sayDat = (am) => am >= SAY.thap && am <= SAY.cao;

// ── Trộn trong thùng: độ lệch hàm lượng giữa 10 chỗ lấy mẫu (RSD, %) theo số vòng; trộn lâu với magnesi stearat làm viên mềm đi
export const rsd = (vong) => sqrt(1.6 ** 2 + (55 * exp(-vong / 30)) ** 2);
export const bonTron = (vong) => 1 - 0.105 * log(1 + vong / 18);

// ── Dập viên: cối 12 mm
const CC = Math.PI * 36;
export const khoiLuongVien = (sau) => 0.5305 * CC * sau;                                  // sau: chiều sâu đổ cốm (mm) → mg
export const lechVien = (tocDo) => 3.6 + max(0, tocDo - 20) * 0.32;                       // độ lệch chuẩn (mg) theo vòng/phút của mâm
export const doCung = (luc, tron = 0.9) => 158 * (1 - exp(-luc / 14)) * tron;              // kN → N
export const maiMon = (cung, luc) => 0.14 + 2.6 * exp(-cung / 27) + (luc > 27 ? (luc - 27) * 0.35 : 0); // %
export const thoiGianRa = (cung) => 1.5 + (cung / 40) ** 2 * 1.3;                          // phút
export const GH = { vien: [570, 630], cung: [70, 120], mon: 1, ra: 15 };
export function ipc({ sau, luc, tocDo, tron }) {
  const kl = khoiLuongVien(sau), cung = doCung(luc, tron), mon = maiMon(cung, luc), ra = thoiGianRa(cung), lech = lechVien(tocDo);
  const d = { kl: abs(kl - 600) + 2 * lech <= 30, cung: cung >= GH.cung[0] && cung <= GH.cung[1], mon: mon <= GH.mon, ra: ra <= GH.ra };
  return { kl, lech, cung, mon, ra, d, dat: d.kl && d.cung && d.mon && d.ra };
}

// ── Bao phim. T: gió vào (°C), phun: g dịch/phút, vong: vòng/phút của nồi
export const BAO = { dich: 3, ran: 0.15 };
export const nhietVien = (T, phun) => 0.75 * T + 6 - 0.055 * phun;
export const tangBao = (phun, phut) => (phun * BAO.ran * phut) / (LO.khoiLuong * 1000) * 100;
export function xetBao(T, phun, vong) {
  const t = nhietVien(T, phun);
  if (vong > 12) return 'me'; if (vong < 5) return 'loang'; if (t < 39) return 'dinh'; if (t > 48) return 'san'; return 'dat';
}
// ── Ép vỉ PVC/nhôm. Chạy càng nhanh thì màng càng ít thời gian nhận nhiệt.
export function xetVi(tao, han, nhip) {
  const h = han - (nhip - 30) * 0.7, f = tao - (nhip - 30) * 0.5;
  return { hinh: f < 112 ? 'non' : f > 140 ? 'thung' : 'dat', kin: h < 150 ? 'ho' : h > 185 ? 'chay' : 'dat', get dat() { return this.hinh === 'dat' && this.kin === 'dat'; } };
}
// ── Nước tinh khiết: thứ tự nước đi qua
export const NUOC = ['da', 'than', 'mem', 'ro', 'edi', 'bon'];
export const DIEM = { dau: 100, tru: 15, thap: 40 };
export const diemTram = (loi) => kep(DIEM.dau - DIEM.tru * loi, DIEM.thap, 100);
// ── động tác xúc khi cân
/** Khối lượng từng muỗng đầy (kg): người thật không xúc hai muỗng bằng nhau. */
export const MUONG = [0.61, 0.58, 0.63, 0.6, 0.57, 0.66];
/** Một lượt xúc, đưa sang, đổ (giây). */
export const CHU_KY = 2.4;
/** Tốc độ rắc (kg/s) sau khi giữ nút t giây: đầu chậm để dừng đúng số, càng giữ càng nhanh. */
export const tocRac = (t) => Math.min(0.16, 0.035 + 0.06 * Math.max(0, t));

// ── Đối chiếu hộp đã in cuối lô (mục 16.34, 16.35): số phát ra phải bằng tổng số dùng, hỏng, lấy mẫu và còn thừa
export const HOP = { phat: 2060, dung: 1982, hong: 21, mau: 12, thua: 38 };
export const thieuHop = (h) => h.phat - h.dung - h.hong - h.mau - h.thua;
// ── Duyệt xuất xưởng (mục 9.11–9.14, 16.36, 17.18): đủ hồ sơ, mọi mục đạt, sai lệch đã điều tra xong
export const HO_SO = ['sanXuat', 'dongGoi', 'kiemNghiem', 'saiLech', 'mauLuu'];
export const duocXuat = (daXem, saiLechDong) => HO_SO.every((k) => daXem.includes(k)) && saiLechDong;
