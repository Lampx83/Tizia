// =====================================================================
// KHO THUỐC dùng chung cho Pharma Crush và Pharma Sort.
// Lấy đúng danh mục của Nhà thuốc thực hành (/api/content/tu-thuoc-catalog) kèm ảnh hộp trên kệ, nên giảng viên
// sửa danh mục thì hai trò chơi đổi theo. Không tải được thì trang tự dùng danh mục nhỏ trong data.js.
// Phần này không đụng tới DOM để kiểm thử được bằng node.
// =====================================================================

/** Nhóm chơi được. `re` khớp cột "Nhóm dược lý"; `gon` là tên ghi trên biển tủ.
 *  Tám màu dùng chung cho 15 nhóm, chọn sao cho các nhóm đứng cùng một màn (CHUONG) luôn khác màu (có test). */
export const NHOM = [
  { name: 'Giảm đau – hạ sốt – NSAID', gon: 'Giảm đau, chống viêm', re: /GIẢM ĐAU/, hex: '#dd3640', tag: 'NSAID', desc: 'Giảm đau, hạ sốt, chống viêm.' },
  { name: 'Kháng sinh', gon: 'Kháng sinh', re: /KHÁNG SINH/, hex: '#23933a', tag: 'KS', desc: 'Diệt hoặc kìm hãm vi khuẩn.' },
  { name: 'Kháng histamin H1', gon: 'Dị ứng (kháng H1)', re: /HISTAMIN/, hex: '#8b46d3', tag: 'H1', desc: 'Chống dị ứng nhờ ức chế thụ thể histamin H1.' },
  { name: 'Tiêu hoá', gon: 'Tiêu hoá', re: /TIÊU H/, hex: '#0b90a4', tag: 'TH', desc: 'Dạ dày, ruột, bù nước điện giải.' },
  { name: 'Tim mạch', gon: 'Tim mạch', re: /TIM MẠCH/, hex: '#e8690b', tag: 'TM', desc: 'Tăng huyết áp, suy tim, loạn nhịp, đau thắt ngực, lợi tiểu.' },
  { name: 'Đái tháo đường', gon: 'Đái tháo đường', re: /ĐÁI THÁO/, hex: '#c78500', tag: 'ĐTĐ', desc: 'Hạ đường huyết: thuốc uống và insulin.' },
  { name: 'Hormon và kháng hormon', gon: 'Hormon', re: /HORMON/, hex: '#d9478f', tag: 'HM', desc: 'Corticoid, hormon sinh dục, tuyến giáp và thuốc kháng hormon.' },
  { name: 'Rối loạn lipid máu', gon: 'Mỡ máu', re: /LIPID/, hex: '#d9478f', tag: 'LIPID', desc: 'Statin và fibrat, hạ cholesterol, triglycerid.' },
  { name: 'Hô hấp', gon: 'Hô hấp', re: /HÔ HẤP/, hex: '#2f74e0', tag: 'HH', desc: 'Giãn phế quản, long đờm, giảm ho.' },
  { name: 'Điều trị lao', gon: 'Điều trị lao', re: /LAO$/, hex: '#dd3640', tag: 'LAO', desc: 'Isoniazid, rifampicin, pyrazinamid, ethambutol, streptomycin.' },
  { name: 'Kháng virus', gon: 'Kháng virus', re: /VIRUS/, hex: '#0b90a4', tag: 'KV', desc: 'Ức chế virus nhân lên: herpes, cúm, viêm gan B.' },
  { name: 'Thần kinh', gon: 'Thần kinh', re: /TKTV|TKTW/, hex: '#2f74e0', tag: 'TK', desc: 'Thuốc tác dụng trên thần kinh thực vật và thần kinh trung ương.' },
  { name: 'Vitamin và khoáng chất', gon: 'Vitamin, khoáng chất', re: /VITAMIN/, hex: '#c78500', tag: 'VIT', desc: 'Bổ sung vitamin, sắt, acid folic.' },
  { name: 'Dịch truyền', gon: 'Dịch truyền', re: /DỊCH TRUYỀN/, hex: '#0b90a4', tag: 'DT', desc: 'Bù nước, điện giải, đường, acid amin theo đường tĩnh mạch.' },
  { name: 'Chống nấm', gon: 'Chống nấm', re: /NẤM/, hex: '#8b46d3', tag: 'NẤM', desc: 'Azol, nystatin, griseofulvin.' },
];

