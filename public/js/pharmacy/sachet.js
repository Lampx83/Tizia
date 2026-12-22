// Gói thuốc (sachet) dạng túi màng nhôm ép nhiệt — thiết kế lại theo ảnh nhãn mẫu giảng viên gửi (#264, 21/12).
//
// - Hình: túi chữ nhật đúng tỷ lệ ảnh mẫu, PHỒNG NHẸ ở giữa, 4 mép ép nhiệt dẹt xung quanh; màng nhôm cán mờ
//   trắng/bạc nhạt (không còn khối nhựa xám dày như bản cũ).
// - Nhãn: chỉ chữ (bỏ hình minh hoạ bàn tay, cốc nước…), bám màu + bố cục ảnh mẫu, in tràn mặt túi.
//   Texture 1024×1024 cho mỗi mặt (vẽ theo toạ độ logic rồi co giãn vào ô vuông → lên mặt túi đúng tỷ lệ).
// - NSX / số lô / HSD / SĐK: KHÔNG lấy từ ảnh mẫu — lấy từ dữ liệu thuốc trong danh mục (drug.lot, mfgDate,
//   expDate, regNo; thiếu thì thử meta).
//
// Thêm gói mới: thêm 1 mục vào DESIGNS (khớp theo drug.id), mỗi mục có aspect = rộng/cao, front(), back().
import * as THREE from 'three';

const TEX = 1024;
const FONT = 'Arial, Helvetica, sans-serif';

