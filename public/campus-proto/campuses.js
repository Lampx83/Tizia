// Cấu hình khuôn viên 8 trường, dùng chung cho bản đồ 2.5D (trình sửa của quản trị)
// và khuôn viên 3D (/khung/khuon-vien). Quản trị sửa bố cục thì API /api/campus-layout ghi đè.
export const N=28;
export const KAY=f=>encodeURI(`assets/kaykit/${f}.gltf`);
// resolver nhiều pack: "name" → KayKit (.gltf) · "sub:building-type-a" → Kenney Suburban (.glb, nhà thấp tầng) · "com:building-a" → Kenney Commercial
export const PACK={ kay:KAY, sub:f=>encodeURI(`assets/suburban/Models/GLB format/${f}.glb`), com:f=>encodeURI(`assets/commercial/Models/GLB format/${f}.glb`), pp:f=>encodeURI(`assets/pp/${f}.glb`) };
const ASSET=spec=>{ const i=String(spec).indexOf(':'); const p=i<0?'kay':spec.slice(0,i), f=i<0?spec:spec.slice(i+1); return (PACK[p]||KAY)(f); };
const B=(id,name,emoji,gx,gy,model,s,rot,extra)=>({id,name,emoji,gx,gy,url:ASSET(model),s:s||1,rot:rot||0,...(extra||{})});

