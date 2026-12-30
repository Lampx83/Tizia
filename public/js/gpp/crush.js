// =====================================================================
// PHARMA CRUSH — ghép 3 theo NHÓM TÁC DỤNG DƯỢC LÝ.
// Điểm sư phạm: 3 ô ăn nhau khi CÙNG NHÓM dược lý (thuốc có thể khác tên) —
// người chơi phải nhớ thuốc nào cùng nhóm mới ghép được. Dùng chung danh mục
// thuốc đã kiểm định của module GPP (data.js) để không sai chuyên môn.
// =====================================================================
import { DRUGS } from './data.js?v=gpp0906a';
import { NHOM, nhomCuaMan, chonThuoc } from './kho.js?v=gpp1229f';

// Tên, màu, ký hiệu và mô tả của từng nhóm nằm ở kho.js, dùng chung với Pharma Sort.
const COLORS = Object.fromEntries(NHOM.map((n) => [n.name, n]));

/** Làm sáng/tối 1 màu hex (pct>0 sáng, pct<0 tối) — dựng mặt sáng/tối của khối 3D. */
export function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (pct > 0 ? (255 - v) * pct : v * pct))));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}
/** Kho dự phòng (không có ảnh hộp), dùng khi không tải được danh mục. */
export function buildGroups() {
  return NHOM.map((n) => ({ ...n, drugs: DRUGS.filter((d) => (d.nhom === 'Thần kinh trung ương' ? 'Thần kinh' : d.nhom) === n.name)
    .map((d) => ({ ...d, nhom: n.name, bd: '', chat: [shortName(d)], anh: '' })) })).filter((g) => g.drugs.length >= 2);
}

/* =====================================================================
   MÀN CHƠI kiểu Candy Crush, làm lại 29/12/2026: càng đơn giản càng tốt, gợi ý giảm dần để vừa chơi vừa học.
   Trên bàn chỉ có viên thuốc. Ba màn đầu mỗi nhóm một màu, một hình. Từ màn 4, từng thuốc một mất màu và hình, chỉ còn tên;
   thuốc nhớ tốt nhất mất trước, thuốc hay nhầm được giữ màu lâu nhất. Từ màn 24 cả bàn chỉ còn tên thuốc.
   ===================================================================== */
export const soNhom = (level) => (level <= 2 ? 3 : level <= 20 ? 4 : 5);
/** Số thuốc mỗi nhóm: ít thì gặp lại nhiều lần trong một màn, dễ nhớ. */
export const soThuoc = (level) => (level <= 2 ? 2 : level <= 24 ? 3 : 4);
/** Tỉ lệ thuốc đã tắt gợi ý. Cứ năm màn có một màn dễ thở. */
export const tatGoiY = (level) => (level <= 3 ? 0 : Math.max(0.1, Math.min(1, 0.12 + (level - 4) * 0.045) - (level % 5 === 0 ? 0.12 : 0)));
/** Số viên mục tiêu cho mỗi lượt đi, theo số nhóm trên bàn. Đo bằng máy chơi thử: đi bừa vẫn qua được phần lớn, còn dư chừng một phần tư số lượt. */
const MOI_LUOT = { 3: 2, 4: 1.3, 5: 0.75 };

/** Bàn chỉ dùng thuốc một hoạt chất, mỗi hoạt chất một viên: tên ngắn, dễ nhớ. Nhóm nào không đủ thì mới lấy thêm thuốc phối hợp. */
function thuocGon(g, n) {
  const co = new Set(), rieng = [...g.drugs].sort(() => Math.random() - .5).filter((d) => !co.has(d.ten) && co.add(d.ten)), mot = rieng.filter((d) => (d.chat || []).length < 2);
  return { ...g, drugs: mot.length >= n ? mot : rieng.length >= 2 ? rieng : g.drugs };
}

/**
 * @param {object[]} kho kho thuốc từ taoKho() hoặc buildGroups()
 * @param {(d:object)=>number} trongSo thuốc nào nên gặp nhiều hơn (hay nhầm, chưa thuộc)
 * @param {(d:object)=>number} doNho thuốc nhớ tốt tới đâu: cao thì tắt gợi ý trước
 */
