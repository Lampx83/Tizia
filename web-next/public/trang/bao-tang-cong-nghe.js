  // ===== Dữ liệu (biên soạn theo spec góp ý SV — req #92/#93/#95) =====
  // Mỗi hiện vật: glyph (biểu tượng), era, nm (tên), one (1 câu — tầng 2),
  // deep (đoạn sâu — tầng 3, ẩn mặc định). metric = thanh so sánh trực quan (tuỳ chọn).
  // ── 5 "sinh vật tiến hóa" (req #95b) ── khối isometric CỘNG DỒN đặc điểm:
  //   khối lập phương (bcube) là thân chung; mỗi giai đoạn thêm 1 lớp mới nhìn thấy rõ.
  // Toạ độ iso cố định: đỉnh (60,26) phải (94,45) đáy (60,64) trái (26,45); cạnh đứng 34px.
  const bcube = (t, l, r) =>
    `<ellipse class="shadow" cx="60" cy="106" rx="30" ry="6.5"/>` +
    `<polygon points="60,26 94,45 60,64 26,45" fill="url(#${t})"/>` +
    `<polygon points="26,45 60,64 60,98 26,79" fill="url(#${l})"/>` +
    `<polygon points="94,45 60,64 60,98 94,79" fill="url(#${r})"/>` +
    `<polyline points="26,45 60,26 94,45" fill="none" stroke="#dbe6ff" stroke-width="1.2" opacity=".5"/>` +
    `<line x1="60" y1="64" x2="60" y2="98" stroke="#1e1b4b" stroke-width="1" opacity=".4"/>`;
  const HEX = `<polygon points="60,13 100,37 100,85 60,109 20,85 20,37" fill="none" stroke="#a5b4fc" stroke-width="1.6" stroke-linejoin="round"/>`;
  const PIPES = (op) => `<g fill="none" stroke="#22d3ee" stroke-width="2.3" stroke-linecap="round" filter="url(#glow)" opacity="${op}">` +
    `<path d="M40,45 L60,35 L80,45"/><path d="M43,58 L43,76"/><path d="M77,58 L77,76"/><path d="M43,58 L60,50 L77,58"/></g>`;
  const ARMS = (c) => `<g fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" filter="url(#glow)">` +
    `<path d="M28,66 Q10,62 13,82"/><path d="M92,66 Q110,62 107,82"/></g>` +
    `<circle cx="13" cy="82" r="2.6" fill="${c}"/><circle cx="107" cy="82" r="2.6" fill="${c}"/>`;
  const COMPART = `<g stroke="#312e81" stroke-width="1.1" opacity=".55"><line x1="43" y1="52" x2="43" y2="86"/><line x1="77" y1="52" x2="77" y2="86"/></g>`;
  const wrap = (i, inner) => `<svg class="crt" viewBox="0 0 120 120" style="--d:${(i * 0.5).toFixed(1)}s" role="img" aria-label="sinh vật tiến hóa">${inner}</svg>`;
  const CREATURES = [
    // 1 — Tuyến tính: khối "mộc" thô (muted), có đốm sạn, không mắt/tay.
    wrap(0, bcube('mTop', 'mLeft', 'mRight') +
      `<g fill="#e2e8f0" opacity=".38"><circle cx="42" cy="56" r="1"/><circle cx="50" cy="72" r="1"/><circle cx="38" cy="66" r="1"/><circle cx="74" cy="58" r="1"/><circle cx="82" cy="72" r="1"/><circle cx="70" cy="84" r="1"/></g>`),
    // 2 — Thủ tục: khối "sống dậy" + đường ống nối các mặt (luồng lệnh).
    wrap(1, bcube('cTop', 'cLeft', 'cRight') + PIPES('0.92')),
    // 3 — OOP: thêm vỏ bọc lục giác (đóng gói) + vách ngăn trên mặt; ống mờ đi.
    wrap(2, bcube('cTop', 'cLeft', 'cRight') + PIPES('0.4') + COMPART + HEX),
    // 4 — Hàm: giữ vỏ + thêm cặp cánh tay ĐỐI XỨNG mint, tinh gọn (bất biến, thuần khiết).
    wrap(3, bcube('cTop', 'cLeft', 'cRight') + `<g opacity=".4">${HEX}</g>` + COMPART + ARMS('#5eead4')),
    // 5 — AI: hoàn chỉnh + MẮT phát sáng + HẠT ánh sáng bay quanh (AI đồng hành, tự sinh mã).
    wrap(4, bcube('cTop', 'cLeft', 'cRight') + `<g opacity=".45">${HEX}</g>` + ARMS('#22d3ee') +
      `<g><ellipse cx="45" cy="64" rx="4.6" ry="5.4" fill="#0b1220"/><ellipse cx="45" cy="63" rx="2.5" ry="3.1" fill="url(#eyeG)" filter="url(#glow)"/>` +
      `<ellipse cx="75" cy="64" rx="4.6" ry="5.4" fill="#0b1220"/><ellipse cx="75" cy="63" rx="2.5" ry="3.1" fill="url(#eyeG)" filter="url(#glow)"/></g>` +
      `<g filter="url(#glow)">` +
      `<g><circle cx="60" cy="16" r="2" fill="#67e8f9"/><animateTransform attributeName="transform" type="rotate" from="0 60 58" to="360 60 58" dur="6s" repeatCount="indefinite"/></g>` +
      `<g><circle cx="60" cy="18" r="1.4" fill="#a5f3fc"/><animateTransform attributeName="transform" type="rotate" from="130 60 58" to="490 60 58" dur="8s" repeatCount="indefinite"/></g>` +
      `<g><circle cx="60" cy="20" r="1.7" fill="#818cf8"/><animateTransform attributeName="transform" type="rotate" from="250 60 58" to="610 60 58" dur="7s" repeatCount="indefinite"/></g></g>`),
  ];

  const PARADIGM = [
    { svg:CREATURES[0], era:'~1950s', nm:'Tuyến tính', one:'Chạy tuần tự từng lệnh, dùng GOTO nhảy dòng.', deep:'Chương trình là danh sách lệnh chạy từ trên xuống. Khó tái sử dụng, khó bảo trì khi lớn dần — kiểu "mì spaghetti".' },
    { svg:CREATURES[1], era:'~1960s', nm:'Thủ tục', one:'Gom lệnh thành hàm/thủ tục tái sử dụng.', deep:'C, Pascal… Chia bài toán thành các hàm. Tư duy: "làm theo trình tự các bước".' },
    { svg:CREATURES[2], era:'~1980s', nm:'Hướng đối tượng', one:'Gói dữ liệu + hành vi vào đối tượng.', deep:'Java, C++, C#… Đóng gói, kế thừa, đa hình. Tư duy: mô hình hoá thế giới thành đối tượng — hợp cho dự án lớn nhiều người.' },
    { svg:CREATURES[3], era:'~1990s→', nm:'Hàm (Functional)', one:'Hàm thuần, dữ liệu bất biến, ít tác dụng phụ.', deep:'Haskell, Scala và nét hàm trong JS/Python. Dễ song song hoá, dễ kiểm thử vì kết quả chỉ phụ thuộc đầu vào.' },
    { svg:CREATURES[4], era:'2020s', nm:'Dựa trên AI', one:'Lập trình viên mô tả ý định, AI sinh mã.', deep:'Copilot, Claude Code… Con người chuyển từ "gõ từng dòng" sang "định hướng + kiểm chứng" mã AI tạo — đổi cả cách quản lý mã nguồn.' },
  ];
  // Hạ tầng: kèm 2 thanh so sánh — chi phí đầu tư (cost) & khả năng co giãn (scale), thang 0–100.
  const INFRA = [
    { glyph:'🖥️', era:'Truyền thống', nm:'Máy chủ vật lý', one:'Doanh nghiệp tự mua và vận hành máy chủ.', cost:95, scale:15, deep:'Toàn quyền kiểm soát nhưng tốn đầu tư ban đầu, tự lo điện–làm mát–bảo trì, khó co giãn khi tải tăng.' },
    { glyph:'🗄️', era:'~2000s', nm:'Ảo hóa', one:'Nhiều máy ảo (VM) chạy trên một máy vật lý.', cost:70, scale:40, deep:'VMware, Hyper-V… Tận dụng phần cứng tốt hơn, mỗi VM có HĐH riêng. Nền tảng cho điện toán đám mây.' },
    { glyph:'☁️', era:'~2010s', nm:'Điện toán đám mây', one:'Thuê tài nguyên theo nhu cầu (AWS, Azure, GCP).', cost:45, scale:75, deep:'Trả tiền theo lượng dùng, co giãn nhanh, giảm chi phí đầu tư. Trách nhiệm quản trị hạ tầng chuyển dần sang nhà cung cấp.' },
    { glyph:'📦', era:'~2015s', nm:'Container hóa', one:'Đóng gói ứng dụng + phụ thuộc, chạy nhất quán mọi nơi.', cost:35, scale:88, deep:'Nhẹ hơn VM (chia sẻ nhân HĐH). Kubernetes điều phối hàng nghìn container tự động — chuẩn triển khai microservices.' },
    { glyph:'⚡', era:'Hiện nay', nm:'Phi máy chủ (Serverless)', one:'Chỉ viết hàm, nhà cung cấp lo toàn bộ hạ tầng.', cost:20, scale:98, deep:'AWS Lambda… Trả tiền theo từng lần gọi, tự co giãn về 0 khi không dùng. Đây là lý do doanh nghiệp dịch chuyển lên Cloud.' },
  ];
  // Mạng: thanh tốc độ tương đối (speed 0–100) + ứng dụng tiêu biểu.
  const TELECOM = [
    { glyph:'📞', era:'1980s', nm:'1G', one:'Thoại analog — cuộc gọi di động đầu tiên.', speed:6, deep:'Tín hiệu tương tự, chất lượng thấp, dễ nghe lén.' },
    { glyph:'💬', era:'1990s', nm:'2G', one:'Thoại số + SMS (GSM).', speed:16, deep:'Số hoá thoại, thêm tin nhắn văn bản. Bảo mật và dung lượng tốt hơn hẳn 1G.' },
    { glyph:'🌐', era:'2000s', nm:'3G', one:'Internet di động — duyệt web, video call.', speed:40, deep:'Email và web trên điện thoại. Mở đường cho smartphone.' },
    { glyph:'📺', era:'2010s', nm:'4G/LTE', one:'Băng thông rộng, video HD, mạng xã hội.', speed:70, deep:'Tốc độ cao đủ cho streaming và ứng dụng thời gian thực — bùng nổ kinh tế di động.' },
    { glyph:'🚗', era:'2020s→', nm:'5G / 6G', one:'Độ trễ siêu thấp, kết nối vạn vật, xe tự hành.', speed:100, deep:'Độ trễ mili-giây, mật độ thiết bị cực cao — nền tảng cho IoT, xe tự hành, phẫu thuật từ xa.' },
  ];

  // Thành tựu: art = loại hiện vật SVG ('nn' | 'blk' | 'quantum'); cap = 1 câu; deep = bản chất kỹ thuật.
  const GALLERY = [
    { art:'nn', yr:'2017', h:'Transformer — cội nguồn của GenAI',
      cap:'Cơ chế giúp AI đọc cả câu cùng lúc thay vì từng từ (bài báo "Attention Is All You Need").',
      deep:'Vì sao vượt RNN/LSTM? Transformer xử lý SONG SONG cả câu (thay vì tuần tự từng từ) nên huấn luyện nhanh hơn nhiều và nắm được quan hệ giữa các từ ở xa nhau — nền móng của mọi mô hình ngôn ngữ lớn (LLM) ngày nay.' },
    { art:'blk', yr:'1977 · 2008→', h:'Mật mã học & Blockchain',
      cap:'Chuỗi khối liên kết bằng mật mã — mỗi khối "khóa" vào khối trước.',
      deep:'RSA (mã hóa khóa công khai) cho trao đổi an toàn không cần chia sẻ khóa trước. Blockchain kế thừa mật mã để tạo sổ cái phi tập trung; đồng thuận bằng PoW (đua giải toán, tốn điện) hoặc PoS (đặt cọc token, tiết kiệm hơn). Nền tảng của DeFi.' },
    { art:'quantum', yr:'2019→', h:'Ưu thế lượng tử',
      cap:'Việc siêu máy tính cần ~10.000 năm, máy lượng tử làm xong trong ~200 giây.',
      deep:'Qubit ở trạng thái chồng chập (vừa 0 vừa 1), khai thác song song lượng tử. Chưa thay thế máy tính thường, nhưng hứa hẹn đột phá ở mô phỏng phân tử, tối ưu hoá và mật mã.' },
  ];

  // Concept map: node có x,y (%), r (bán kính theo độ hot), grp (màu), full/d/ex cho flashcard.
  // edges: cặp id + rel (true = quan hệ liên quan/đối lập, nét đứt).
  const NODES = [
    { id:'agi',  t:'AGI',    grp:0, x:16, y:26, r:26, full:'Artificial General Intelligence — Trí tuệ nhân tạo tổng quát', d:'AI tự học và làm bất kỳ nhiệm vụ trí tuệ nào như con người.', ex:'Phân biệt với ANI (AI hẹp) hiện tại — thứ chỉ giỏi một việc như dịch hay chơi cờ.' },
    { id:'ani',  t:'ANI',    grp:0, x:40, y:14, r:20, full:'Artificial Narrow Intelligence — AI hẹp', d:'AI chỉ giỏi một nhiệm vụ cụ thể — chính là AI ta dùng hôm nay.', ex:'Nhận diện khuôn mặt, gợi ý phim, dịch máy… mỗi thứ một mô hình riêng.' },
    { id:'rag',  t:'RAG',    grp:0, x:30, y:52, r:27, full:'Retrieval-Augmented Generation', d:'Cho LLM tra nguồn dữ liệu đáng tin TRƯỚC khi trả lời.', ex:'Giảm "ảo tưởng": AI tra tài liệu công ty rồi mới trả lời khách, thay vì bịa.' },
    { id:'llm',  t:'LLM',    grp:0, x:52, y:40, r:24, full:'Large Language Model — Mô hình ngôn ngữ lớn', d:'Mô hình học từ khối văn bản khổng lồ để hiểu và sinh ngôn ngữ.', ex:'ChatGPT, Claude… đều là LLM, xây trên kiến trúc Transformer.' },
    { id:'syn',  t:'Synthetic', grp:0, x:14, y:74, r:20, full:'Synthetic Data — Dữ liệu tổng hợp', d:'Dữ liệu do thuật toán tạo ra để huấn luyện AI.', ex:'Dùng khi dữ liệu thật khan hiếm hoặc vướng bảo mật — vd ảnh khuôn mặt ảo.' },
    { id:'edge', t:'Edge',   grp:1, x:74, y:22, r:23, full:'Edge Computing — Điện toán biên', d:'Xử lý dữ liệu ngay tại rìa mạng, gần nơi phát sinh.', ex:'Camera an ninh tự phân tích tại chỗ thay vì gửi hết video về trung tâm — giảm độ trễ.' },
    { id:'depin',t:'DePIN',  grp:1, x:88, y:48, r:20, full:'Decentralized Physical Infrastructure Networks', d:'Xây hạ tầng vật lý bằng cách thưởng token cho cộng đồng góp phần cứng.', ex:'Người dân cắm thiết bị phát sóng ở nhà, nhận token — hạ tầng mạng phi tập trung.' },
    { id:'spat', t:'Spatial', grp:1, x:70, y:60, r:21, full:'Spatial Computing — Điện toán không gian', d:'Kết hợp VR/AR/XR với AI để hoà dữ liệu số vào không gian thật.', ex:'Đeo kính thấy chỉ dẫn sửa máy nổi ngay trên thiết bị trước mắt.' },
    { id:'devsec',t:'DevSecOps', grp:2, x:52, y:78, r:22, full:'Development + Security + Operations', d:'Cài bảo mật vào MỌI giai đoạn vòng đời phần mềm, không để tới bước cuối.', ex:'Quét lỗ hổng tự động ngay khi lập trình viên commit mã.' },
    { id:'finops',t:'FinOps', grp:2, x:82, y:76, r:20, full:'Cloud Financial Management', d:'Kết hợp tài chính + công nghệ để tối ưu chi phí đám mây.', ex:'Kỹ thuật và tài chính cùng theo dõi hoá đơn Cloud, tắt tài nguyên rảnh.' },
  ];
  const EDGES = [
    { a:'agi', b:'ani', rel:true },   // đối lập
    { a:'rag', b:'llm', rel:true },   // RAG bổ trợ LLM
    { a:'agi', b:'rag' }, { a:'rag', b:'syn' }, { a:'llm', b:'edge' },
    { a:'edge', b:'depin' }, { a:'edge', b:'spat' }, { a:'devsec', b:'spat' }, { a:'devsec', b:'finops' },
  ];
  const GRP_COLOR = ['#22d3ee', '#a78bfa', '#fb923c'];

  const DYK = [
    { h:'🐛 Vì sao lỗi phần mềm gọi là "bug"?', p:'Năm 1947, nhóm vận hành máy <code>Harvard Mark II</code> tìm ra nguyên nhân trục trặc là một con bướm đêm thật kẹt trong rơ-le. Họ dán con côn trùng vào nhật ký kèm dòng "first actual case of bug being found". Từ "bug" thành tên gọi cho lỗi từ đó.' },
    { h:'📶 Bluetooth lấy tên từ một vị vua?', p:'Bluetooth đặt theo vua <code>Harald "Bluetooth" Gormsson</code> của Đan Mạch thế kỷ 10 — người thống nhất các bộ tộc. Ý: công nghệ này "thống nhất" nhiều thiết bị. Logo là chữ rune ghép tên ông (H + B).' },
    { h:'🖱️ Con chuột máy tính đầu tiên làm bằng gỗ', p:'Nguyên mẫu chuột của <code>Douglas Engelbart</code> (1964) là một khối gỗ với hai bánh xe kim loại. Tên "mouse" đến từ sợi dây trông như đuôi chuột.' },
    { h:'💾 Biểu tượng "Lưu" là một vật đã tuyệt chủng', p:'Icon lưu file là hình <code>đĩa mềm (floppy disk)</code> — thứ hầu như không ai còn dùng. Nhiều bạn trẻ chưa từng thấy đĩa mềm thật ngoài đời.' },
  ];
  const CASES = [
    { tag:'Netflix', stat:'~80%', statlbl:'lượt xem đến từ gợi ý (ước tính)', h:'🎬 Giữ chân người xem', p:'Hệ thống gợi ý phân tích lịch sử xem để đề xuất nội dung hợp từng người. Giữ chân người dùng chính là giữ doanh thu thuê bao.' },
    { tag:'Phố Wall', stat:'mili-giây', statlbl:'khoảng độ trễ quyết định lợi thế', h:'⚡ Đua từng mili-giây', p:'Giao dịch tần suất cao đặt máy chủ sát sàn, dùng đường truyền ngắn nhất để ra lệnh trước đối thủ — từng mili-giây là tiền.' },
  ];

  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

  // ── Phần 1: hành lang, 3 tầng thông tin + thanh so sánh ──
  function metricHtml(it) {
    let h = '';
    if (it.cost != null) h += '<div class="metric cost"><div class="ml"><span>Chi phí đầu tư</span><span>'+it.cost+'</span></div><div class="bar"><i style="width:'+it.cost+'%"></i></div></div>';
    if (it.scale != null) h += '<div class="metric scale"><div class="ml"><span>Khả năng co giãn</span><span>'+it.scale+'</span></div><div class="bar"><i style="width:'+it.scale+'%"></i></div></div>';
    if (it.speed != null) h += '<div class="metric speed"><div class="ml"><span>Tốc độ tương đối</span><span>'+it.speed+'</span></div><div class="bar"><i style="width:'+it.speed+'%"></i></div></div>';
    return h;
  }
  function renderCorridor(id, data) {
    $(id).innerHTML = data.map(s =>
      '<div class="exhibit" tabindex="0">' +
        (s.svg ? s.svg : '<div class="glyph">' + s.glyph + '</div>') +
        '<div class="era">' + esc(s.era) + '</div>' +
        '<div class="nm">' + esc(s.nm) + '</div>' +
        '<div class="oneLine">' + esc(s.one) + '</div>' +
        metricHtml(s) +
        '<button class="deepBtn" type="button">🔎 Tìm hiểu sâu</button>' +
        '<div class="deep">' + esc(s.deep) + '</div>' +
        '<span class="pedestal"></span>' +
      '</div>').join('');
    $(id).querySelectorAll('.exhibit').forEach(ex => {
      const btn = ex.querySelector('.deepBtn');
      const toggle = () => { const o = ex.classList.toggle('open'); btn.textContent = o ? '▲ Thu gọn' : '🔎 Tìm hiểu sâu'; };
      btn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
      ex.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
  }
  renderCorridor('#tlParadigm', PARADIGM);
  renderCorridor('#tlInfra', INFRA);
  renderCorridor('#tlTelecom', TELECOM);

  // ── Phần 2: tủ kính + hiện vật SVG ──
  function artSvg(kind) {
    if (kind === 'nn') return '<svg viewBox="0 0 200 110" width="180" height="100" style="animation:floaty 4s ease-in-out infinite">' +
      '<path class="nn-edge" d="M30,20 L100,20 M30,20 L100,55 M30,55 L100,20 M30,55 L100,90 M30,90 L100,55 M100,20 L170,55 M100,55 L170,55 M100,90 L170,55"/>' +
      '<path class="nn-pulse" d="M30,20 L100,55 L170,55"/>' +
      '<path class="nn-pulse" d="M30,90 L100,55 L170,55" style="animation-delay:1.1s"/>' +
      ['30,20','30,55','30,90','100,20','100,55','100,90','170,55'].map(p=>{const[x,y]=p.split(',');return '<circle class="nn-node" cx="'+x+'" cy="'+y+'" r="6"/>';}).join('') +
      '</svg>';
    if (kind === 'blk') return '<svg viewBox="0 0 210 90" width="190" height="86" style="animation:floaty 4.5s ease-in-out infinite">' +
      [0,1,2].map(i=>'<g><rect class="blk" x="'+(12+i*68)+'" y="26" width="52" height="42" rx="7"/>' +
        '<text class="blk-lock" x="'+(38+i*68)+'" y="52" text-anchor="middle">🔒</text></g>' +
        (i<2?'<line x1="'+(64+i*68)+'" y1="47" x2="'+(80+i*68)+'" y2="47" stroke="#34d399" stroke-width="2"/>':'')).join('') +
      '</svg>';
    // quantum: A/B đếm ngược so sánh
    return '<div class="qbadge">' +
      '<div class="qrow slow"><span class="lab">Siêu máy tính</span><span class="qbar"><i></i></span><span class="val">~10.000 năm</span></div>' +
      '<div class="qrow fast"><span class="lab">Máy lượng tử</span><span class="qbar"><i></i></span><span class="val">~200 giây</span></div>' +
      '</div>';
  }
  $('#gallery-cases').innerHTML = GALLERY.map((g, i) =>
    '<div class="glass">' +
      '<div class="stage">' + artSvg(g.art) + '</div>' +
      '<div class="yr">' + esc(g.yr) + '</div>' +
      '<h3>' + esc(g.h) + '</h3>' +
      '<div class="cap">' + esc(g.cap) + '</div>' +
      '<button class="deepBtn" type="button" data-gi="' + i + '">🔎 Tìm hiểu sâu</button>' +
      '<div class="deep">' + esc(g.deep) + '</div>' +
    '</div>').join('');
  $('#gallery-cases').querySelectorAll('.glass').forEach(card => {
    const btn = card.querySelector('.deepBtn'), deep = card.querySelector('.deep');
    btn.addEventListener('click', () => { const o = card.classList.toggle('open'); btn.textContent = o ? '▲ Thu gọn' : '🔎 Tìm hiểu sâu'; });
  });

  // ── Phần 3: bản đồ khái niệm SVG + flashcard lật ──
  const cmap = $('#cmap'), VW = 640, VH = 340;
  const pos = id => { const n = NODES.find(x => x.id === id); return { x: n.x/100*VW, y: n.y/100*VH }; };
  let svg = '';
  EDGES.forEach(e => { const p = pos(e.a), q = pos(e.b);
    svg += '<line class="cedge' + (e.rel ? ' rel' : '') + '" x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'"/>'; });
  NODES.forEach(n => { const x = n.x/100*VW, y = n.y/100*VH, c = GRP_COLOR[n.grp];
    svg += '<g class="cnode" data-id="'+n.id+'" tabindex="0">' +
      '<circle cx="'+x+'" cy="'+y+'" r="'+n.r+'" fill="'+c+'22" stroke="'+c+'" stroke-width="1.8"/>' +
      '<circle cx="'+x+'" cy="'+y+'" r="'+(n.r*0.42)+'" fill="'+c+'"/>' +
      '<text x="'+x+'" y="'+(y+n.r+13)+'" text-anchor="middle">'+esc(n.t)+'</text></g>'; });
  cmap.innerHTML = svg;
  const flip = $('#flip'), flipBack = $('#flipBack');
  function showTerm(id) {
    const n = NODES.find(x => x.id === id); if (!n) return;
    const c = GRP_COLOR[n.grp];
    flipBack.innerHTML = '<div class="ffull" style="color:'+c+'">' + esc(n.full) + '</div>' +
      '<div class="ft">' + esc(n.t) + '</div>' +
      '<div class="fdesc">' + esc(n.d) + '</div>' +
      '<div class="fex">💡 ' + esc(n.ex) + '</div>' +
      '<div class="hint">bấm nút khác để xem tiếp</div>';
    flip.classList.add('flipped');
  }
  cmap.querySelectorAll('.cnode').forEach(g => {
    const go = () => showTerm(g.dataset.id);
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  // bấm mặt sau để lật lại
  flip.addEventListener('click', e => { if (flip.classList.contains('flipped') && e.target.closest('.face.back')) flip.classList.remove('flipped'); });

  // ── Phần 4: thẻ rút ngẫu nhiên + case study ──
  let lastIdx = -1;
  function drawStory() {
    let i; do { i = Math.floor(Math.random() * DYK.length); } while (DYK.length > 1 && i === lastIdx);
    lastIdx = i; const d = DYK[i];
    $('#storyCard').innerHTML = '<h3>' + d.h + '</h3><p>' + d.p + '</p>';
    // ép chạy lại animation pop
    const el = $('#storyCard'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  $('#drawBtn').addEventListener('click', drawStory);
  drawStory();
  $('#caseZone').innerHTML = CASES.map(c =>
    '<div class="caseCard"><div class="tag">' + esc(c.tag) + '</div>' +
    '<div class="stat">' + esc(c.stat) + '</div><div class="statlbl">' + esc(c.statlbl) + '</div>' +
    '<h3>' + c.h + '</h3><p>' + c.p + '</p></div>').join('');

  // ── TOC spy ──
  const toc = document.querySelectorAll('nav.toc a');
  const secs = [...document.querySelectorAll('section')];
  const spy = () => {
    let cur = secs[0].id;
    for (const s of secs) if (s.getBoundingClientRect().top <= 90) cur = s.id;
    toc.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
  };
  window.addEventListener('scroll', spy, { passive:true }); spy();