/* ---------- tên ngắn trên nhãn ---------- */
const MUOI = /\s+(natri phosphat|natri|kali|tartrat|succinat|sulfat|maleat|phosphat|dihydroclorid|hydroclorid|hydrochlorid|hydrobromid|citrat|disoproxil fumarat|fumarat|propionat|phenylpropionat|isocaproat|decanoat|axetil|bromid|clorid|acetat|người hỗn hợp|sulfat khô|khan|gel khô|khô)$/i;
const GIU = /^(natri|kali|calci|magnesi|nhôm|sắt)\b/i;
const LUONG = /\s*\(?\d[\d.,^\/-]*\s*(mg|mcg|µg|g|ml|IU|%|CFU)?\S*.*$/i;
export function motChat(s) {
  s = s.trim().replace(/\s+/g, ' ').replace(/^sắt.*sulfat.*$/i, 'Sắt sulfat').replace(/trisilicat khan/i, 'trisilicat').replace(/^\d[\d.,]*\s*(mg|mcg|g)\s+/i, '');
  const vit = s.match(/Vitamin [A-Z]+\d*/); if (vit) return vit[0];
  s = s.replace(/\s*\((?!.*Vitamin)[^)]*\)?/g, ' ').replace(/(\S\S+?)\s+(\d.*)$/, (m, a, b) => /^\d/.test(b) ? a : m).replace(LUONG, '').trim();
  for (let i = 0; i < 3 && MUOI.test(s) && !GIU.test(s); i++) s = s.replace(MUOI, '').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** Danh sách hoạt chất (đã bỏ hàm lượng, gốc muối) của một dòng danh mục. */
export function cacChat(hc) { return [...new Set(String(hc || '').split(/,(?!\d)|\s-\s|\s+và\s+(?=\d|[A-ZĐ])/).map(motChat).filter((x) => x.length > 1))]; }
export function tenNgan(hc) { const c = cacChat(hc); const t = c.join(' + '); return c.length > 2 || (c.length === 2 && t.length > 30) ? c[0] + ' + ' + (c.length - 1) + ' chất' : t; }
/** "Betaloc 50 H60v AstraZeneca" → "Betaloc 50": bỏ quy cách và hãng ở cuối. */
export function tenBietDuoc(bd) {
  bd = String(bd || '').trim().replace(/\s+/g, ' ');
  return bd.replace(/([a-zà-ỹ])\d+v\b.*$/, '$1').replace(/^DiamicronMR/, 'Diamicron MR').replace(/^Methylpred- /, 'Methylpred-')
    .replace(/\s*(NE|NA|NL|TI|TU|SI|KD|DT)?\s*(H|L|TU|Túi|V)\d+\S*.*$/, '').replace(/(\d|mg|mcg|g)(NE|NA|TI|NL|DT|Đ|D)(\s.*)?$/, '$1').replace(/\s+(NE|NA|TI|TU|NL|SI|KD|DT)(\s.*)?$/, '')
    .replace(/(\d{3})G$/, '$1').replace(/\s+(bồng|Đức|Ấn|tím|G)$/, '').trim() || bd;
}

/* ---------- dựng kho ---------- */
/* Danh mục xếp một hoạt chất vào nhiều bài học (salbutamol vừa ở bài Thần kinh vừa ở bài Hô hấp…). Trò chơi hỏi "thuốc này nhóm nào"
   nên mỗi hoạt chất dưới đây chỉ xuất hiện ở nhóm ứng với công dụng chính. */
const CHINH = { salbutamol: 'Hô hấp', dexamethason: 'Hormon và kháng hormon', metoprolol: 'Tim mạch', atenolol: 'Tim mạch', methyldopa: 'Tim mạch' };
/* Vinpocetin là thuốc tuần hoàn não, danh mục đang để ở bài Tiêu hoá: chưa đưa vào trò chơi cho tới khi giảng viên xem lại.
   Tyrothricin là kháng sinh tại chỗ nhưng danh mục để ở bài Hô hấp (viên ngậm): hỏi nhóm sẽ có hai câu trả lời đúng. */
const CHUA_HOI = /vinpocetin|tyrothricin/i;
/** @param {object[]} dm các dòng danh mục  @param {Record<string,[string,string]>} ds bảng ảnh ds.js */
export function taoKho(dm, ds) {
  const by = new Map(NHOM.map((n) => [n.name, []])), co = new Set();
  for (const r of dm) {
    const a = ds[r.id], bd = String(r['Tên biệt dược'] || '').trim();
    if (!a || !a[0] || !bd) continue;                                                  // chưa có ảnh hộp hoặc biệt dược thì chưa đưa vào trò chơi
    if (/TPBVSK|thực phẩm/i.test(r['Rx/OTC'] || '')) continue;                         // không phải thuốc
    const n = NHOM.find((x) => x.re.test(r['Nhóm dược lý'] || '')); if (!n) continue;
    const hc = String(r['Hoạt chất, hàm lượng/nồng độ'] || ''), chat = cacChat(hc);
    if (!chat.length || CHUA_HOI.test(hc) || chat.some((c) => (CHINH[c.toLowerCase()] || n.name) !== n.name)) continue;
    if (co.has(n.name + bd)) continue; co.add(n.name + bd);
    by.get(n.name).push({ id: r.id, ten: tenNgan(hc), bd: tenBietDuoc(bd), hoatChat: hc, chat, nhom: n.name, dang: r['Dạng bào chế'] || '',
      keDon: a[1] === 'rx' ? 'ETC' : 'OTC', anh: '/hop-thuoc/ke/' + a[0] + '.webp?v=1' });
  }
  return NHOM.map((n) => ({ ...n, drugs: by.get(n.name) })).filter((g) => g.drugs.length >= 4);
}

/* Muối và đường có trong cả dịch truyền lẫn gói bù nước, nhưng nhìn dạng thuốc là phân biệt được nên không coi là trùng. */
const BO_QUA = /^(natri|kali|calci|glucose|magnesi|nhôm)/i;
/**
 * Lấy các nhóm theo tên và bỏ những thuốc có hoạt chất nằm ở HAI nhóm cùng có mặt (metoprolol vừa ở Thần kinh vừa ở Tim mạch…):
 * câu hỏi nào có hai đáp án đúng thì không đưa vào màn.
 */
export function layNhom(kho, ten) {
  const gs = ten.map((t) => kho.find((g) => g.name === t)).filter(Boolean), o = new Map();
  gs.forEach((g) => g.drugs.forEach((d) => (d.chat || []).forEach((c) => { if (!BO_QUA.test(c)) { const k = c.toLowerCase(); if (!o.has(k)) o.set(k, new Set()); o.get(k).add(g.name); } })));
  return gs.map((g) => ({ ...g, drugs: g.drugs.filter((d) => !(d.chat || []).some((c) => (o.get(c.toLowerCase()) || { size: 0 }).size > 1)) }));
}
/** Chọn tối đa n thuốc cho mỗi nhóm: thuốc hay nhầm và thuốc chưa gặp được ưu tiên. Ít thuốc mỗi màn thì gặp lại nhiều lần, dễ nhớ. */
export function chonThuoc(g, n, trongSo = () => 1, rnd = Math.random) {
  return { ...g, drugs: g.drugs.map((d) => [Math.pow(rnd(), 1 / Math.max(.01, trongSo(d))), d]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]) };
}