export function levelConfig(level, kho, trongSo, doNho = () => 0) {
  const pool = nhomCuaMan(level, kho, Math.min(kho.length, soNhom(level))).map((g) => chonThuoc(thuocGon(g, soThuoc(level)), soThuoc(level), trongSo));
  const thu = pool.map((g) => [...g.drugs].sort((a, b) => doNho(b) - doNho(a))), hang = [];
  for (let i = 0; i < soThuoc(level); i++) for (const ds of thu) if (ds[i]) hang.push(ds[i].id || ds[i].ten);
  const trang = new Set(hang.slice(0, Math.round(hang.length * tatGoiY(level))));
  const thach = level % 7 === 0, moves = (level <= 2 ? 16 : pool.length > 4 ? 24 : 22) + (thach ? 2 : 0);
  const can = (k) => Math.round(moves * MOI_LUOT[Math.max(3, pool.length)] * k);
  const goals = thach ? [0, 1].map((i) => ({ group: pool[i].name, need: can(0.76) })) : [{ group: pool[0].name, need: can(1) }];
  return { level, pool, goals, moves, trang, thach };
}
export const conLai = (goal, byGroup) => Math.max(0, goal.need - (byGroup[goal.group] || 0));
/** Sao theo số lượt còn dư. */
export const saoCua = (con, tong) => (con >= tong * 0.3 ? 3 : con >= tong * 0.12 ? 2 : 1);
export const goalsDone = (goals, byGroup) => goals.every((g) => !conLai(g, byGroup));

// ================== LƯỚI ==================
// Kích thước lưới thay đổi theo màn hình (điện thoại dùng lưới nhỏ hơn để mỗi
// hộp đủ to, đọc được tên thuốc). Gọi setGrid() trước khi dựng lưới mới.
export let ROWS = 6, COLS = 6;
export function setGrid(rows, cols) { ROWS = rows; COLS = cols; }

/** Tên ngắn hiển thị trên ô: bỏ hàm lượng và phần trong ngoặc. */
export function shortName(d) {
  return (d.ten || d.hoatChat || '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s*\d+([.,]\d+)?\s*(mg|mcg|g|ml|IU)(\/\S+)?\s*$/i, '')
    .trim();
}
const rnd = (n) => Math.floor(Math.random() * n);

function randCell(pool) {
  const g = pool[rnd(pool.length)];
  const d = g.drugs[rnd(g.drugs.length)];
  return { group: g.name, hex: g.hex, tag: g.tag, drug: d, sp: null, id: Math.random().toString(36).slice(2, 9) };
}

/** Sinh lưới KHÔNG có match sẵn và CHẮC CHẮN còn nước đi. */
export function newBoard(pool) {
  let b;
  let guard = 0;
  do {
    b = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        let cell, tries = 0;
        do {
          cell = randCell(pool);
          tries++;
          // tránh tạo sẵn 3 liên tiếp ngang/dọc
        } while (tries < 40 && (
          (c >= 2 && row[c - 1].group === cell.group && row[c - 2].group === cell.group) ||
          (r >= 2 && b[r - 1][c].group === cell.group && b[r - 2][c].group === cell.group)
        ));
        row.push(cell);
      }
      b.push(row);
    }
    guard++;
  } while (guard < 30 && (findMatches(b).size > 0 || !hasValidMove(b)));
  return b;
}

/** Tập ô nằm trong match ≥3 (theo NHÓM). Trả Set khoá "r,c". */
export function findMatches(board) {
  const hit = new Set();
  // ngang
  for (let r = 0; r < ROWS; r++) {
    let run = 1;
    for (let c = 1; c <= COLS; c++) {
      const same = c < COLS && board[r][c] && board[r][c - 1] && board[r][c].group === board[r][c - 1].group;
      if (same) run++;
      else {
        if (run >= 3) for (let k = c - run; k < c; k++) hit.add(r + ',' + k);
        run = 1;
      }
    }
  }
  // dọc
  for (let c = 0; c < COLS; c++) {
    let run = 1;
    for (let r = 1; r <= ROWS; r++) {
      const same = r < ROWS && board[r][c] && board[r - 1][c] && board[r][c].group === board[r - 1][c].group;
      if (same) run++;
      else {
        if (run >= 3) for (let k = r - run; k < r; k++) hit.add(k + ',' + c);
        run = 1;
      }
    }
  }
  return hit;
}