// ── tiện ích vẽ chữ ────────────────────────────────────────────────────────────
function fitFont(ctx, text, maxW, size, weight = 'bold', style = '') {
  let s = size;
  ctx.font = `${style} ${weight} ${s}px ${FONT}`;
  while (s > 8 && ctx.measureText(text).width > maxW) { s -= 1; ctx.font = `${style} ${weight} ${s}px ${FONT}`; }
  return s;
}
function wrap(ctx, text, x, y, maxW, lineH) {
  const words = String(text).split(/\s+/);
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lineH; line = w; }
    else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lineH; }
  return y;
}
// Đoạn có phần đầu in đậm ("CHỈ ĐỊNH: …") rồi chữ thường nối tiếp, tự xuống dòng.
function richPara(ctx, head, body, x, y, maxW, size, lineH, color) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px ${FONT}`;
  const hw = ctx.measureText(head + ' ').width;
  if (hw > maxW * 0.55) {      // đầu mục dài → in đậm riêng (tự xuống dòng), nội dung xuống dòng dưới
    y = wrap(ctx, head, x, y, maxW, lineH);
    ctx.font = `${size}px ${FONT}`;
    return wrap(ctx, body, x, y, maxW, lineH);
  }
  const words = String(body).split(/\s+/).filter(Boolean);
  let line = '', first = true, avail = maxW - hw;
  const flush = () => {
    if (first) { ctx.font = `bold ${size}px ${FONT}`; ctx.fillText(head, x, y); ctx.font = `${size}px ${FONT}`; ctx.fillText(line, x + hw, y); first = false; }
    else { ctx.font = `${size}px ${FONT}`; ctx.fillText(line, x, y); }
    y += lineH; line = ''; avail = maxW;
  };
  ctx.font = `${size}px ${FONT}`;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > avail && line) { flush(); ctx.font = `${size}px ${FONT}`; line = w; }
    else line = t;
  }
  if (line || first) flush();
  return y;
}
// Mép ép nhiệt: dải bạc nhạt + gân răng cưa mảnh chạy dọc 4 cạnh.
function sealBorder(ctx, W, H, m) {
  ctx.fillStyle = '#eef1f4';
  ctx.fillRect(0, 0, W, m); ctx.fillRect(0, H - m, W, m); ctx.fillRect(0, 0, m, H); ctx.fillRect(W - m, 0, m, H);
  ctx.strokeStyle = 'rgba(148,163,184,.55)'; ctx.lineWidth = 1.2;
  for (let i = 1; i <= 4; i++) {
    const o = (m / 5) * i;
    ctx.strokeRect(o, o, W - 2 * o, H - 2 * o);
  }
}
function batchInfo(drug, meta) {
  const pick = (...k) => { for (const o of [drug, meta]) for (const kk of k) if (o && o[kk]) return String(o[kk]); return '—'; };
  return {
    lot: pick('lot', 'batch', 'lotNo'),
    mfg: pick('mfgDate', 'nsx', 'mfg'),
    exp: pick('expDate', 'hsd', 'exp'),
    sdk: pick('regNo', 'sdk'),
  };
}

// ── 3 mẫu nhãn ────────────────────────────────────────────────────────────────
const DESIGNS = {
  // HAPACOL 150 (DHG) — túi đứng, khung xanh ngọc nhạt, băng đỏ "HAPACOL", số 150 lớn.
  'otck-028': {
    aspect: 0.65,
    front(ctx, W, H, drug) {
      const m = 46;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      sealBorder(ctx, W, H, m);
      const px = m + 22, py = m + 40, pw = W - 2 * px, ph = H - 2 * py;
      const g = ctx.createLinearGradient(0, py, 0, py + ph);
      g.addColorStop(0, '#d8f1f4'); g.addColorStop(1, '#b6e3ea');
      ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph);
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.fillStyle = '#d7262b'; ctx.font = `bold 30px ${FONT}`; ctx.fillText('DHG PHARMA', px + 26, py + 56);
      // băng đỏ hình mũi tên
      const by = py + 90, bh = 120;
      ctx.fillStyle = '#d7262b';
      ctx.beginPath(); ctx.moveTo(px, by); ctx.lineTo(px + pw - 70, by); ctx.lineTo(px + pw - 10, by + bh / 2);
      ctx.lineTo(px + pw - 70, by + bh); ctx.lineTo(px, by + bh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; fitFont(ctx, 'HAPACOL', pw - 120, 84, '900', 'italic'); ctx.fillText('HAPACOL', px + 26, by + 88);
      // 150 lớn, xanh ngọc viền trắng
      ctx.font = `italic 900 210px ${FONT}`; ctx.textAlign = 'center';
      ctx.lineWidth = 14; ctx.strokeStyle = '#ffffff'; ctx.strokeText('150', W / 2, by + bh + 215);
      ctx.fillStyle = '#25aab6'; ctx.fillText('150', W / 2, by + bh + 215);
      ctx.textAlign = 'left';
      let y = by + bh + 300;
      ctx.fillStyle = '#d7262b'; ctx.font = `italic bold 36px ${FONT}`; ctx.fillText('PARACETAMOL 150 mg', px + 26, y); y += 56;
      ctx.font = `bold 44px ${FONT}`; ctx.fillText('THUỐC HẠ SỐT', px + 26, y); y += 54;
      fitFont(ctx, 'GIẢM ĐAU CHO TRẺ', pw - 52, 44); ctx.fillText('GIẢM ĐAU CHO TRẺ', px + 26, y);
      // dải xanh đáy
      const wy = py + ph - 170;
      ctx.fillStyle = '#26a9b4';
      ctx.beginPath(); ctx.moveTo(px, wy + 30); ctx.quadraticCurveTo(px + pw * 0.5, wy - 30, px + pw, wy + 10);
      ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.font = `900 42px ${FONT}`; ctx.fillText('MÙI CAM • VỊ NGỌT', W / 2, wy + 82);
      fitFont(ctx, 'Gói 0,9g • Thuốc bột sủi bọt', pw - 40, 32, 'normal', 'italic'); ctx.fillText('Gói 0,9g • Thuốc bột sủi bọt', W / 2, wy + 130);
      ctx.textAlign = 'left';
    },
    back(ctx, W, H, drug, meta) {
      const m = 46, b = batchInfo(drug, meta);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      sealBorder(ctx, W, H, m);
      const C = '#1595a3', x = m + 34, maxW = W - 2 * m - 34 - 92;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      let y = m + 70;
      ctx.fillStyle = C; ctx.font = `bold 27px ${FONT}`; ctx.fillText('THÀNH PHẦN:', x, y); y += 36;
      ctx.font = `25px ${FONT}`; ctx.fillText('Paracetamol .................. 150 mg', x, y); y += 32;
      ctx.fillText('Tá dược vừa đủ ................. 1 gói', x, y); y += 40;
      y = richPara(ctx, 'CHỈ ĐỊNH:', 'Thuốc dùng điều trị triệu chứng đau từ nhẹ đến vừa và/hoặc sốt. Dạng bào chế và hàm lượng này phù hợp cho trẻ em có cân nặng từ 8 - 30 kg (khoảng từ 6 tháng đến 11 tuổi).', x, y, maxW, 25, 32, C) + 8;
      y = richPara(ctx, 'CÁCH DÙNG - CHỐNG CHỈ ĐỊNH VÀ CÁC THÔNG TIN KHÁC:', 'Xem trong tờ hướng dẫn sử dụng thuốc kèm theo.', x, y, maxW, 25, 32, C) + 8;
      y = richPara(ctx, 'TIÊU CHUẨN:', 'TCCS.', x, y, maxW, 25, 32, C) + 14;
      ctx.font = `bold 25px ${FONT}`;
      y = wrap(ctx, 'BẢO QUẢN: NƠI KHÔ, NHIỆT ĐỘ KHÔNG QUÁ 30°C, TRÁNH ÁNH SÁNG.', x, y, maxW, 32) + 16;
      ctx.font = `24px ${FONT}`; ctx.fillText('Cơ sở sản xuất:', x, y); y += 32;
      ctx.font = `bold 25px ${FONT}`; y = wrap(ctx, 'CÔNG TY CỔ PHẦN DƯỢC HẬU GIANG - Chi nhánh nhà máy dược phẩm DHG tại Hậu Giang', x, y, maxW, 31);
      ctx.font = `23px ${FONT}`;
      y = wrap(ctx, 'Lô B2 - B3, Khu công nghiệp Tân Phú Thạnh - giai đoạn 1, xã Tân Phú Thạnh, huyện Châu Thành A, tỉnh Hậu Giang, Việt Nam', x, y, maxW, 30);
      // Số lô / NSX / HD / SĐK — dải dọc mép phải như ảnh mẫu, lấy từ dữ liệu thuốc.
      ctx.save();
      ctx.translate(W - m - 30, H - m - 40); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#0f5f68'; ctx.font = `bold 30px ${FONT}`;
      ctx.fillText(`Số lô SX: ${b.lot}   NSX: ${b.mfg}   HD: ${b.exp}`, 0, 0);
      ctx.font = `24px ${FONT}`; ctx.fillText(`SĐK: ${b.sdk}`, 0, -40);
      ctx.restore();
    },
  },

  // ACEMUC 200 mg (Sanofi) — túi ngang, nửa trái trắng sọc xanh dương, nửa phải cam–vàng, nhãn "HO CÓ ĐÀM".
  'otck-041': {
    aspect: 1.25,
    front(ctx, W, H) {
      const m = 42;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      // nền cam-vàng bên phải (đường chéo)
      const g = ctx.createLinearGradient(W * 0.4, 0, W, H);
      g.addColorStop(0, '#fbbf24'); g.addColorStop(0.55, '#f59e0b'); g.addColorStop(1, '#f97316');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(W * 0.70, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.56, H); ctx.closePath(); ctx.fill();
      // 2 sọc xanh dương chéo (tên thuốc nằm trọn trên nền trắng bên trái như ảnh mẫu)
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.moveTo(W * 0.64, 0); ctx.lineTo(W * 0.70, 0); ctx.lineTo(W * 0.56, H); ctx.lineTo(W * 0.48, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath(); ctx.moveTo(0, H * 0.30); ctx.lineTo(W * 0.50, 0); ctx.lineTo(W * 0.55, 0); ctx.lineTo(0, H * 0.40); ctx.closePath(); ctx.fill();
      sealBorder(ctx, W, H, m);
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      // tên thuốc
      ctx.fillStyle = '#1e3a8a'; ctx.font = `900 124px ${FONT}`; ctx.fillText('Acemuc', m + 40, H * 0.66);
      const nameW = ctx.measureText('Acemuc').width;
      ctx.font = `bold 34px ${FONT}`; ctx.fillText('®', m + 40 + nameW + 6, H * 0.66 - 100);
      ctx.font = `36px ${FONT}`; ctx.fillText('Acetylcysteine 200 mg', m + 46, H * 0.66 + 54);
      // nhãn HO CÓ ĐÀM
      const tx = W * 0.68, ty = H * 0.20, tw = W * 0.27, th = 90;
      ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 14); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; fitFont(ctx, 'HO CÓ ĐÀM', tw - 24, 56, '900'); ctx.fillText('HO CÓ ĐÀM', tx + tw / 2, ty + 64);
      ctx.textAlign = 'left'; ctx.fillStyle = '#7c2d12'; ctx.font = `bold 42px ${FONT}`;
      let y = ty + th + 66;
      for (const t of ['Long đàm', 'Tiêu nhầy', 'Giảm ho']) { ctx.fillText(t, tx + 24, y); y += 52; }
      ctx.font = `30px ${FONT}`; ctx.fillText('Gói 1g thuốc cốm', tx + 24, y + 6);
      ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#3b0764'; ctx.fillText('sanofi', tx + 24, y + 62);
    },
    back(ctx, W, H, drug, meta) {
      const m = 42, b = batchInfo(drug, meta);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      sealBorder(ctx, W, H, m);
      // 2 dấu xanh ở mép như ảnh mẫu
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(W - m - 4, m + 20, m, 70); ctx.fillRect(m * 0.2, H - m - 120, m, 70);
      const C = '#1e3a8a', x = m + 40, maxW = W - 2 * m - 80;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = C;
      let y = m + 72;
      ctx.font = `bold 34px ${FONT}`; ctx.fillText('LIỀU VÀ CÁCH DÙNG:', x, y); y += 46;
      ctx.font = `31px ${FONT}`;
      y = wrap(ctx, '- Trẻ em từ 2 - 7 tuổi: 1 gói/lần, ngày 2 lần', x, y, maxW, 40);
      y = wrap(ctx, '- Người lớn và trẻ em trên 7 tuổi: 1 gói/lần, ngày 3 lần', x, y, maxW, 40);
      ctx.font = `bold 31px ${FONT}`; y = wrap(ctx, 'Hòa tan thuốc trong nửa ly nước.', x, y, maxW, 40) + 4;
      ctx.setLineDash([8, 7]); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + maxW, y - 18); ctx.stroke(); ctx.setLineDash([]);
      y += 22;
      ctx.font = `29px ${FONT}`; ctx.fillText('Sản xuất tại:', x, y); y += 40;
      ctx.font = `bold 31px ${FONT}`; ctx.fillText('CÔNG TY CỔ PHẦN SANOFI VIỆT NAM', x, y); y += 40;
      ctx.font = `28px ${FONT}`;
      y = wrap(ctx, 'Lô I-8-2, Đường D8, Khu Công nghệ cao, Phường Long Thạnh Mỹ, TP. Thủ Đức, TP. Hồ Chí Minh, Việt Nam.', x, y, maxW, 37) + 14;
      // khung lô / NSX / HD lấy từ dữ liệu
      const bx = x + maxW * 0.30, bw = maxW * 0.70;
      ctx.fillStyle = '#eef2ff'; ctx.strokeStyle = C; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(bx, y, bw, 160, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C; let yy = y + 44;
      for (const [k, v] of [['Số lô SX / Batch:', b.lot], ['Ngày SX / Mfg:', b.mfg], ['HD / Exp.:', b.exp]]) {
        ctx.font = `27px ${FONT}`; ctx.fillText(k, bx + 22, yy); ctx.font = `bold 31px ${FONT}`; ctx.fillText(v, bx + 22 + 250, yy); yy += 44;
      }
      ctx.font = `25px ${FONT}`; ctx.fillText(`SĐK: ${b.sdk}`, x, y + 44);
    },
  },

  // AUGMENTIN 500 mg/62,5 mg trẻ em (GSK) — túi đứng, chữ AUGMENTIN xanh, mảng xanh dương lớn, dải xanh lá "trẻ em".
  'rxk-037': {
    aspect: 0.87,
    front(ctx, W, H, drug) {
      const m = 44;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      sealBorder(ctx, W, H, m);
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const x = m + 30, maxW = W - 2 * m - 60;
      ctx.fillStyle = '#1f4e9c'; ctx.font = `bold 26px ${FONT}`; ctx.fillText('AMOXICILLIN - ACID CLAVULANIC', x + 6, m + 66);
      fitFont(ctx, 'AUGMENTIN', maxW - 40, 150, '900'); ctx.fillText('AUGMENTIN', x, m + 200);
      ctx.font = `bold 30px ${FONT}`; ctx.fillText('®', x + maxW - 34, m + 110);
      ctx.fillStyle = '#16a34a'; ctx.font = `bold 96px ${FONT}`; ctx.fillText('500', x + 6, m + 310);
      ctx.font = `bold 52px ${FONT}`; ctx.fillText('MG/62,5 mg', x + 200, m + 306);
      if (drug?.isRx) {   // ký hiệu thuốc kê đơn
        ctx.fillStyle = '#b91c1c'; ctx.font = `bold 34px ${FONT}`; ctx.fillText('Rx  Thuốc kê đơn', x + maxW - 290, m + 360);
      }
      // mảng xanh dương + dải xanh lá
      const py = m + 380, ph = H - m - 40 - py;
      ctx.fillStyle = '#1e88d8'; ctx.fillRect(m + 16, py, W - 2 * m - 32, ph);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(W * 0.42, py - 6, W - m - 16 - W * 0.42, 92);
      ctx.fillStyle = '#ffffff'; ctx.font = `900 64px ${FONT}`; ctx.fillText('trẻ em', W * 0.42 + 40, py + 66);
      ctx.fillStyle = '#facc15'; ctx.fillRect(W * 0.42 - 2, py + 116, 34, 34);
      ctx.fillStyle = '#ffffff'; ctx.font = `bold 58px ${FONT}`;
      ctx.fillText('bột pha', W * 0.42 + 46, py + 150); ctx.fillText('hỗn dịch', W * 0.42 + 46, py + 214);
      ctx.font = `bold 38px ${FONT}`;
      ctx.fillText('Amoxicillin - Acid Clavulanic', x, py + ph - 110);
      ctx.font = `bold 34px ${FONT}`; ctx.fillText('tỉ lệ: 8/1', x, py + 70);
      ctx.font = `30px ${FONT}`; ctx.fillText('GlaxoSmithKline', x, py + ph - 52);
    },
    back(ctx, W, H, drug, meta) {
      const m = 44, b = batchInfo(drug, meta);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      sealBorder(ctx, W, H, m);
      const C = '#0e7490', x = m + 36, maxW = W - 2 * m - 72;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = C;
      // đường cắt (theo hướng dẫn "cắt gói thuốc theo đường kẻ")
      ctx.setLineDash([14, 10]); ctx.strokeStyle = C; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(m + 10, m + 40); ctx.lineTo(W - m - 10, m + 40); ctx.stroke(); ctx.setLineDash([]);
      let y = m + 96;
      ctx.font = `bold 30px ${FONT}`; ctx.fillText('Công thức:', x, y); y += 38;
      ctx.font = `28px ${FONT}`; ctx.fillText('Mỗi gói chứa:', x, y); y += 36;
      y = wrap(ctx, '500mg amoxicillin (dạng amoxicillin trihydrate)', x, y, maxW, 36);
      y = wrap(ctx, '62,5mg acid clavulanic (dạng kali clavulanate)', x, y, maxW, 36) + 14;
      ctx.font = `bold 30px ${FONT}`; ctx.fillText('Hướng dẫn sử dụng:', x, y); y += 38;
      ctx.font = `28px ${FONT}`;
      for (const t of ['1. Cắt gói thuốc theo đường kẻ trên nhãn và đổ toàn bộ bột thuốc vào cốc.', '2. Tráng gói thuốc bằng nước.',
        '3. Đổ nước từ gói thuốc vào cốc.', '4. Khuấy kỹ và uống ngay.']) y = wrap(ctx, t, x, y, maxW, 35);
      y += 14;
      ctx.font = `bold 27px ${FONT}`; y = wrap(ctx, 'Glaxo Wellcome Production, 53100 Mayenne, Pháp', x, y, maxW, 34);
      ctx.font = `25px ${FONT}`;
      y = wrap(ctx, 'Augmentin là nhãn hiệu thương mại đã đăng ký của GlaxoSmithKline group of companies', x, y, maxW, 32);
      ctx.fillText(`SĐK: ${b.sdk}`, x, y + 6);
      // dải đen in Lot / NSX / Exp như ảnh mẫu — dữ liệu từ danh mục
      const sh = 150, sy = H - m - sh;
      ctx.fillStyle = '#1f1f1f'; ctx.fillRect(m, sy, W - 2 * m, sh);
      ctx.fillStyle = '#ffffff'; ctx.font = `26px ${FONT}`; ctx.fillText('Lot:', x, sy + 46); ctx.fillText('NSX:', x + maxW * 0.48, sy + 46);
      ctx.fillText('Exp.:', x, sy + 112);
      ctx.font = `bold 36px ${FONT}`;
      ctx.fillText(b.lot, x + 64, sy + 48); ctx.fillText(b.mfg, x + maxW * 0.48 + 74, sy + 48); ctx.fillText(b.exp, x + 80, sy + 114);
    },
  },
};

export function hasSachetDesign(drug) { return !!(drug && DESIGNS[drug.id]); }

// Ảnh canvas 1024×1024 của từng mặt, cache theo thuốc (mỗi mesh tạo CanvasTexture riêng từ canvas này
// nên xoá mesh không làm hỏng mesh khác).
const _canvasCache = new Map();
function faceCanvas(drug, meta, side) {
  const key = drug.id + ':' + side;
  if (_canvasCache.has(key)) return _canvasCache.get(key);
  const d = DESIGNS[drug.id];
  const LH = 1000, LW = Math.round(LH * d.aspect);   // toạ độ logic theo đúng tỷ lệ túi
  const c = document.createElement('canvas'); c.width = TEX; c.height = TEX;
  const ctx = c.getContext('2d');
  ctx.scale(TEX / LW, TEX / LH);
  d[side](ctx, LW, LH, drug, meta);
  _canvasCache.set(key, c);
  return c;
}
function faceTexture(drug, meta, side) {
  const tex = new THREE.CanvasTexture(faceCanvas(drug, meta, side));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Mặt túi phồng: lưới phẳng, đẩy z theo "gối" bên trong phần mép ép (mép giữ phẳng).
function pillowGeometry(w, h, seal, bulge) {
  const geo = new THREE.PlaneGeometry(w, h, 28, 36);
  const p = geo.attributes.position;
  const ax = w / 2 - seal, ay = h / 2 - seal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    let z = 0;
    if (Math.abs(x) < ax && Math.abs(y) < ay) {
      const fx = 1 - Math.pow(Math.abs(x) / ax, 4), fy = 1 - Math.pow(Math.abs(y) / ay, 4);
      z = bulge * Math.sqrt(fx * fy);
    }
    p.setZ(i, z + 0.0004);
  }
  geo.computeVertexNormals();
  return geo;
}

// Dựng gói: nằm phẳng trên mặt XZ, mặt trước hướng +Y, đầu nhãn quay về −Z (khớp gói cũ ở simulation.js).
// width = chiều rộng túi (m); chiều cao suy ra từ tỷ lệ ảnh mẫu.
export function buildSachet({ drug, meta, width }) {
  const d = DESIGNS[drug.id];
  const w = width, h = width / d.aspect;
  const seal = Math.min(w, h) * 0.045, bulge = Math.min(w, h) * 0.05;
  const foil = { roughness: 0.55, metalness: 0.12 };
  const inner = new THREE.Group();
  const front = new THREE.Mesh(pillowGeometry(w, h, seal, bulge),
    new THREE.MeshStandardMaterial({ map: faceTexture(drug, meta, 'front'), ...foil }));
  const backGeo = pillowGeometry(w, h, seal, bulge); backGeo.rotateY(Math.PI);
  const back = new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial({ map: faceTexture(drug, meta, 'back'), ...foil }));
  inner.add(front, back);
  inner.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(inner);
  g.userData.isSachetModel = true;
  return g;
}

// Xem nhanh texture 1 mặt (dùng khi chỉnh bố cục nhãn).
export function sachetFaceCanvas(drug, meta, side = 'front') { return DESIGNS[drug?.id] ? faceCanvas(drug, meta, side) : null; }
export function sachetAspect(drug) { return DESIGNS[drug?.id]?.aspect || null; }