// ============================================================
// MỖI TRƯỜNG = 1 CAMPUS RIÊNG (bản đồ + toà nhà + sân khác nhau)
//   vroads/hroads  → mạng đường (trục dọc theo y, trục ngang theo x)
//   buildings      → toà nhà 3D (KayKit), nối tự động ra trục dọc gần nhất
//   facilities     → pin + mục legend cho sân/tiện ích vẽ phẳng
//   fields         → hình vẽ phẳng (sân bóng, sân chào cờ, vườn, bãi xe…)
//   trees/cars     → trang trí; sportTargets → id field/facility mở game nào
// ============================================================
export const CAMPUSES = {
  // ─────────────────────── TRƯỜNG DƯỢC (Đại học) ───────────────────────
  pharmacy: {
    title:'Trường Dược', grass:['#97d177','#a2d983'],
    // Đại học → 3 CỔNG: cổng CHÍNH nam (gx 13.25), cổng ĐÔNG nam (gx 25.25),
    // cổng PHỤ bắc (gx 17.25 — back gate). Tường bao 4 cạnh, chừa khe đúng cổng.
    roads:[
      // Đường lớn ngoài trường (kind:main) — chỉ xuất hiện ngay trước CỔNG
      {along:'y', a:12.6,  b:13.9,  lo:17.5, hi:N+24, kind:'main'},   // feed cổng chính nam
      {along:'y', a:24.6,  b:25.9,  lo:17.5, hi:N+24, kind:'main'},   // feed cổng đông nam
      {along:'y', a:16.6,  b:17.9,  lo:-24,  hi:0.7,  kind:'main'},   // feed cổng phụ bắc
      // Trục dọc nội bộ (kind:internal — bê tông sáng, không vạch sơn)
      {along:'y', a:8.6,   b:9.9,   lo:0.85, hi:17.45, kind:'internal'},
      {along:'y', a:16.6,  b:17.9,  lo:0.85, hi:17.45, kind:'internal'},
      {along:'y', a:24.6,  b:25.9,  lo:0.85, hi:17.45, kind:'internal'},
      // Trục ngang nội bộ
      {along:'x', a:8.6,   b:9.9,   lo:0.45, hi:27.4,  kind:'internal'},
      {along:'x', a:15.7,  b:17.0,  lo:0.45, hi:27.4,  kind:'internal'},
    ],
    // Tường bao: hộp gx 0.42→27.42 × gy 0.7→17.5; chừa khe cho 3 cổng
    walls:[
      // TRÊN: chừa khe gx 16.0→18.5 cho cổng phụ bắc (gx 17.25)
      {gx:0.5,  gy:0.7,  w:15.5, d:0.16},
      {gx:18.5, gy:0.7,  w:9.0,  d:0.16},
      // TRÁI
      {gx:0.42, gy:0.78, w:0.16, d:16.82},
      // PHẢI
      {gx:27.42,gy:0.78, w:0.16, d:16.82},
      // DƯỚI: 2 khe — gx 11.75→14.75 (cổng chính), gx 24.0→26.5 (cổng đông)
      {gx:0.5,  gy:17.6, w:11.25,d:0.16},
      {gx:14.75,gy:17.6, w:9.25, d:0.16},
      {gx:26.5, gy:17.6, w:1.0,  d:0.16},
    ],
    // Giữ vroads/hroads để autoPaths sinh walkway từ mỗi toà ra trục gần nhất
    vroads:[9.25,17.25,25.25], hroads:[{a:15.7,b:17.0}],
    buildings:[
      B('admin','Hành chính – Hiệu bộ','⚙️',11,2.4,'building_G_withoutBase',1.15,0,{flag:true}),
      B('lecture','Giảng đường','🏛️',14.4,2.4,'building_D_withoutBase',1.1,180),
      B('library','Thư viện','📖',11,5.9,'building_C_withoutBase',1.0,90),
      B('hall','Hội trường','🎤',14.4,5.9,'building_A_withoutBase',1.05,270),
      B('clinic','BV Thực hành','🏥',19.4,2.4,'building_A_withoutBase',1.05,90,{pin:'#e23b3b'}),
      B('lab_org','PTN Hoá hữu cơ','🧪',23,2.4,'building_B_withoutBase',1.0,270),
      B('lab_qc','PTN Kiểm nghiệm','⚗️',19.4,5.9,'building_B_withoutBase',1.0,0),
      B('lab_micro','PTN Vi sinh','🦠',23,5.9,'building_F_withoutBase',1.0,180),
      B('canteen','Căng tin','🍜',11,11.4,'building_D_withoutBase',0.95,90),
      B('gpp','Nhà thuốc GPP','💊',14.4,11.4,'building_F_withoutBase',0.85,0,{pin:'#16a34a'}),
      B('sim','TT Mô phỏng – OSCE','🎭',11,14.9,'building_C_withoutBase',1.0,180),
      B('clinpharm','Dược lý – Lâm sàng','💉',14.4,14.9,'building_E_withoutBase',0.95,270),
      B('garden','Vườn dược liệu','🌿',19.4,11.4,'building_E_withoutBase',0.8,180),
      B('gmp','Xưởng Bào chế – GMP','🏭',23,11.4,'building_H_withoutBase',1.05,90),
      B('dorm','Ký túc xá','🛏️',19.4,14.9,'building_H_withoutBase',1.05,270),
      B('museum','Bảo tàng Dược','🏺',23,14.9,'building_G_withoutBase',0.95,180),
    ],
    facilities:[
      {id:'football',name:'Sân bóng đá',emoji:'⚽',gx:4,gy:2.8},
      {id:'baseball',name:'Sân bóng chày',emoji:'⚾',gx:3.3,gy:6.8},
      {id:'track',name:'Đường chạy',emoji:'🏃',gx:4,gy:13},
      {id:'parking',name:'Bãi đỗ xe',emoji:'🅿️',gx:13,gy:20.6},
      {id:'bus',name:'Trạm xe buýt',emoji:'🚌',gx:9.3,gy:12.6},
      {id:'gate_main', name:'Cổng chính (Nam)',emoji:'🚪',gx:13.25,gy:17.6},
      {id:'gate_east', name:'Cổng Đông',       emoji:'🚪',gx:25.25,gy:17.6},
      {id:'gate_north',name:'Cổng phụ (Bắc)',  emoji:'🚪',gx:17.25,gy:0.7},
    ],
    fields:[
      {type:'football', gx:1.4,gy:1.3, w:5.3,d:3.2},
      {type:'baseball', gx:1.6,gy:5.2, sz:3.2},
      {type:'track', cx:4,cy:13, rx:3.1,ry:2.3},
      {type:'parking', gx:10.6,gy:19, w:5,d:3.4},
      {type:'gate', gx:13.25, gy:17.0, label:'DƯỢC'},
      {type:'gate', gx:25.25, gy:17.0, label:'CỔNG ĐÔNG'},
      {type:'gate', gx:17.25, gy:0.2,  label:'CỔNG BẮC'},
    ],
    sportTargets:{ football:'/lop2-the-thao', baseball:'/lop2-the-thao', track:'/lop2-the-thao' },
    trees:[[7.6,2],[7.6,6],[7.6,10],[7.6,14],[12.7,4.1],[12.7,8],[21.2,4.1],[21.2,8],[12.7,13],[21.2,13],
      [1.6,10.5],[1.6,16],[4,16.5],[7.6,17.5],[16,8],[24,8.2],[16,16],[26.5,4],[26.5,12],[26.5,18],[9.3,20],[16.2,20.5]],
    cars:[[9.25,7],[17.25,7],[25.25,7],[6,9.25],[21,17.25],[11.4,20],[13.8,20],[11.4,21.5],[13.8,21.5]],
  },

  // ─────────────────────── TRƯỜNG THCS (Lớp 6–9) ───────────────────────
  // Bố cục SÂN TRONG (chữ U): SÂN CHÀO CỜ dài ở GIỮA, các dãy nhà kẹp hai bên
  // (4 KHỐI LỚP ở dãy ngoài-trái; Hiệu bộ + hỗ trợ ở dãy trong-trái; phòng bộ
  // môn ở dãy phải) — KHÁC hẳn lưới 4-block của Dược. Nhà = khối "com:" (Kenney
  // Commercial) nhiều tầng, sơn tông VÀNG KEM / pastel kiểu trường công lập VN,
  // không trùng model trường nào khác. Cổng + bãi xe đạp ở mặt trước (dưới),
  // sân bóng đá + sân bóng rổ bên trái, vườn trường gần cổng.
  secondary: {
    title:'Trường THCS', grass:['#9bd57e','#aadd8c'],
    // Phổ thông → 1 CỔNG nam (gx 15). Tường bao 4 cạnh, gap đúng cổng.
    roads:[
      // Đường lớn ngoài trường feed cổng chính nam
      {along:'y', a:14.35, b:15.65, lo:18.5, hi:N+24, kind:'main'},
      // Trục dọc nội bộ (bê tông sáng)
      {along:'y', a:8.85,  b:10.15, lo:0.9,  hi:18.4, kind:'internal'},
      {along:'y', a:19.85, b:21.15, lo:0.9,  hi:18.4, kind:'internal'},
      // Trục ngang nội bộ — chạy phía sau dãy lớp, nối 2 trục dọc
      {along:'x', a:15.6,  b:16.8,  lo:0.5,  hi:26.3, kind:'internal'},
    ],
    // Tường bao gx 0.42→26.42 × gy 0.7→18.5; chừa khe gx 13.5→16.5 cho cổng nam
    walls:[
      {gx:0.5,  gy:0.7,  w:25.5, d:0.16},   // TRÊN
      {gx:0.42, gy:0.78, w:0.16, d:17.85},  // TRÁI
      {gx:26.42,gy:0.78, w:0.16, d:17.85},  // PHẢI
      {gx:0.5,  gy:18.6, w:13.0, d:0.16},   // DƯỚI-trái (đến trước cổng)
      {gx:16.5, gy:18.6, w:10.0, d:0.16},   // DƯỚI-phải (sau cổng)
    ],
    // Giữ vroads/hroads cho autoPaths walkway
    vroads:[9.5,20.5], hroads:[{a:15.6,b:16.8}],
    buildings:[
      // Dãy ngoài-trái (gx 7.3): 4 KHỐI LỚP học (dãy phòng học chính)
      B('grade6','Khối lớp 6','6️⃣',7.3,2.6,'com:building-a',1.0,90),
      B('grade7','Khối lớp 7','7️⃣',7.3,6.2,'com:building-b',1.0,90),
      B('grade8','Khối lớp 8','8️⃣',7.3,9.8,'com:building-c',1.0,90),
      B('grade9','Khối lớp 9','9️⃣',7.3,13.4,'com:building-d',1.0,90),
      // Dãy trong-trái (gx 11.1): Hiệu bộ + cụm hỗ trợ học tập (nhìn ra sân cờ)
      B('admin','Phòng Hiệu bộ','🏫',11.1,2.6,'com:building-e',1.05,0),
      B('library','Thư viện','📚',11.1,6.2,'com:building-f',1.0,0),
      B('lab','Phòng thí nghiệm KHTN','🔬',11.1,9.8,'com:building-g',1.0,0),
      B('computer','Phòng Tin học','💻',11.1,13.4,'com:building-h',1.0,0),
      // Dãy trong-phải (gx 18.9): cụm phòng bộ môn (nhìn ra sân cờ)
      B('english','Phòng Ngoại ngữ','🗣️',18.9,2.6,'com:building-i',1.0,180),
      B('artmusic','Phòng Nghệ thuật','🎨',18.9,6.2,'com:building-j',1.0,180),
      B('tech','Phòng Công nghệ – STEM','🔧',18.9,9.8,'com:building-k',1.0,180),
      B('gym','Nhà đa năng','🤸',18.9,13.4,'com:building-l',1.05,180),
      // Dãy ngoài-phải (gx 22.7): sinh hoạt – đoàn thể – y tế
      B('youthunion','Phòng Đoàn – Đội','🚩',22.7,2.6,'com:building-m',1.0,270,{pin:'#e23b3b'}),
      B('tradition','Phòng truyền thống','🏆',22.7,6.2,'com:building-n',1.0,270),
      B('medical','Phòng Y tế','⛑️',22.7,9.8,'com:building-a',0.9,270,{pin:'#e23b3b'}),
      B('canteen','Căng tin','🍜',22.7,13.4,'com:building-b',1.0,270),
    ],
    facilities:[
      {id:'flagyard',name:'Sân chào cờ',emoji:'🚩',gx:15,gy:8,pin:'#e23b3b'},
      {id:'football',name:'Sân bóng đá',emoji:'⚽',gx:3.2,gy:3.6},
      {id:'court',name:'Sân bóng rổ',emoji:'🏀',gx:3,gy:11.4},
      {id:'schoolgarden',name:'Vườn trường',emoji:'🌱',gx:5.4,gy:17.6},
      // Bãi xe đạp NẰM TRONG khuôn viên — góc dưới-phải, lùi hẳn khỏi tường nam (gy18.6)
      {id:'bikepark',name:'Bãi xe đạp',emoji:'🚲',gx:21,gy:16.3},
      {id:'gate',name:'Cổng trường',emoji:'🚪',gx:15,gy:19},
    ],
    fields:[
      {type:'plaza', gx:13.1,gy:2.4, w:4,d:11.6},
      {type:'football', gx:1,gy:1.8, w:4.8,d:3.1},
      {type:'court', gx:1.4,gy:9.6, w:3.4,d:4.4},
      {type:'garden', gx:4.2,gy:16.4, w:2.6,d:2.2},
      // Parking field LÙI vào trong: mép dưới gy17.4, chừa 1.2 tới tường nam (gy18.6)
      {type:'parking', gx:18.4,gy:15.2, w:6,d:2.2},
      {type:'gate', gx:15,gy:18.4, label:'THCS'},
    ],
    sportTargets:{ football:'/lop2-the-thao', court:'/lop2-the-thao' },
    // Mạng lối đi THIẾT KẾ TAY (tắt auto): mỗi dãy nhà có lối ngắn nối ra đường/sân
    // cờ; TRỤC CHÍNH dọc nối sân chào cờ ra cổng. Hàng nhà ngoài → trục dọc 2 bên;
    // hàng trong → mép sân cờ (sân là lối đi chung) → trục chính → cổng.
    autoPaths:false,
    walkways:[
      {along:'x',a:2.25,b:2.95,lo:7.3,hi:9.5},{along:'x',a:5.85,b:6.55,lo:7.3,hi:9.5},{along:'x',a:9.45,b:10.15,lo:7.3,hi:9.5},{along:'x',a:13.05,b:13.75,lo:7.3,hi:9.5},
      {along:'x',a:2.25,b:2.95,lo:11.1,hi:13.1},{along:'x',a:5.85,b:6.55,lo:11.1,hi:13.1},{along:'x',a:9.45,b:10.15,lo:11.1,hi:13.1},{along:'x',a:13.05,b:13.75,lo:11.1,hi:13.1},
      {along:'x',a:2.25,b:2.95,lo:17.1,hi:18.9},{along:'x',a:5.85,b:6.55,lo:17.1,hi:18.9},{along:'x',a:9.45,b:10.15,lo:17.1,hi:18.9},{along:'x',a:13.05,b:13.75,lo:17.1,hi:18.9},
      {along:'x',a:2.25,b:2.95,lo:20.5,hi:22.7},{along:'x',a:5.85,b:6.55,lo:20.5,hi:22.7},{along:'x',a:9.45,b:10.15,lo:20.5,hi:22.7},{along:'x',a:13.05,b:13.75,lo:20.5,hi:22.7},
      {along:'y',a:14.6,b:15.4,lo:13.6,hi:18.4},
    ],
    // Cây và xe phải LÙI khỏi vành đai tường bao (top gy0.7, side gx0.42/26.42,
     // south gy18.6) — trước đây gx0.6 / gy1.3 / gy19 nằm đè lên tường gây glitch.
     trees:[[1.6,7.2],[1.6,14],[5.5,3.4],[5.5,7],[5.5,16.5],[15,2.2],
       [24.6,4],[24.6,8],[24.6,12],[24.6,16],[25.0,9],[25.0,17],[12,17.4],[7.5,17.4]],
     // Xe đỗ TRÊN đường south road (ngoài cổng), giữ cách xa tường nam (gy18.6)
     cars:[[9.5,16],[20.5,16],[11,21],[18.5,21]],
    // đèn đường viền sân cờ + dọc TRỤC CHÍNH ra cổng; ghế đá trong sân cho HS ngồi
    props:[{k:'light',gx:13.4,gy:2.8},{k:'light',gx:16.8,gy:2.8},{k:'light',gx:13.4,gy:13.4},{k:'light',gx:16.8,gy:13.4},
      {k:'light',gx:13.7,gy:15.4},{k:'light',gx:16.3,gy:15.4},{k:'light',gx:13.7,gy:17.6},{k:'light',gx:16.3,gy:17.6},
      {k:'bench',gx:13.9,gy:5},{k:'bench',gx:16.3,gy:5},{k:'bench',gx:13.9,gy:9.2},{k:'bench',gx:16.3,gy:9.2}],
    // Giữ MÀU TỰ NHIÊN khối Commercial (tường trắng/xám, kính xanh) — sạch, hiện
    // đại kiểu trường mới xây; chỉ Y tế nhấn đỏ nhạt cho dễ nhận. Đa dạng nhờ 14
    // mẫu HÌNH KHỐI khác nhau + pin màu (không tô vàng vì làm tối mái commercial).
    tints:{ medical:0xffd2d2 },
  },

  // ─────────────────────── TRƯỜNG TIỂU HỌC (Lớp 1–5) ───────────────────────
  // Trường NHỎ & VUI: nhà thấp (scale bé), cỏ non sáng nhất, lớp 1–5 sơn màu
  // cầu vồng; khu ngoài có SÂN CHÀO CỜ + cột cờ, SÂN CHƠI, sân bóng mini, vườn
  // hoa, nhà xe ĐẠP (không phải ô tô). Toà = khối lớp + phòng chức năng tiểu học.
  primary: {
    title:'Trường Tiểu học', credit:'3D: Kenney + KayKit (CC0)', grass:['#aef08f','#bdf7a3'],
    // Cổng "cầu vồng" (req #136, SV capybara — "cho cổng đẹp hơn"): trước dùng màu
    // mặc định kem/đỏ dùng chung mọi trường; đổi theo đúng tông vui tươi đã có sẵn ở
    // đây (lớp 1–5 sơn 5 màu cầu vồng: đỏ/cam/lục/lam/tím) thay vì bịa theme mới.
    gateColors:{ post:['#fde68a','#fbbf24','#f59e0b'], lintel:['#ef4444','#22c55e','#3b82f6'] },
    // BỐ CỤC RIÊNG (khác hẳn lưới 2×2 của Dược): hai DÃY LỚP HỌC trái–phải ÔM lấy
    // SÂN TRƯỜNG ở GIỮA (sân chào cờ + cột cờ → sân chơi → vườn hoa xếp dọc). Sân
    // bóng mini + nhà xe đạp ở dải trái. Dãy lớp 1–5 cùng kiểu nhà, sơn cầu vồng.
    // Schema road MỚI: roads[] với kind 'main' (xe ô tô, ngoài trường) hoặc
    // 'internal' (lối nội bộ, xe đạp). Cổng ở đáy gx~16 — đây là LỐI VÀO DUY
    // NHẤT từ ngoài; mọi đường nội bộ kết thúc ở rìa trong của tường bao.
    roads:[
      // ⬇ ĐƯỜNG LỚN NGOÀI TRƯỜNG — feeder vào cổng (dọc, từ nam đi lên)
      {along:'y', a:15.45, b:16.75, lo:17.0, hi:N+24, kind:'main'},
      // ⬆ ĐƯỜNG NỘI BỘ — trục ngang đáy (kéo dài 2 cánh, dừng ở 2 tường bên)
      {along:'x', a:15.9, b:17.1, lo:1.0, hi:27.0, kind:'internal'},
      // ⬆ ĐƯỜNG NỘI BỘ — trục dọc trái (ôm cánh lớp), dừng dưới ở hroad nội bộ
      {along:'y', a:8.6, b:9.9, lo:1.5, hi:15.9, kind:'internal'},
      // ⬆ ĐƯỜNG NỘI BỘ — trục dọc phải (ôm cánh phòng bộ môn)
      {along:'y', a:22.35, b:23.65, lo:1.5, hi:15.9, kind:'internal'},
    ],
    // Tường vây trường — chừa khe dưới ở gx 14.5→17.5 cho cổng + đường feeder
    walls:[
      {gx:0.5,  gy:0.72, w:27.0, d:0.16},   // tường TRÊN
      {gx:0.42, gy:0.8,  w:0.16, d:16.4},   // tường TRÁI
      {gx:27.42,gy:0.8,  w:0.16, d:16.4},   // tường PHẢI
      {gx:0.5,  gy:17.12,w:14.0, d:0.16},   // tường DƯỚI trái (đến trước cổng)
      {gx:17.5, gy:17.12,w:10.0, d:0.16},   // tường DƯỚI phải (sau cổng)
    ],
    // Legacy fallback đã được override bởi roads[] ở trên; giữ vroads/hroads
    // = [] để autoPaths không nhận VROADS rỗng (dùng path tính từ roads thay).
    vroads:[9.25,23.0], hroads:[{a:15.9,b:17.1}],
    buildings:[
      // CÁNH TRÁI-trong (ôm sân) — DÃY LỚP 1–5 THẲNG HÀNG, cùng kiểu nhà, sơn cầu vồng
      B('g1','Lớp 1','1️⃣',11.5,2.6,'sub:building-type-b',1.0,90,{pin:'#ef4444'}),
      B('g2','Lớp 2','2️⃣',11.5,5.4,'sub:building-type-b',1.0,90,{pin:'#f59e0b'}),
      B('g3','Lớp 3','3️⃣',11.5,8.2,'sub:building-type-b',1.0,90,{pin:'#22c55e'}),
      B('g4','Lớp 4','4️⃣',11.5,11,'sub:building-type-b',1.0,90,{pin:'#0ea5e9'}),
      B('g5','Lớp 5','5️⃣',11.5,13.8,'sub:building-type-b',1.0,90,{pin:'#8b5cf6'}),
      // CÁNH PHẢI-trong (ôm sân) — DÃY PHÒNG BỘ MÔN
      B('library','Thư viện','📚',21,2.6,'sub:building-type-q',1.05,270,{pin:'#3b82f6'}),
      B('science','Phòng Khoa học & TN-XH','🔬',21,5.4,'sub:building-type-s',1.0,270,{pin:'#14b8a6'}),
      B('computer','Phòng Tin học','💻',21,8.2,'sub:building-type-r',1.0,270,{pin:'#8b5cf6'}),
      B('english','Phòng Tiếng Anh','🔤',21,11,'sub:building-type-c',1.0,270,{pin:'#60a5fa'}),
      B('art','Phòng Mĩ thuật','🎨',21,13.8,'sub:building-type-d',1.0,270,{pin:'#f472b6'}),
      // CÁNH TRÁI-ngoài — nghệ thuật, Đội, nhà đa năng
      B('music','Phòng Âm nhạc','🎵',7,3.5,'sub:building-type-t',1.0,90,{pin:'#a855f7'}),
      B('doi','Phòng Đội & Sao Nhi đồng','🧣',7,8.5,'sub:building-type-e',1.0,90,{pin:'#ef4444'}),
      B('gym','Nhà đa năng (Thể chất)','🤸',7,13.5,'sub:building-type-h',1.05,90,{pin:'#0ea5e9'}),
      // CÁNH PHẢI-ngoài — điều hành & sinh hoạt
      B('admin','Ban giám hiệu','🏫',25.0,3.5,'sub:building-type-u',1.15,270,{flag:true,pin:'#f59e0b'}),
      B('health','Phòng Y tế','⛑️',25.0,8.5,'sub:building-type-f',0.95,270,{pin:'#e23b3b'}),
      B('canteen','Nhà ăn bán trú','🍱',25.0,13.5,'sub:building-type-g',1.0,270,{pin:'#f59e0b'}),
    ],
    facilities:[
      {id:'flagyard',name:'Sân chào cờ',emoji:'🚩',gx:16.1,gy:4},
      {id:'playarea',name:'Sân chơi',emoji:'🛝',gx:16.1,gy:8.4},
      {id:'schoolgarden',name:'Vườn hoa',emoji:'🌻',gx:16.1,gy:12.6},
      {id:'football',name:'Sân bóng mini',emoji:'⚽',gx:3.6,gy:5.6},
      {id:'bikepark',name:'Nhà xe đạp',emoji:'🚲',gx:3.7,gy:12.6},
      {id:'gate',name:'Cổng trường',emoji:'🚪',gx:16.1,gy:16},
    ],
    fields:[
      {type:'plaza',    gx:12.9,gy:1.9, w:6.4,d:4.0},  // sân chào cờ + cột cờ (giữa, to)
      {type:'court',    gx:13.2,gy:6.4, w:5.8,d:4.0},  // sân chơi (giữa)
      {type:'garden',   gx:13.6,gy:11,  w:5,  d:3.2},  // vườn hoa (giữa)
      {type:'football', gx:1.2, gy:4,   w:5,  d:3.2},  // sân bóng mini (trái)
      {type:'parking',  gx:1.4, gy:11.2,w:4.6,d:2.8},  // nhà xe đạp (trái)
      // Cổng TIỂU HỌC (req #2 từ capybara): trước đây primary chỉ có gate
      // trong facilities (marker icon) mà THIẾU field type='gate' → schoolGate()
      // không render. Bổ sung để bằng vai với THCS/Mầm non/THPT.
      {type:'gate',     gx:16.1,gy:15.4, label:'TIỂU HỌC'},
    ],
    sportTargets:{},
    trees:[[10.5,1],[13,1],[16.3,1],[19.5,1],[24.5,1],
      [26.5,4.5],[26.5,9],[26.5,13.5],[1.4,2],[1.5,9.5],[1.6,16],
      [13.3,1.4],[19.2,1.4],[13.3,14.6],[19.2,14.6],
      [10.5,18.6],[13,18.6],[19.5,18.6],[24.5,18.6]],
    // Ô tô CHỈ trên đường lớn ngoài trường (south of gate, gy > 17)
    cars:[[15.8,20.5],[16.4,22.5]],
    // Xe đạp 🚲 ở khu vực trong trường — cạnh nhà xe đạp (facility 3.7, 12.6)
    critters:[
      {e:'🚲',gx:4.0,gy:12.4,s:0.95},{e:'🚲',gx:4.3,gy:12.8,s:0.95},
      {e:'🚲',gx:4.6,gy:12.4,s:0.95},{e:'🚲',gx:4.9,gy:12.8,s:0.95},
    ],
    tints:{ g1:0xff8a8a, g2:0xffc785, g3:0x9be29b, g4:0x8fd0f5, g5:0xc9a7f0,
      library:0xbcd9f7, english:0xbfe0ff, computer:0xd9c2f5, admin:0xffe0a3, doi:0xffb3b3,
      health:0xffd0d0, art:0xffc7e6, music:0xe3c9ff, science:0xb6ecdf, canteen:0xffe7b0, gym:0xffd0c2 },
  },

  // ─────────────────────── TRƯỜNG THPT (Lớp 10–12) ───────────────────────
  // Nhận diện riêng (khác Dược/THCS/Tiểu học): KHU HỌC dồn về NỬA TRÁI quanh
  // một SÂN CHÀO CỜ dọc ở giữa; KHU THỂ THAO lớn (sân bóng đá + bóng rổ + bãi
  // xe) chiếm trọn NỬA PHẢI. Mẫu nhà Kenney: dãy phòng học = KHỐI DÀI THẤP
  // (low-detail-building-wide), nhà bộ môn = com:building mid-rise, nhà phục
  // vụ nhỏ = sub:building-type (nhà thấp tầng) → bố cục bất đối xứng, dễ nhận.
  highschool: {
    title:'Trường THPT', grass:['#9ed98a','#aee49a'],
    // Phổ thông → 1 CỔNG nam (gx 10.2). Tường bao 4 cạnh, gap đúng cổng.
    roads:[
      // Đường lớn ngoài trường feed cổng nam
      {along:'y', a:9.55, b:10.85, lo:18.5, hi:N+24, kind:'main'},
      // Trục dọc nội bộ
      {along:'y', a:4.35, b:5.65,  lo:0.9,  hi:18.4, kind:'internal'},
      {along:'y', a:14.35,b:15.65, lo:0.9,  hi:18.4, kind:'internal'},
      // Trục ngang nội bộ — chia 2 nửa, nối khu học sang khu thể thao
      {along:'x', a:8.4,  b:9.6,   lo:0.5,  hi:27.3, kind:'internal'},
    ],
    // Tường bao gx 0.42→27.42 × gy 0.7→18.5; chừa khe gx 8.5→11.5 cho cổng nam
    walls:[
      {gx:0.5,  gy:0.7,  w:26.5, d:0.16},   // TRÊN
      {gx:0.42, gy:0.78, w:0.16, d:17.85},  // TRÁI
      {gx:27.42,gy:0.78, w:0.16, d:17.85},  // PHẢI
      {gx:0.5,  gy:18.6, w:8.0,  d:0.16},   // DƯỚI-trái (đến trước cổng)
      {gx:11.5, gy:18.6, w:15.5, d:0.16},   // DƯỚI-phải (sau cổng)
    ],
    vroads:[5,15], hroads:[{a:8.4,b:9.6}],
    buildings:[
      // Cột ngoài-trái (gx 2.8): khu phục vụ – sinh hoạt (nhà thấp tầng)
      B('library','Thư viện','📚',2.8,2.6,'com:building-c',1.0,90),
      B('youth','Đoàn TN – Phòng truyền thống','🚩',2.8,6.0,'sub:building-type-a',1.05,90,{pin:'#e23b3b',flag:true}),
      B('arts','Phòng Nghệ thuật','🎨',2.8,12.4,'sub:building-type-d',1.05,90),
      B('bike','Nhà xe học sinh','🚲',2.8,15.8,'sub:building-type-h',1.0,90),
      // Cột trong-trái (gx 7.2): Nhà Hiệu bộ + KHỐI LỚP HỌC (khối dài, nhìn ra sân cờ)
      B('admin','Nhà Hiệu bộ – BGH','🏫',7.2,2.6,'com:building-m',1.1,0,{flag:true}),
      B('grade10','Khối lớp 10','🔟',7.2,6.0,'com:building-a',1.05,0),
      B('grade11','Khối lớp 11','📗',7.2,12.4,'com:building-b',1.05,0),
      B('grade12','Khối lớp 12','📕',7.2,15.8,'com:building-c',1.05,0),
      // Cột trong-phải (gx 12.8): PHÒNG BỘ MÔN (mid-rise, nhìn ra sân cờ)
      B('computer','Phòng Tin học','💻',12.8,2.6,'com:building-e',1.0,180),
      B('lab_phys','Phòng bộ môn Vật lí','🧲',12.8,6.0,'com:building-f',1.0,180),
      B('lab_chem','Phòng bộ môn Hoá học','⚗️',12.8,12.4,'com:building-g',1.0,180),
      B('lab_bio','Phòng bộ môn Sinh học','🧬',12.8,15.8,'com:building-h',1.0,180),
      // Cột ngoài-phải (gx 17.2): hội trường (khối dài) + nhà phục vụ
      B('hall','Hội trường – Nhà đa năng','🎭',17.2,2.6,'com:low-detail-building-wide-b',1.1,270),
      B('canteen','Căng tin','🍜',17.2,6.0,'sub:building-type-g',1.05,270),
      B('medical','Phòng Y tế','🩹',17.2,12.4,'sub:building-type-f',1.0,270,{pin:'#16a34a'}),
      B('gym','Nhà thể chất','🏀',17.2,15.8,'com:low-detail-building-wide-a',1.1,270),
    ],
    facilities:[
      {id:'flagyard',name:'Sân chào cờ',emoji:'🚩',gx:10,gy:10.5,pin:'#e23b3b'},
      {id:'football',name:'Sân bóng đá',emoji:'⚽',gx:23,gy:4},
      {id:'court',name:'Sân bóng rổ',emoji:'🏀',gx:21.5,gy:10.5},
      {id:'parking',name:'Bãi để xe',emoji:'🅿️',gx:22,gy:16},
      {id:'gate',name:'Cổng trường',emoji:'🚪',gx:10.2,gy:18.4},
    ],
    fields:[
      {type:'plaza', gx:8.1,gy:3, w:3.9,d:13.6},
      {type:'football', gx:19.4,gy:2, w:7.4,d:4.2},
      {type:'court', gx:19.8,gy:8.2, w:4,d:5},
      {type:'parking', gx:19.4,gy:14.4, w:6,d:3.4},
      // Bổ sung cổng THPT (đồng đều với THCS/Tiểu học/Mầm non) — req #2 mở rộng
      {type:'gate', gx:10.2,gy:17.8, label:'THPT'},
    ],
    sportTargets:{ football:'/lop2-the-thao', court:'/lop2-the-thao' },
    props:(()=>{ const p=[];
      // (Đã BỎ tường rào quanh khuôn viên theo yêu cầu — không còn fenceA/fenceB)
      p.push({k:'light',gx:7.2,gy:18.0},{k:'light',gx:12.6,gy:18.0});   // 2 trụ đèn ở cổng/lối vào
      p.push({k:'bench',gx:8.4,gy:11},{k:'bench',gx:11.6,gy:11});       // ghế trong sân chào cờ
      return p; })(),
    trees:[[1.6,3],[1.6,9],[1.6,15],[4.8,4.3],[4.8,9.5],[4.8,16.2],[15,4.3],[15,9.5],[15,16.2],
      [18.6,4],[18.6,9.5],[18.6,13.5],[26,8],[26,13.5],[5,17.4],[15,17.4]],
    cars:[[5,9],[15,9],[20.4,15],[22.8,15],[20.4,16.6],[22.8,16.6]],
    tints:{ admin:0xffe0a3, grade10:0xfff0c2, grade11:0xfff0c2, grade12:0xfde2c2, library:0xcfe3f7, hall:0xe9d5ff, gym:0xffd0c2 },
  },

  // ─────────────────────── TRƯỜNG CÔNG NGHỆ THÔNG TIN (Đại học) ───────────────────────
  // Bố cục KHÁC hẳn Dược: 4 DÃY cao ốc/văn phòng (Kenney Commercial) chạy dọc, ôm
  // lấy QUẢNG TRƯỜNG GIỮA có HỒ trung tâm. Sân thể thao bên trái, bãi đỗ phía dưới,
  // cổng trên đỉnh — đúng dáng campus công nghệ hiện đại (cao ốc thay nhà phố).
  it: {
    title:'Trường Công nghệ thông tin', credit:'3D: Kenney City Kit Commercial (CC0)', grass:['#86c9a6','#94d2b0'],
    // Cyber-Green (req #20, SV Chu Thi Hue): cổng "firewall" cột slate + xà neon
    // cyan, lối đi nội bộ kẻ mạch điện phát sáng, hồ trung tâm thành "data lake".
    gateColors:{ post:['#3b4b5e','#2b3744','#1c2530'], lintel:['#22d3ee','#0e9cb8','#0b7c91'] },
    techPaths:true,
    // Đại học → 3 CỔNG: CHÍNH bắc (gx 15, giữ nguyên), NAM (gx 13), ĐÔNG-NAM (gx 25).
    roads:[
      // Đường lớn ngoài trường (kind:main) — chỉ trước cổng
      {along:'y', a:14.35, b:15.65, lo:-24,  hi:0.7,  kind:'main'},   // feed cổng bắc
      {along:'y', a:12.35, b:13.65, lo:19.5, hi:N+24, kind:'main'},   // feed cổng nam
      {along:'y', a:24.35, b:25.65, lo:19.5, hi:N+24, kind:'main'},   // feed cổng đông-nam
      // Trục dọc nội bộ
      {along:'y', a:8.35,  b:9.65,  lo:0.9,  hi:19.4, kind:'internal'},
      {along:'y', a:20.35, b:21.65, lo:0.9,  hi:19.4, kind:'internal'},
      // Trục ngang nội bộ — trục chính chia khu mặt tiền & khu lab
      {along:'x', a:5.4,   b:6.6,   lo:0.5,  hi:27.3, kind:'internal'},
    ],
    // Tường bao gx 0.42→27.42 × gy 0.7→19.5; chừa 3 khe đúng cổng
    walls:[
      // TRÊN: khe gx 13.5→16.5 cho cổng bắc (gx 15)
      {gx:0.5,  gy:0.7,  w:13.0, d:0.16},
      {gx:16.5, gy:0.7,  w:10.5, d:0.16},
      // TRÁI
      {gx:0.42, gy:0.78, w:0.16, d:18.85},
      // PHẢI
      {gx:27.42,gy:0.78, w:0.16, d:18.85},
      // DƯỚI: 2 khe — gx 11.5→14.5 (cổng nam), gx 23.5→26.5 (cổng đông-nam)
      {gx:0.5,  gy:19.6, w:11.0, d:0.16},
      {gx:14.5, gy:19.6, w:9.0,  d:0.16},
      {gx:26.5, gy:19.6, w:1.0,  d:0.16},
    ],
    vroads:[9,21], hroads:[{a:5.4,b:6.6}],
    buildings:[
      // Dãy mặt tiền (gy 3.0): điều hành + cao ốc thư viện
      B('admin','Hành chính – Hiệu bộ','⚙️',6.5,3.0,'com:building-d',1.05,90,{flag:true}),
      // Trung tâm Hướng nghiệp & Giả lập nghề nghiệp — TÁCH thành toà riêng đứng
      // cạnh Hành chính (req #26, SV Chu Thi Hue). Trỏ thẳng trang chuyên biệt
      // /tech-career-center (không phải /space) qua CUSTOM_TARGETS.
      B('career','Trung tâm Hướng nghiệp & Giả lập','🧭',2.9,3.0,'com:building-l',1.0,90,{pin:'#f59e0b'}),
      B('library','Thư viện số','📚',11.5,3.0,'com:building-skyscraper-b',0.85,0),
      B('physlab','Lab Vật lý đại cương','🧲',18.5,3.0,'com:low-detail-building-wide-a',1.0,0),
      B('lecture','Giảng đường','🏛️',23.5,3.0,'com:building-h',1.0,270),
      // Dãy lab nền tảng (gy 9.0)
      B('codelab','Lab Lập trình','💻',6.5,9.0,'com:building-a',1.0,90),
      B('algolab','Lab Giải thuật & CTDL','🌳',11.5,9.0,'com:building-b',1.0,0),
      B('dblab','Trung tâm CSDL','🗄️',18.5,9.0,'com:building-c',1.0,0),
      B('netlab','Lab Mạng máy tính','🌐',23.5,9.0,'com:building-e',1.0,270),
      // Dãy chuyên ngành (gy 13.0): xen cao ốc AI & Cloud
      B('seclab','TT An toàn thông tin – CTF','🔒',6.5,13.0,'com:building-f',1.0,90,{pin:'#ef4444'}),
      B('ailab','Lab AI & Machine Learning','🤖',11.5,13.0,'com:building-skyscraper-c',0.85,0,{pin:'#7c3aed'}),
      B('webstudio','Studio Web & Mobile','🎨',18.5,13.0,'com:building-g',1.0,0),
      B('cloudcenter','TT Dữ liệu & Cloud','☁️',23.5,13.0,'com:building-skyscraper-a',0.85,270,{pin:'#0ea5e9'}),
      // Dãy sinh hoạt (gy 17.0)
      B('chipfab','Nhà máy Chip','💎',6.5,17.0,'com:building-i',1.0,90,{pin:'#16a34a'}),
      B('canteen','Căng tin','🍜',11.5,17.0,'com:low-detail-building-wide-b',1.0,0),
      B('hardware','Xưởng Phần cứng','🛠️',18.5,17.0,'com:building-j',1.0,0,{pin:'#f97316'}),
      B('museum','Bảo tàng Công nghệ','🖥️',23.5,17.0,'com:building-k',1.0,270),
      // Toà riêng cho Từ vựng Tiếng Anh chuyên ngành (req #134, SV Duc anh — đã
      // xin thêm từ vựng 4 lần, lần này xin hẳn một toà). Đặt ở lề tây (gx2.9),
      // cùng cột với 'career' (gy3) nhưng lùi xuống hàng gy9 — khoảng trống duy
      // nhất còn lại không đụng đường nội bộ (gx8.35-9.65 & gy5.4-6.6) hay sân
      // thể thao (gx2.8,gy14). Kiểm tra qua console.log(window.CAMPUSES.it) +
      // chụp màn hình canvas thật trước khi chốt toạ độ.
      B('vocab','Từ vựng Tiếng Anh chuyên ngành','🔤',2.9,9.0,'com:building-m',1.0,90,{pin:'#ec4899'}),
    ],
    facilities:[
      {id:'gate',     name:'Cổng chính (Bắc)',emoji:'🚪',gx:15,gy:0.7},
      {id:'gate_south',name:'Cổng Nam',       emoji:'🚪',gx:13,gy:19.6},
      {id:'gate_east', name:'Cổng Đông-Nam',  emoji:'🚪',gx:25,gy:19.6},
      {id:'lake',name:'Hồ trung tâm',emoji:'🌊',gx:15.4,gy:13.2},
      // Đã bỏ 'Sân bóng đá' (trùng chức năng với 'Sân thể thao') — req #118 Chu Thi Hue.
      {id:'court',name:'Sân thể thao',emoji:'🏀',gx:2.8,gy:14.0},
      {id:'parking',name:'Bãi đỗ xe',emoji:'🅿️',gx:12.5,gy:21.3},
    ],
    fields:[
      {type:'pond', cx:15.4,cy:13.2, rx:2.7,ry:2.0, tech:true},
      {type:'court', gx:1.2,gy:12.6, w:3.2,d:3.4},
      {type:'parking', gx:10.2,gy:20, w:5,d:3.2},
      {type:'gate', gx:15,gy:0.2, label:'CNTT'},
      {type:'gate', gx:13,gy:19.0, label:'CỔNG NAM'},
      {type:'gate', gx:25,gy:19.0, label:'CỔNG ĐÔNG'},
    ],
    sportTargets:{ court:'/lop2-the-thao' },
    trees:[[14.6,3.6],[16.6,3.6],[14.2,7.6],[16.8,7.6],[15,10.2],[15.4,16.4],
      [26,3.5],[26,9],[26,13],[26,17],[26,20.5],[1.3,4.6],[3,17.6],[4.4,20],[7.9,3.4],[15,18.6]],
    cars:[[9,11],[21,11],[9,15],[21,15],[12,6.0],[18,6.0],[11,20.6],[13,20.6],[11,22],[13,22]],
    tints:{ library:0x93c5fd, ailab:0xc4b5fd, cloudcenter:0x7dd3fc, seclab:0xfca5a5, chipfab:0xa7f3d0, career:0xfcd34d },
  },

  // ─────────────────────── TRƯỜNG MẦM NON (3–5 tuổi) ───────────────────────
  // Trường NHỎ & DỄ THƯƠNG: chỉ 4 ngôi nhà thấp (Kenney Suburban) sơn pastel ôm
  // lấy KHU VUI CHƠI TO ở giữa (cầu trượt, xích đu, bập bênh, đu quay, nhà cổ
  // tích) + góc cát-nước (trái) + vườn thú nhỏ với con vật (phải). KHÔNG đường
  // phố xám — chỉ lối đi be + cổng "MN Hoa Sen". Khác hẳn mọi trường: bé, tròn,
  // nhiều màu. Thiết bị vui chơi & con vật vẽ tay (playthings/critters).
  preschool: {
    title:'Trường Mầm non', credit:'3D: Kenney Suburban (CC0) · khu vui chơi vẽ tay',
    grass:['#aef08f','#c4f7ae'],
    vroads:[], hroads:[], autoPaths:false,
    // 4 nhà nhỏ ÔM khu vui chơi: 2 nhà cánh TRÁI + 2 nhà cánh PHẢI, sân chơi ở giữa
    buildings:[
      B('mam','Lớp Mầm · 3 tuổi','🐣',7.0,5.4,'sub:building-type-b',0.9,90,{pin:'#fb7185'}),
      B('la','Lớp Lá · 5 tuổi','🦋',7.0,9.6,'sub:building-type-d',0.9,90,{pin:'#22c55e'}),
      B('choi','Lớp Chồi · 4 tuổi','🐤',17.6,5.4,'sub:building-type-c',0.9,270,{pin:'#f59e0b',flag:true}),
      B('canteen','Nhà ăn & Bán trú','🍱',17.6,9.6,'sub:building-type-g',0.95,270,{pin:'#f97316'}),
    ],
    facilities:[
      {id:'playground',name:'Khu vui chơi',emoji:'🎠',gx:12.6,gy:7.4},
      {id:'sandwater',name:'Góc cát & nước',emoji:'🏖️',gx:10.4,gy:11.8},
      {id:'petgarden',name:'Vườn thú nhỏ',emoji:'🐰',gx:16.0,gy:11.0},
      {id:'gate',name:'Cổng trường',emoji:'🚪',gx:15.6,gy:13.8},
    ],
    fields:[
      {type:'playmat', gx:8.6,gy:4.6, w:8.2, d:5.9},     // thảm chơi to ở giữa
      {type:'pool',    cx:9.6,cy:11.9, rx:1.2,ry:0.85},   // hồ nghịch nước (trước-trái)
      {type:'sandbox', gx:12.4,gy:11.3, w:2.3,d:1.7},     // hố cát (trước-giữa)
      {type:'gate',    gx:15.5,gy:12.8, label:'MẦM NON'},
    ],
    playthings:[
      {k:'carousel', gx:12.6,gy:7.4},   // đu quay ngựa (ngôi sao giữa)
      {k:'slide',    gx:10.4,gy:5.6},   // cầu trượt
      {k:'swing',    gx:14.6,gy:5.8},   // xích đu
      {k:'playhouse',gx:10.4,gy:9.2},   // nhà cổ tích
      {k:'seesaw',   gx:14.6,gy:9.2},   // bập bênh
    ],
    critters:[
      // vườn thú nhỏ (trước-phải)
      {e:'🐰',gx:16.2,gy:10.8},{e:'🐢',gx:16.9,gy:11.7},{e:'🐤',gx:15.4,gy:11.6},{e:'🦆',gx:17.0,gy:10.0},{e:'🐱',gx:15.7,gy:10.2},
      // vịt & gà con cạnh hồ nước (trước-trái)
      {e:'🦆',gx:8.7,gy:12.2},{e:'🐥',gx:10.4,gy:12.4},
      // bướm & ong bay quanh sân
      {e:'🦋',gx:13.0,gy:4.0,s:0.85},{e:'🐝',gx:9.2,gy:7.6,s:0.8},
      // hoa rải mép sân cho dễ thương
      {e:'🌷',gx:6.0,gy:7.4,s:0.7},{e:'🌻',gx:19.6,gy:7.2,s:0.75},{e:'🌼',gx:5.8,gy:11.6,s:0.7},{e:'🌸',gx:19.8,gy:11.8,s:0.7},
      {e:'🌷',gx:11.6,gy:13.6,s:0.7},{e:'🌼',gx:18.0,gy:13.0,s:0.7},
    ],
    // ring bụi cây ôm khuôn viên, chừa khe giữa-trước (gx~15.5, gy~13) làm cổng
    trees:[[5.0,5.0],[6.4,3.6],[9.0,2.8],[12.0,2.6],[15.0,2.8],[18.2,3.4],[20.0,5.0],[20.8,7.2],
      [20.6,9.6],[20.0,12.0],[4.6,7.4],[4.4,9.8],[4.8,12.2],[6.6,13.6],[9.2,13.4],[12.6,13.6],[18.8,12.8]],
    cars:[],
    props:[],
    // Tường vây quanh trường — 4 cạnh liên tục, chừa khe cổng ở cạnh DƯỚI (gx 14→17, đã có {type:'gate'} tại gx 15.5)
    walls:[
      {gx:4.00, gy:2.12, w:17.00, d:0.16},   // cạnh TRÊN (gx 4→21)
      {gx:3.92, gy:2.20, w:0.16,  d:12.00},  // cạnh TRÁI (gy 2.2→14.2)
      {gx:20.92,gy:2.20, w:0.16,  d:12.00},  // cạnh PHẢI (gy 2.2→14.2)
      {gx:4.00, gy:14.12,w:10.00, d:0.16},   // cạnh DƯỚI-trái (gx 4→14)
      {gx:17.00,gy:14.12,w:4.00,  d:0.16},   // cạnh DƯỚI-phải (gx 17→21)
    ],
    tints:{ mam:0xffa6c6, choi:0xffd773, la:0xa9eab2, canteen:0xffba90 },   // pastel rực hơn cho dễ thương
    walkways:[
      {along:'y',a:15.1,b:15.9,lo:11.6,hi:13.0},   // lối từ cổng vào khu chơi
      {along:'y',a:6.7, b:7.3, lo:5.4,hi:7.0},      // stub Lớp Mầm
      {along:'y',a:6.7, b:7.3, lo:8.0,hi:9.6},      // stub Lớp Lá
      {along:'y',a:17.3,b:17.9,lo:5.4,hi:7.0},      // stub Lớp Chồi
      {along:'y',a:17.3,b:17.9,lo:8.0,hi:9.6},      // stub Nhà ăn
    ],
  },

  // ─────────────────────── TRƯỜNG NGOẠI NGỮ (language) ───────────────────────
  // Phong cách: quốc tế, mở, có plaza giữa với cột cờ 5 ngôn ngữ. Khác trường ĐH
  // (không nhiều giảng đường), khác trường mầm non (không pastel). 1 cổng chính
  // nam, 1 cổng phụ tây. Buildings dùng pack Kenney City Commercial — phù hợp
  // không khí trung tâm ngoại ngữ thành thị.
  language: {
    title:'Trường Ngoại ngữ', credit:'3D: Kenney City Kit Commercial (CC0)',
    grass:['#bae6fd','#7dd3fc'],   // xanh dương nhạt — không khí "thoáng đãng quốc tế"
    roads:[
      {along:'y', a:13.35, b:14.65, lo:14.5, hi:N+24, kind:'main'},   // cổng chính nam
      {along:'x', a:8.35,  b:9.65,  lo:-24,  hi:0.7,  kind:'main'},   // cổng phụ tây
      {along:'y', a:8.35,  b:9.65,  lo:0.9,  hi:14.4, kind:'internal'},
      {along:'y', a:18.35, b:19.65, lo:0.9,  hi:14.4, kind:'internal'},
      {along:'x', a:4.4,   b:5.6,   lo:0.5,  hi:22.3, kind:'internal'},
      {along:'x', a:9.4,   b:10.6,  lo:0.5,  hi:22.3, kind:'internal'},
    ],
    walls:[
      {gx:0.5,  gy:0.7,  w:22.0, d:0.16},                       // tường trên
      {gx:0.42, gy:0.78, w:0.16, d:8.0},                        // tường trái trên (chừa khe cổng tây gx 9)
      {gx:0.42, gy:10.0, w:0.16, d:4.5},                        // tường trái dưới
      {gx:22.42,gy:0.78, w:0.16, d:13.85},                      // tường phải
      {gx:0.5,  gy:14.6, w:12.5, d:0.16},                       // tường dưới trái (chừa khe gx 13-15 cho cổng nam)
      {gx:15.0, gy:14.6, w:7.5,  d:0.16},                       // tường dưới phải
    ],
    vroads:[9,19], hroads:[{a:5,b:6.2},{a:10,b:11.2}],
    buildings:[
      // Dãy giảng dạy (gy 2.5) — chính diện
      B('main-hall','Sảnh chính · Lễ tân','🏛️',5.0,2.5,'com:building-d',1.05,90,{flag:true}),
      B('library-lang','Thư viện đa ngữ','📚',11.0,2.5,'com:building-skyscraper-b',0.85,0,{pin:'#3b82f6'}),
      B('test-center','Trung tâm thi (IELTS/TOEFL/HSK)','🏆',17.5,2.5,'com:low-detail-building-wide-a',1.0,0,{pin:'#f59e0b'}),
      // Dãy phòng lab ngôn ngữ (gy 7) — phía sau plaza
      B('listening-lab','Phòng nghe (headset lab)','🎧',5.0,7.0,'com:building-a',1.0,90,{pin:'#8b5cf6'}),
      B('speaking-room','Phòng hội thoại','💬',11.0,7.0,'com:building-b',1.0,0),
      B('pronunciation','Studio Phát âm','🎤',17.5,7.0,'com:building-c',1.0,0,{pin:'#a855f7'}),
      // Dãy mở rộng (gy 11.5)
      B('film-room','Phòng phim phụ đề','📺',5.0,11.5,'com:building-f',1.0,90),
      B('drama','Sân khấu kịch','🎭',11.0,11.5,'com:building-g',1.0,0,{pin:'#ec4899'}),
      B('intl-cafe','Cafe Quốc tế (chat practice)','🌍',17.5,11.5,'com:building-i',1.0,0,{pin:'#10b981'}),
    ],
    facilities:[
      {id:'gate',      name:'Cổng Chính (Nam)', emoji:'🚪',gx:14,gy:14.6},
      {id:'gate_west', name:'Cổng Phụ (Tây)',   emoji:'🚪',gx:0.7,gy:9},
      {id:'plaza',     name:'Quảng trường Quốc tế',emoji:'🌐',gx:11,gy:9.3},
      {id:'flagpoles', name:'Cột cờ 5 ngôn ngữ',emoji:'🚩',gx:11,gy:5},
    ],
    fields:[
      {type:'plaza', cx:11, cy:9.3, rx:3.2, ry:1.4, color:'#dbeafe'},   // plaza giữa lát đá
      {type:'gate', gx:14, gy:14.0, label:'NGOẠI NGỮ'},
      {type:'gate', gx:1.3, gy:9, label:'TÂY', rot:90},
    ],
    trees:[[3.5,3.0],[19.5,3.0],[3.5,8],[19.5,8],[3.5,12.5],[19.5,12.5],[8,5.5],[14,5.5],[8,9.5],[14,9.5]],
    cars:[[10,16],[12,16],[14,16],[10,17.5],[12,17.5]],
    tints:{
      'library-lang':0x93c5fd, 'test-center':0xfde68a, 'listening-lab':0xc4b5fd,
      'pronunciation':0xddd6fe, 'drama':0xfbcfe8, 'intl-cafe':0x6ee7b7,
    },
  },

  // ─────────────────────── TRƯỜNG Y – ĐIỀU DƯỠNG (medicine) ───────────────────────
  // Bố cục chữ U của một bệnh viện thực hành: dãy khoa phía bắc, hai dãy bên, vườn và hồ ở giữa.
  // huong = hướng mặt nhà (0 nam, 1 đông, -1 tây).
  medicine: {
    title:'Trường Y – Điều dưỡng', credit:'',
    grass:['#a7d38a','#93c676'],
    roads:[
      {along:'y', a:12.3, b:13.7, lo:15.6, hi:N+24, kind:'main'},
      {along:'x', a:5.0,  b:6.1,  lo:1.4,  hi:24.6, kind:'internal'},
      {along:'x', a:13.9, b:15.0, lo:5.4,  hi:20.6, kind:'internal'},
      {along:'y', a:5.4,  b:6.5,  lo:5.0,  hi:15.0, kind:'internal'},
      {along:'y', a:19.5, b:20.6, lo:5.0,  hi:15.0, kind:'internal'},
    ],
    walkways:[{along:'y',a:12.6,b:13.4,lo:6.1,hi:8.0},{along:'y',a:12.6,b:13.4,lo:11.9,hi:13.9},{along:'x',a:9.6,b:10.3,lo:6.5,hi:10.4},{along:'x',a:9.6,b:10.3,lo:15.6,hi:19.5}],
    walls:[
      {gx:0.5,  gy:0.7,  w:25.0, d:0.16},{gx:0.42, gy:0.78, w:0.16, d:14.9},{gx:25.42,gy:0.78, w:0.16, d:14.9},
      {gx:0.5,  gy:15.6, w:11.5, d:0.16},{gx:14.0, gy:15.6, w:11.5, d:0.16},
    ],
    vroads:[], hroads:[{a:5,b:6.1},{a:13.9,b:15}],
    buildings:[
      B('ward','Khoa Nội','🛏️',5.4,3.1,'com:building-a',1.0,0,{huong:0}),
      B('exam','Khoa Khám bệnh','🩺',10.5,3.1,'com:building-b',1.0,0,{huong:0,flag:true}),
      B('emergency','Khoa Cấp cứu','🚑',15.6,3.1,'com:building-c',1.0,0,{huong:0,pin:'#e23b3b'}),
      B('medlab','Khoa Xét nghiệm','🔬',20.6,3.1,'com:building-d',1.0,0,{huong:0}),
      B('anatomy','Nhà Giải phẫu','🫀',3.3,8.3,'com:building-e',1.0,90,{huong:1,pin:'#b5302e'}),
      B('physiology','Phòng Sinh lý','💓',3.3,12.5,'com:building-f',1.0,90,{huong:1}),
      B('nursing','Phòng Điều dưỡng','💉',22.7,8.3,'com:building-g',1.0,270,{huong:-1,pin:'#2f9e86'}),
      B('pediatrics','Khoa Nhi','👶',22.7,12.5,'com:building-h',1.0,270,{huong:-1}),
    ],
    facilities:[
      {id:'gate', name:'Cổng chính', emoji:'🚪',gx:13,gy:15.6},
      {id:'garden', name:'Vườn hồi phục', emoji:'🌿',gx:13,gy:10},
    ],
    fields:[
      {type:'pond', cx:13,cy:9.95, rx:2.5,ry:1.75},
      {type:'garden', gx:7.4,gy:7.0, w:2.4,d:1.9},{type:'garden', gx:16.2,gy:7.0, w:2.4,d:1.9},
      {type:'garden', gx:7.4,gy:11.2, w:2.4,d:1.9},{type:'garden', gx:16.2,gy:11.2, w:2.4,d:1.9},
      {type:'gate', gx:13,gy:15, label:'Y – ĐIỀU DƯỠNG'},
    ],
    trees:[[1.6,2],[8,1.6],[13,1.6],[18,1.6],[24.4,2],[1.6,14.8],[24.4,14.8],[10.4,7.4],[15.6,7.4],[10.4,12.6],[15.6,12.6]],
  },

  // ─────────────────────── TRƯỜNG KINH TẾ (economics) ───────────────────────
  // Phố kinh doanh: dãy nhà cao phía bắc, quảng trường lớn ở giữa, chợ bên trái, xưởng và kho bên phải; cổng lệch phải.
  economics: {
    title:'Trường Kinh tế', credit:'',
    grass:['#a9cf8a','#97c077'],
    roads:[
      {along:'y', a:17.9, b:19.3, lo:15.6, hi:N+24, kind:'main'},
      {along:'y', a:17.9, b:19.3, lo:5.0,  hi:15.4, kind:'internal'},
      {along:'x', a:5.0,  b:6.1,  lo:1.4,  hi:24.6, kind:'internal'},
    ],
    walkways:[{along:'x',a:9.6,b:10.4,lo:15.6,hi:17.9},{along:'y',a:10.6,b:11.4,lo:6.1,hi:7.4}],
    walls:[
      {gx:0.5,  gy:0.7,  w:25.0, d:0.16},{gx:0.42, gy:0.78, w:0.16, d:14.9},{gx:25.42,gy:0.78, w:0.16, d:14.9},
      {gx:0.5,  gy:15.6, w:17.1, d:0.16},{gx:19.6, gy:15.6, w:5.9, d:0.16},
    ],
    vroads:[18.6], hroads:[{a:5,b:6.1}],
    buildings:[
      B('bank','Ngân hàng','🏦',4.4,3.0,'com:building-a',1.0,0,{huong:0,pin:'#c8941a'}),
      B('accounting','Phòng Kế toán','🧾',9.7,3.0,'com:building-b',1.0,0,{huong:0}),
      B('lecture','Giảng đường','🏫',15.0,3.0,'com:building-c',1.0,0,{huong:0,flag:true}),
      B('startup','Vườn ươm khởi nghiệp','☕',21.0,3.0,'com:building-d',1.0,0,{huong:0,pin:'#e2703a'}),
      B('market','Chợ','🍊',3.4,10.0,'com:building-e',1.0,90,{huong:1,pin:'#ff8f2e'}),
      B('factory','Xưởng may','👕',22.7,8.4,'com:building-f',1.0,270,{huong:-1}),
      B('warehouse','Kho vận','🚚',22.7,12.8,'com:building-g',1.0,270,{huong:-1,pin:'#2f6fd6'}),
    ],
    facilities:[
      {id:'gate', name:'Cổng chính', emoji:'🚪',gx:18.6,gy:15.6},
      {id:'plaza', name:'Quảng trường', emoji:'⛲',gx:11,gy:10},
    ],
    fields:[
      {type:'plaza', gx:6.6,gy:7.4, w:9.0,d:5.2},
      {type:'garden', gx:6.6,gy:13.2, w:3.6,d:1.7},{type:'garden', gx:12.0,gy:13.2, w:3.6,d:1.7},
      {type:'gate', gx:18.6,gy:15, label:'KINH TẾ'},
    ],
    trees:[[1.6,2],[7,1.6],[12.4,1.6],[18.0,1.6],[24.4,2],[1.6,14.8],[24.4,14.9],[1.6,6.9],[16.6,7.2],[16.6,12.6],[11.0,14.0]],
  },

  // ─────────────────────── TRƯỜNG AN TOÀN – CỨU NẠN (safety) ───────────────────────
  // Trục giữa từ cổng lên, thao trường bên trái, hồ cứu hộ lớn bên phải.
  safety: {
    title:'Trường An toàn – Cứu nạn', credit:'',
    grass:['#b2cf86','#a0c273'],
    roads:[
      {along:'y', a:12.3, b:13.7, lo:15.6, hi:N+24, kind:'main'},
      {along:'y', a:12.3, b:13.7, lo:5.0,  hi:15.4, kind:'internal'},
      {along:'x', a:5.0,  b:6.1,  lo:1.4,  hi:24.6, kind:'internal'},
      {along:'y', a:5.4,  b:6.5,  lo:5.0,  hi:14.6, kind:'internal'},
    ],
    walkways:[{along:'x',a:9.9,b:10.6,lo:13.7,hi:16.4}],
    walls:[
      {gx:0.5,  gy:0.7,  w:25.0, d:0.16},{gx:0.42, gy:0.78, w:0.16, d:14.9},{gx:25.42,gy:0.78, w:0.16, d:14.9},
      {gx:0.5,  gy:15.6, w:11.5, d:0.16},{gx:14.0, gy:15.6, w:11.5, d:0.16},
    ],
    vroads:[13], hroads:[{a:5,b:6.1}],
    buildings:[
      B('fire','Trung tâm Phòng cháy','🔥',4.4,3.0,'com:building-a',1.0,0,{huong:0,pin:'#e23b3b'}),
      B('quake','Nhà Động đất','🏚️',9.7,3.0,'com:building-b',1.0,0,{huong:0}),
      B('work','Xưởng An toàn lao động','🦺',15.2,3.0,'com:building-c',1.0,0,{huong:0,pin:'#f59e0b'}),
      B('rescue','Trạm Cứu hộ dưới nước','🛟',21.0,3.0,'com:building-d',1.0,0,{huong:0,pin:'#1c8fc4'}),
      B('firstaid','Phòng Sơ cứu','🩹',3.3,8.4,'com:building-e',1.0,90,{huong:1}),
      B('traffic','Góc An toàn giao thông','🚦',3.3,12.8,'com:building-f',1.0,90,{huong:1}),
      B('home','Ngôi nhà an toàn','🏠',16.2,13.4,'com:building-g',0.9,270,{huong:-1}),
    ],
    facilities:[
      {id:'gate', name:'Cổng chính', emoji:'🚪',gx:13,gy:15.6},
      {id:'lake', name:'Hồ cứu hộ', emoji:'🛟',gx:20.3,gy:9.9},
    ],
    fields:[
      {type:'pond', cx:20.4,cy:9.8, rx:3.9,ry:2.5},
      {type:'plaza', gx:7.4,gy:7.1, w:4.2,d:6.6},
      {type:'gate', gx:13,gy:15, label:'AN TOÀN – CỨU NẠN'},
    ],
    trees:[[1.6,2],[7,1.6],[12.4,1.6],[18.2,1.6],[24.4,2],[1.6,14.8],[24.4,14.6],[20.2,14.4],[22.4,13.6],[24.6,6.9],[16.1,7.3]],
  },

  // ─────────────────────── TRƯỜNG LÁI XE (driving) ───────────────────────
  // Phong cách: thực tế, có sân tập sa hình LỚN giữa khuôn viên (đặc trưng).
  // 4 bài tập trong sa hình: ghép xe, dừng xe ngang dốc, qua đường giao nhau,
  // qua vạch đường sắt. Buildings nhỏ gọn vì hoạt động chính là TẬP LÁI.
  driving: {
    title:'Trường Lái xe', credit:'3D: Kenney City Kit Commercial (CC0)',
    grass:['#a3a3a3','#b5b5b5'],   // nền xám — phong cách bãi tập, không phải sân cỏ
    roads:[
      {along:'y', a:11.35, b:12.65, lo:14.5, hi:N+24, kind:'main'},   // cổng chính nam
      // Sa hình giữa: đường nội bộ mô phỏng tuyến lái xe
      {along:'x', a:5.4,   b:6.6,   lo:6,    hi:18,   kind:'internal'},
      {along:'x', a:10.4,  b:11.6,  lo:6,    hi:18,   kind:'internal'},
      {along:'y', a:7.35,  b:8.65,  lo:6,    hi:11.4, kind:'internal'},
      {along:'y', a:15.35, b:16.65, lo:6,    hi:11.4, kind:'internal'},
    ],
    walls:[
      {gx:0.5,  gy:0.7,  w:22.0, d:0.16},
      {gx:0.42, gy:0.78, w:0.16, d:13.85},
      {gx:22.42,gy:0.78, w:0.16, d:13.85},
      {gx:0.5,  gy:14.6, w:10.5, d:0.16},
      {gx:13.0, gy:14.6, w:9.5,  d:0.16},
    ],
    vroads:[8,16], hroads:[{a:5.4,b:6.6},{a:10.4,b:11.6}],
    buildings:[
      // Dãy lý thuyết (gy 2.5) — phía bắc, gần cổng phụ
      B('theory-center','Trung tâm Lý thuyết','📖',5.0,2.5,'com:building-d',1.05,90,{flag:true}),
      B('signs-room','Phòng Biển báo','🚸',11.0,2.5,'com:building-a',1.0,0,{pin:'#dc2626'}),
      B('exam-theory','Phòng Thi Lý thuyết','📝',17.5,2.5,'com:building-b',1.0,0,{pin:'#f59e0b'}),
      // Dãy hỗ trợ (gy 13) — phía nam gần cổng
      B('sim-room','Phòng Mô phỏng (cabin lái)','🎮',3.5,13.0,'com:building-f',1.0,90,{pin:'#8b5cf6'}),
      B('first-aid','Trạm Sơ cứu','🏥',7.0,13.0,'com:building-c',0.9,0,{pin:'#ef4444'}),
      B('admin-drive','Văn phòng cấp giấy phép','📋',16.0,13.0,'com:building-g',1.0,0),
      B('canteen-drive','Căng tin học viên','☕',19.5,13.0,'com:low-detail-building-wide-b',1.0,0),
    ],
    facilities:[
      {id:'gate',        name:'Cổng Chính (Nam)',emoji:'🚪',gx:12,gy:14.6},
      // Sân tập trong sa hình
      {id:'sahinh-ghep', name:'Bài 1: Ghép xe vào nơi đỗ',emoji:'🅿️',gx:5.5,gy:8.5},
      {id:'sahinh-doc',  name:'Bài 2: Dừng xe ngang dốc',emoji:'⛰️',gx:11,gy:8.5},
      {id:'sahinh-junc', name:'Bài 3: Qua giao nhau',emoji:'🚦',gx:16.5,gy:8.5},
      {id:'sahinh-rail', name:'Bài 4: Qua đường sắt',emoji:'🛤️',gx:11,gy:11},
      {id:'parking-lot', name:'Bãi đỗ xe học viên',emoji:'🚗',gx:11,gy:6.5},
    ],
    fields:[
      // Sa hình trung tâm — vùng asphalt lớn
      {type:'parking', gx:3.5,gy:5.5, w:16,d:7, label:'SÂN TẬP SA HÌNH'},
      {type:'gate', gx:12, gy:14.0, label:'TRƯỜNG LÁI'},
    ],
    cars:[[5,8],[11,8],[16,8],[8,11],[14,11],[11,11],
          [5.5,7],[10.5,7],[16,7],[3,6],[19.5,6],[3,12],[19.5,12]],   // nhiều xe ở sa hình
    trees:[[2,3.5],[2,8],[2,13],[21,3.5],[21,8],[21,13],[12,1.5]],
    tints:{
      'theory-center':0xfde68a, 'signs-room':0xfca5a5, 'exam-theory':0xfde68a,
      'sim-room':0xc4b5fd, 'first-aid':0xfca5a5,
    },
  },
};