/* ---------- chương màn: đổi nhóm liên tục để màn sau không lặp màn trước ---------- */
const [ND, KS, H1, TH, TM, DTD, HM, LP, HH, LAO, KV, TK, VIT, DT, NAM] = NHOM.map((n) => n.name);
export const CHUONG = [
  [ND, KS, VIT, H1, TH], [TM, TH, KS, HH, ND], [KV, H1, HM, VIT, TM], [DTD, ND, HH, NAM, KS], [TK, KS, TH, LP, VIT],
  [HM, TM, DTD, KV, H1], [LAO, KV, NAM, TM, HH], [DT, HM, TK, ND, DTD], [LP, HH, TM, TH, H1], [NAM, VIT, LAO, HM, TK],
];
/** Nhóm của một màn: hai màn một chương; màn sau trong chương xoay thứ tự để đổi nhóm mục tiêu. */
export function nhomCuaMan(level, kho, n) {
  const c = CHUONG[Math.floor((level - 1) / 2) % CHUONG.length], k = (level - 1) % 2 ? 1 : 0;
  const ten = [...c.slice(k), ...c.slice(0, k)];
  for (const g of kho) if (!ten.includes(g.name)) ten.push(g.name);                    // kho dự phòng thiếu nhóm thì lấy nhóm khác thế vào
  // rifampicin, streptomycin cũng là kháng sinh: hai nhóm này không bao giờ đứng chung một màn
  const cam = c.includes(LAO) ? KS : LAO, mau = new Set(), co = [];
  for (const t of ten) { const g = t !== cam && kho.find((x) => x.name === t); if (g && !mau.has(g.hex)) { mau.add(g.hex); co.push(t); } }     // hai nhóm trùng màu không đứng chung một màn
  let r = [];
  for (let k2 = n; k2 <= co.length && r.length < n; k2++) r = layNhom(kho, co.slice(0, k2)).filter((g) => g.drugs.length >= 2);
  return r.slice(0, n);
}