function swapCells(b, r1, c1, r2, c2) {
  const t = b[r1][c1]; b[r1][c1] = b[r2][c2]; b[r2][c2] = t;
}

/** Hoán đổi thử — true nếu tạo được match. Luôn trả lưới về trạng thái cũ. */
export function wouldMatch(board, r1, c1, r2, c2) {
  // đổi chỗ dính viên nổ luôn hợp lệ
  if ((board[r1][c1] && board[r1][c1].sp) || (board[r2][c2] && board[r2][c2].sp)) return true;
  swapCells(board, r1, c1, r2, c2);
  const ok = findMatches(board).size > 0;
  swapCells(board, r1, c1, r2, c2);
  return ok;
}

/** Còn nước đi hợp lệ nào không (chống kẹt lưới). */
export function hasValidMove(board) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c + 1 < COLS && wouldMatch(board, r, c, r, c + 1)) return true;
    if (r + 1 < ROWS && wouldMatch(board, r, c, r + 1, c)) return true;
  }
  return false;
}

/** Tìm 1 nước đi gợi ý — trả {r1,c1,r2,c2} hoặc null. */
export function findHint(board) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c + 1 < COLS && wouldMatch(board, r, c, r, c + 1)) return { r1: r, c1: c, r2: r, c2: c + 1 };
    if (r + 1 < ROWS && wouldMatch(board, r, c, r + 1, c)) return { r1: r, c1: c, r2: r + 1, c2: c };
  }
  return null;
}

// ---------- viên nổ: ghép từ bốn viên trở lên thì được một viên, nổ vùng 3×3 quanh nó ----------