// Toà nhà có nội dung thật ở /space (toà ngoài danh sách chỉ để trang trí)
// Chỉ gồm toà có mô phỏng hay việc để làm. Toà chỉ có bài đọc là cảnh quan (đọc trong /space vẫn được,
// cờ sp.canh ở scenarios/_data/space-sets.js), bấm vào không mở gì.
export const SPACE_KEYS_BY_DOMAIN = {
  economics:  ['market','bank','accounting','startup','factory','warehouse','lecture'],
  safety:     ['fire','quake','work','rescue','firstaid','traffic','home'],
  medicine:   ['anatomy','physiology','exam','nursing','emergency','medlab','ward','pediatrics'],
  pharmacy:   ['library','lab_org','lab_qc','lab_micro','gmp','clinpharm','garden','clinic','gpp','sim'],
  language:   ['main-hall','library-lang','test-center','listening-lab','speaking-room','pronunciation','film-room','drama','intl-cafe'],
  driving:    ['theory-center','signs-room','exam-theory','sim-room','first-aid','admin-drive','canteen-drive'],
  secondary:  ['grade6','grade7','grade8','grade9','lab','computer','english','artmusic','tech','medical'],
  // 🪤 03/08: 'cloudcenter' có 4 phòng nội dung trong SPACES_IT nhưng thiếu ở đây
  // nên toà "TT Dữ liệu & Cloud" hiện trên bản đồ mà bấm vào không có gì xảy ra
  // (không lọt vào TARGETS/legend) — phát hiện khi rà lại cả danh sách cho #134.
  it:         ['lecture','library','codelab','algolab','dblab','netlab','seclab','ailab','webstudio','cloudcenter','hardware','chipfab','physlab'],
  primary:    ['g1','g2','g3','g4','g5','english','computer','admin','doi','health','art','music','science','gym'],
  preschool:  ['mam','choi','la','canteen'],
  highschool: ['grade10','grade11','grade12','lab_phys','lab_chem','lab_bio','computer','library','arts','bike'],
};

// Toà có trang riêng
export const CUSTOM_TARGETS = {
  // museum: toà "Bảo tàng Công nghệ" (B ở dòng ~491) có TRANG RIÊNG
  // /bao-tang-cong-nghe. Trước đây toà được VẼ nhưng thiếu target nên bị ẩn
  // khỏi chú giải + click noop → SV báo "chưa thấy toà Bảo tàng hiện lên chú giải"
  // (req #95). Khai báo ở đây để legend/hasInteractive/enter() nhận biết.
  it: {
    career: '/tech-career-center?domain=it',
    museum: '/bao-tang-cong-nghe?domain=it',
    // Toà "Từ vựng Tiếng Anh chuyên ngành" (req #134) — trang riêng, không phải
    // /space, giữ nguyên 13 chủ đề để SV tự chọn (không khoá cứng 1 topic).
    vocab: '/tu-vung-tieng-anh?domain=it',
  },
};
