// Tự hạ độ nét khi máy vẽ chậm, để thao tác luôn mượt. Không đụng tới DOM nên thử được trong Node.
// buoc(ms): đưa vào khoảng cách giữa hai khung hình; trả về độ nét mới khi cần đổi, hoặc null.
export function tuHaDoNet(dau, { thap = 1, cham = 25, cho = 80 } = {}) {
  let net = dau, tb = 0, n = 0, truoc = null, xong = false;
  return {
    get net() { return net; }, get tb() { return tb; },
    buoc(ms) {
      if (xong || !(ms > 0) || ms > 250) return null;                       // bỏ khung bị ngắt quãng (đổi thẻ, tải tệp)
      n++; tb = n < 12 ? ms : tb * 0.94 + ms * 0.06; if (n < cho) return null; n = 0;
      if (truoc) { const [cu, t] = truoc; truoc = null; if (tb > t * 0.93) { net = cu; xong = true; return net; } }   // hạ nét không nhanh hơn: máy bị giới hạn ở chỗ khác, trả lại như cũ
      if (tb <= cham || net <= thap) return null;
      truoc = [net, tb]; net = Math.max(thap, Math.round(net * 0.78 * 100) / 100); return net;
    },
  };
}
