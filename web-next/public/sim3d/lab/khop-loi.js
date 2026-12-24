// So lời người học nói (chữ do trình duyệt nhận ra) với các câu trả lời gợi ý. Không phụ thuộc gì để chạy thử được bằng Node.
const SO = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], CHUC = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const chuSo = (n) => (n < 20 ? SO[n] : n < 100 ? CHUC[Math.floor(n / 10)] + (n % 10 ? ' ' + SO[n % 10] : '') : n < 1000 ? SO[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + chuSo(n % 100) : '') : String(n));
export const tach = (t) => String(t).toLowerCase().replace(/[’‘]/g, "'").replace(/wi-?\s?fi/g, 'wifi').replace(/(\d{1,2}):(\d{2})/g, (_, a, b) => `${a} ${+b || ''}`).replace(/\$(\d+)/g, '$1 dollars')
  .replace(/\d+/g, (d) => ` ${chuSo(+d)} `).replace(/won't/g, 'will not').replace(/can't/g, 'can not').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would').replace(/\b(it|that|what|here|there|he|she)'s\b/g, '$1 is')
  .replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
/** Dãy con chung dài nhất: trả về vị trí các từ của b có trong a, đúng thứ tự. */
export function chung(a, b) { const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]); const o = []; for (let i = 0, j = 0; i < n && j < m;) if (a[i] === b[j]) { o.push(j); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; return o; }
export const giong = (nghe, cau) => { const a = tach(nghe), b = tach(cau); return b.length ? (2 * chung(a, b).length) / (a.length + b.length) : 0; };
/** Chọn câu khớp nhất. Trả { i, diem } hoặc null khi không khớp câu nào.
 *  Nói giống hẳn một câu gợi ý thì lấy câu đó; nói bằng lời của mình thì cần đủ các nhóm từ khoá của câu đúng. */
export function khopLoi(nghe, dap) {
  const a = new Set(tach(nghe)); if (!a.size) return null; const d = dap.map((x) => giong(nghe, x.en)), i = d.indexOf(Math.max(...d)); if (d[i] >= 0.8) return { i, diem: d[i] };
  const k = dap.findIndex((x) => x.ok && x.khoa?.length && x.khoa.every((g) => g.some((w) => tach(w).every((q) => a.has(q))))); if (k >= 0 && !(d[i] >= 0.65 && !dap[i].ok && d[i] > d[k] + 0.1)) return { i: k, diem: Math.max(0.8, d[k]), rieng: d[k] < 0.8 };
  return d[i] >= 0.6 ? { i, diem: d[i] } : null;
}
