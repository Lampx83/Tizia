/* req #240: trợ lý AI ở góc màn hình — gửi kèm nhiệm vụ/bước người học đang làm để AI trả lời đúng ngữ cảnh */
window.EduTutorContext = function(){
  try{
    const n = typeof activeMissionN === 'function' ? activeMissionN() : 1;
    const hint = n >= 4 && window.m45Hint ? window.m45Hint(n) : n === 3 ? m3Hint() : n === 2 ? m2Hint() : (document.getElementById('pmZone')?.textContent || '');
    return `Trang "Nhà thuốc thực hành" (mô phỏng 3D nhà thuốc đạt chuẩn GPP cho sinh viên dược). Người học đang làm nhiệm vụ ${n} `
      + `(1: Lập dự trù và mua thuốc; 2: Kiểm nhập thuốc, niêm yết giá; 3: Bảo quản thuốc và sắp xếp hàng hóa; 4: Kiểm kê và kiểm soát chất lượng định kỳ; 5: Xử lý thuốc bị thu hồi). Gợi ý bước hiện tại trên màn hình: ${hint}. `
      + (typeof hintsOffFor === 'function' && hintsOffFor(n) ? 'Người học đã làm nhiệm vụ này từ 2 lần, gợi ý trên màn hình đã ẩn: hướng dẫn theo kiểu gợi mở, hỏi lại để người học tự nghĩ. ' : '')
      + 'Hãy hướng dẫn cách làm, giải thích quy định GPP liên quan; KHÔNG làm hộ hay đưa thẳng đáp án của bài.';
  }catch(e){ return 'Trang Nhà thuốc thực hành GPP'; }
};