/** Các đoạn ≥3 ô liên tiếp cùng nhóm. Trả [{cells:[[r,c]…], dir:'h'|'v', len, group}]. */
export function findRuns(board) {
  const runs = [];
  for (let r = 0; r < ROWS; r++) {
    let s = 0;
    for (let c = 1; c <= COLS; c++) {
      const same = c < COLS && board[r][c] && board[r][s] && board[r][c].group === board[r][s].group;
      if (!same) {
        if (c - s >= 3) runs.push({ dir: 'h', len: c - s, group: board[r][s].group,
          cells: Array.from({ length: c - s }, (_, i) => [r, s + i]) });
        s = c;
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    let s = 0;
    for (let r = 1; r <= ROWS; r++) {
      const same = r < ROWS && board[r][c] && board[s][c] && board[r][c].group === board[s][c].group;
      if (!same) {
        if (r - s >= 3) runs.push({ dir: 'v', len: r - s, group: board[s][c].group,
          cells: Array.from({ length: r - s }, (_, i) => [s + i, c]) });
        s = r;
      }
    }
  }
  return runs;
}

const keyOf = (r, c) => r + ',' + c;

/** Thêm các ô bị viên nổ cuốn theo (nổ dây chuyền). */
export function expandSpecials(board, seed) {
  const out = new Set(seed), queue = [...seed], fired = new Set();
  while (queue.length) {
    const k = queue.pop(), [r, c] = k.split(',').map(Number);
    if (!board[r][c] || !board[r][c].sp || fired.has(k)) continue;
    fired.add(k);
    for (let rr = Math.max(0, r - 1); rr <= Math.min(ROWS - 1, r + 1); rr++) for (let cc = Math.max(0, c - 1); cc <= Math.min(COLS - 1, c + 1); cc++) {
      if (board[rr][cc]) { out.add(keyOf(rr, cc)); queue.push(keyOf(rr, cc)); }
    }
  }
  return out;
}

/**
 * Lập kế hoạch cho một lượt ăn: ô nào bị xoá và vật phẩm đặc biệt nào được tạo.
 * @param {Array} board
 * @param {{r:number,c:number}|null} swapAt ô người chơi vừa chạm (ưu tiên đặt vật phẩm ở đây)
 */
export function planMatches(board, swapAt) {
  const runs = findRuns(board);
  if (!runs.length) return null;
  const base = new Set();
  runs.forEach(run => run.cells.forEach(([r, c]) => base.add(keyOf(r, c))));

  // ô nằm ở giao của 1 đoạn ngang và 1 đoạn dọc → hình L/T
  const hSet = new Set(), vSet = new Set();
  runs.forEach(run => run.cells.forEach(([r, c]) => (run.dir === 'h' ? hSet : vSet).add(keyOf(r, c))));
  const crosses = [...hSet].filter(k => vSet.has(k));

  const creates = [];
  const taken = new Set();
  const pickSpot = (run) => {
    if (swapAt) { const k = keyOf(swapAt.r, swapAt.c);
      if (run.cells.some(([r, c]) => keyOf(r, c) === k) && !taken.has(k)) return [swapAt.r, swapAt.c]; }
    const mid = run.cells[Math.floor(run.cells.length / 2)];
    return taken.has(keyOf(mid[0], mid[1])) ? run.cells.find(([r, c]) => !taken.has(keyOf(r, c))) || mid : mid;
  };
  // hình L/T trước (ưu tiên cao hơn đoạn 4)
  for (const k of crosses) {
    if (taken.has(k)) continue;
    const [r, c] = k.split(',').map(Number);
    const cell = board[r][c]; if (!cell) continue;
    taken.add(k);
    creates.push({ r, c, sp: 'no', group: cell.group, hex: cell.hex, tag: cell.tag, drug: cell.drug });
  }
  for (const run of runs) {
    const cross = run.cells.some(([r, c]) => taken.has(keyOf(r, c)) && crosses.includes(keyOf(r, c)));
    if (cross) continue;
    if (run.len < 4) continue;
    const spot = pickSpot(run); if (!spot) continue;
    const k = keyOf(spot[0], spot[1]); if (taken.has(k)) continue;
    const cell = board[spot[0]][spot[1]]; if (!cell) continue;
    taken.add(k);
    creates.push({ r: spot[0], c: spot[1], group: cell.group, hex: cell.hex, tag: cell.tag, drug: cell.drug, sp: 'no' });
  }
  const clear = expandSpecials(board, base);
  return { clear, creates, runs };
}

/** Người chơi kéo thẳng một viên nổ. */
export function triggerSpecial(board, r, c) { return board[r][c] && board[r][c].sp ? expandSpecials(board, new Set([keyOf(r, c)])) : null; }

/** Đặt các vật phẩm đặc biệt vừa tạo lên bàn (gọi SAU khi đã xoá). */
export function placeSpecials(board, creates) {
  for (const s of creates) {
    board[s.r][s.c] = { group: s.group, hex: s.hex, tag: s.tag, drug: s.drug, sp: s.sp,
      id: Math.random().toString(36).slice(2, 9) };
  }
}

/** Lấy các ô trúng khỏi bàn. Trả số viên theo nhóm và danh sách thuốc đã lấy. */
export function clearMatches(board, hits) {
  const byGroup = {}, drugs = [];
  for (const key of hits) {
    const [r, c] = key.split(',').map(Number), cell = board[r][c]; if (!cell) continue;
    byGroup[cell.group] = (byGroup[cell.group] || 0) + 1; drugs.push(cell.drug); board[r][c] = null;
  }
  return { byGroup, drugs, count: drugs.length };
}

/** Số vòng combo tối đa cho 1 nước đi — quá dài thì mất kiểm soát, không vui. */
export const MAX_CHAIN = 3;

/**
 * Rơi xuống + đổ ô mới từ trên.
 * @param {boolean} noNewMatch true = ô mới sinh ra KHÔNG tạo bộ 3 (dừng chuỗi combo).
 */
export function applyGravity(board, pool, noNewMatch = false) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][c]) { board[write][c] = board[r][c]; if (write !== r) board[r][c] = null; write--; }
    }
    for (let r = write; r >= 0; r--) {
      let cell, tries = 0;
      do {
        cell = randCell(pool);
        tries++;
        if (!noNewMatch) break;
        // tránh tạo sẵn 3 liên tiếp với các ô đã có quanh vị trí này
        const g = cell.group;
        const left2  = c >= 2 && board[r][c-1] && board[r][c-2] && board[r][c-1].group === g && board[r][c-2].group === g;
        const right2 = c < COLS-2 && board[r][c+1] && board[r][c+2] && board[r][c+1].group === g && board[r][c+2].group === g;
        const mid    = c >= 1 && c < COLS-1 && board[r][c-1] && board[r][c+1] && board[r][c-1].group === g && board[r][c+1].group === g;
        const down2  = r < ROWS-2 && board[r+1][c] && board[r+2][c] && board[r+1][c].group === g && board[r+2][c].group === g;
        if (!left2 && !right2 && !mid && !down2) break;
      } while (tries < 40);
      board[r][c] = cell;
    }
  }
}

