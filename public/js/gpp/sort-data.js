// =====================================================================
// PHARMA SORT: xếp thuốc vào đúng tủ. Hai kiểu màn xen kẽ:
//  - "quay": một tủ sáng đèn, tìm trên quầy những hộp thuộc nhóm đó (từ nhóm nhớ ra thuốc);
//  - "bang": hộp chạy trên băng chuyền, chọn tủ cho từng hộp (từ thuốc nhớ ra nhóm).
// Thuốc lấy từ kho.js, dùng chung với Pharma Crush.
// =====================================================================
import { nhomCuaMan, chonThuoc } from './kho.js?v=gpp1229a';

/** Số thuốc mỗi nhóm trong một màn: ít thì gặp lại nhiều lần, dễ nhớ; tăng dần theo màn. */
export const soThuoc = (level) => Math.min(9, 4 + Math.floor((level - 1) / 2));

/** @param {object[]} kho  @param {(d:object)=>number} [trongSo] thuốc hay nhầm, chưa gặp thì gặp nhiều hơn */
export function sortLevelConfig(level, kho, trongSo) {
  const lanes = nhomCuaMan(level, kho, 5).map((g) => chonThuoc(g, soThuoc(level), trongSo));
  const kieu = level % 3 === 0 ? 'bang' : 'quay';
  // Số lượt luôn dư hơn chỉ tiêu để màn nào cũng qua được nếu nhớ đúng nhóm.
  const target = kieu === 'bang' ? Math.min(24, 9 + level) : Math.min(30, 8 + Math.floor((level - 1) * 1.5));
  const moves = target + Math.max(kieu === 'bang' ? 5 : 8, Math.round(target * (kieu === 'bang' ? 0.35 : 0.5)));
  const par = target * (kieu === 'bang' ? 500 : 500 + 30 * level);
  return {
    level, kieu, lanes, target, moves,
    showColor: level <= 3,                                           // ba màn đầu hộp có vạch màu nhóm
    starAt: [Math.round(par * .45), Math.round(par * .68), Math.round(par * .88)],
    spotMs: Math.max(7000, 19000 - level * 1000),                    // một lượt gọi nhóm
    needPerCall: Math.min(4, 2 + Math.floor((level - 1) / 4)),       // gom đủ thì đổi nhóm và được thưởng
    callBonus: 250 + (level - 1) * 50,
    nhipMs: Math.max(2600, 5400 - level * 150),                      // băng chuyền: cứ chừng này thì thêm một hộp tới lượt
  };
}

const ma = () => Math.random().toString(36).slice(2, 9);
export function cardOfGroup(group) {
  return { group: group.name, hex: group.hex, drug: group.drugs[Math.floor(Math.random() * group.drugs.length)], id: ma() };
}
export function randomCard(lanes) { return cardOfGroup(lanes[Math.floor(Math.random() * lanes.length)]); }
