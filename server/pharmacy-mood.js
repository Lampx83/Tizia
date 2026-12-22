// Trạng thái tâm lý của bệnh nhân AI: nhận diện lời đồng cảm/giải thích/trấn an của dược sĩ → cảm xúc cho avatar 3D.
// Hàm thuần, không import express/DB. Giải thích cách viết các biểu thức: xem mục "MA TRẬN 2 NHÁNH" trong pharmacy.js.
export const REASSURE_RE = /(đừng\s*lo|không\s*(cần\s*)?lo|yên\s*tâm|bình\s*tĩnh|không\s*sao|không\s*đáng\s*(ngại|lo)|(tiêu\s*chảy|bệnh|tình\s*trạng|trường\s*hợp)[^.?!]{0,30}(nhẹ|bình\s*thường|thông\s*thường|phổ\s*biến|không\s*nghiêm\s*trọng|không\s*nguy\s*hiểm)|(chưa|không)\s*cần\s*(đi\s*)?(bệnh\s*viện|khám|đi\s*viện)|sẽ\s*(ổn|khỏi)\b|em\s*sẽ\s*tư\s*vấn)/i;
export const EMPATHY_RE = /((em|tôi|mình)\s*(cũng\s*|rất\s*)?(hiểu|biết|thấy|thông cảm|chia sẻ|đồng cảm)|thông cảm|đồng cảm|có vẻ\s*(rất\s*|khá\s*)?(đau|mệt|khó chịu|vội)|chắc\s*(là\s*)?(anh|chị)|(anh|chị)\s*(đang\s*)?(rất|khá|quá|hơi)\s*(đau|khó chịu|mệt|vội|bận|sốt ruột)|xin lỗi vì|làm phiền|mất thời gian|đừng lo|yên tâm)/i;
export const REASON_RE  = /(để[^.?!]{0,40}(an toàn|phù hợp|hiệu quả|đúng thuốc|chọn\s*(đúng\s*)?thuốc|tư vấn|dùng thuốc|đảm bảo|chắc chắn)|(vì|bởi|do)[^.?!]{0,40}(ibuprofen|alaxan|thuốc|dạ dày|gan|thận|dị ứng|tác dụng|tương tác|thận trọng|nguy cơ)|\blý do\b|\bsở dĩ\b|thận trọng|nguy cơ|nên\s*(em|tôi)\s*(phải|cần|xin phép)\s*(hỏi|kiểm tra))/i;
export function updateMoodState(scenario, s, text) {
  // GV #264 (21/12): biểu cảm khuôn mặt avatar theo tâm lý bệnh nhân. Trấn an → hết lo lắng/ngại ngùng.
  if (REASSURE_RE.test(text || '')) s.context.reassured = true;
  if (Array.isArray(scenario?.impatientLines)) {
    if (EMPATHY_RE.test(text)) s.context.empathyShown = true;
    if (REASON_RE.test(text))  s.context.reasonGiven  = true;
  }
  s.context.emotion = patientEmotion(scenario, s);
}
// Trạng thái cảm xúc của bệnh nhân AI cho avatar 3D: normal | anxious | hurried_grumpy | shy_embarrassed.
// Gốc = scenario.emotion (tính cách/tâm lý trong hồ sơ tình huống); chuyển về normal khi dược sĩ làm đúng:
//  · khó tính, vội (có impatientLines): dịu khi VỪA đồng cảm VỪA giải thích lý do (cùng điều kiện với pha 2 ở applyMood)
//  · lo lắng / e dè: dịu khi dược sĩ trấn an.
export const PATIENT_EMOTIONS = ['normal', 'anxious', 'hurried_grumpy', 'shy_embarrassed'];
export function patientEmotion(scenario, s) {
  const base = PATIENT_EMOTIONS.includes(scenario?.emotion) ? scenario.emotion : 'normal';
  const ctx = s?.context || {};
  if (base === 'hurried_grumpy') return (ctx.empathyShown && ctx.reasonGiven) ? 'normal' : base;
  if (base === 'anxious' || base === 'shy_embarrassed') return ctx.reassured ? 'normal' : base;
  return base;
}