/** Ô tại (r,c) hiện có nằm trong bộ 3 nào không. */
function cellInMatch(board, r, c) {
  const g = board[r][c] && board[r][c].group; if (!g) return false;
  let run = 1;
  for (let i = c - 1; i >= 0 && board[r][i] && board[r][i].group === g; i--) run++;
  for (let i = c + 1; i < COLS && board[r][i] && board[r][i].group === g; i++) run++;
  if (run >= 3) return true;
  run = 1;
  for (let i = r - 1; i >= 0 && board[i][c] && board[i][c].group === g; i--) run++;
  for (let i = r + 1; i < ROWS && board[i][c] && board[i][c].group === g; i++) run++;
  return run >= 3;
}

/**
 * DỪNG CHUỖI COMBO: thay các ô thường đang tạo bộ 3 bằng ô khác cho tới khi bàn
 * sạch match. Dùng sau khi đã đạt MAX_CHAIN — combo kéo dài quá làm người chơi
 * mất cảm giác kiểm soát. Vật phẩm đặc biệt được giữ nguyên.
 */
export function settleNoMatch(board, pool) {
  for (let guard = 0; guard < 60; guard++) {
    const hits = findMatches(board);
    if (!hits.size) return true;
    for (const k of hits) {
      const [r, c] = k.split(',').map(Number);
      if (!board[r][c] || board[r][c].sp) continue;
      for (let t = 0; t < 40; t++) {
        board[r][c] = randCell(pool);
        if (!cellInMatch(board, r, c)) break;
      }
    }
  }
  return findMatches(board).size === 0;
}

/** Trộn lại toàn bộ ô hiện có cho tới khi hết match sẵn & còn nước đi. */
export function shuffleBoard(board, pool) {
  const flat = board.flat();
  for (let g = 0; g < 40; g++) {
    for (let i = flat.length - 1; i > 0; i--) { const j = rnd(i + 1); [flat[i], flat[j]] = [flat[j], flat[i]]; }
    let k = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) board[r][c] = flat[k++];
    if (findMatches(board).size === 0 && hasValidMove(board)) return true;
  }
  // bí quá thì sinh lưới mới
  const nb = newBoard(pool);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) board[r][c] = nb[r][c];
  return true;
}

/**
 * Người chơi tưởng thuốc vừa kéo cùng nhóm với hai hộp nào? Chỉ kết luận khi thuốc đó rơi đúng vào chỗ nối với
 * một cặp cùng nhóm khác nhóm nó; kéo thử vu vơ thì không tính là nhầm.
 * @returns {{thuoc:object, nhom:string, voi:string, cap:object[]}|null}
 */
export function nghiNham(board, a, b) {
  const NOI = [[[0, -1], [0, -2]], [[0, 1], [0, 2]], [[0, -1], [0, 1]], [[-1, 0], [-2, 0]], [[1, 0], [2, 0]], [[-1, 0], [1, 0]]];
  const thu = (cell, toi, tu) => {
    const o = (dr, dc) => { const r = toi.r + dr, c = toi.c + dc; return r === tu.r && c === tu.c ? null : (board[r] || [])[c]; };
    for (const [u, v] of NOI) {
      const x = o(u[0], u[1]), y = o(v[0], v[1]);
      if (cell && x && y && x.group === y.group && x.group !== cell.group) return { thuoc: cell.drug, nhom: cell.group, voi: x.group, cap: [x.drug, y.drug] };
    }
    return null;
  };
  return thu(board[a.r][a.c], b, a) || thu(board[b.r][b.c], a, b);
}

export const PRAISE = ['Đúng nhóm!', 'Tuyệt!', 'Xuất sắc!'];
export const praiseFor = (chain) => PRAISE[Math.min(chain, PRAISE.length) - 1];
