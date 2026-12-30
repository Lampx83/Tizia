'use client';

import { useEffect, useRef } from 'react';

// Scoped styles copied verbatim from the original inline <style> block.
const STYLE = `
  /* Phòng 3D chiếm trọn màn hình */
  body > header { display: none; }
  body > main { padding: 0; }
  body > canvas { position: fixed; inset: 0; }
  html, body { margin: 0; height: 100%; overflow: hidden;
    background: linear-gradient(180deg, #e8efe9 0%, #c9d5cc 100%);
    font-family: TiziaIcon,system-ui, sans-serif; touch-action: none; color: #1f2937; }
  canvas { display: block; touch-action: none; }
  a { color: inherit; }

  /* chữ trên thẻ nền sáng: không để màu chữ của giao diện tối lọt vào */
  #topbar, #recipe, #panel, #drip-control .reset, #result-card { color: #1f2937; }
  #topbar {
    position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
    z-index: 10; display: flex; gap: 10px; align-items: center;
    background: rgba(255,255,255,0.94); backdrop-filter: blur(8px);
    padding: 8px 14px; border-radius: 14px; font-size: 13px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.12);
    border: 1px solid rgba(0,0,0,0.06);
  }
  #topbar .pill {
    background: linear-gradient(135deg, #14b8a6, #0f766e); color: #fff;
    padding: 4px 10px; border-radius: 14px; font-weight: 700; font-size: 11px; letter-spacing: 0.5px;
  }
  #topbar .lvl-pill {
    background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #3e2723;
    padding: 4px 10px; border-radius: 14px; font-weight: 700; font-size: 11px;
  }

  a.back {
    position: absolute; top: 12px; left: 12px; z-index: 10;
    background: rgba(255,255,255,0.85); color: #1f2937; padding: 6px 12px; border-radius: 8px;
    text-decoration: none; font-size: 13px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  }

  /* ===== Instruction clipboard (left) ===== */
  #recipe {
    position: absolute; top: 60px; left: 12px; z-index: 10;
    width: 280px;
    background:
      repeating-linear-gradient(180deg, #fffef5 0px, #fffef5 27px, #f0e8c8 28px),
      linear-gradient(180deg, #fffdf0, #f7eecc);
    border-radius: 4px 4px 8px 8px;
    box-shadow: 0 8px 28px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.7);
    border: 1px solid #c9b780; color: #2c1d0a;
    font-size: 13px; line-height: 1.5;
  }
  #recipe::before {
    content: ''; position: absolute; left: 50%; top: -14px; transform: translateX(-50%);
    width: 70px; height: 18px; background: linear-gradient(180deg, #b0b0b0, #777);
    border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.25);
  }
  #recipe-head {
    background: linear-gradient(180deg, #e1d29f, #ccb878);
    padding: 24px 14px 8px; border-radius: 4px 4px 0 0;
    font-weight: 800; font-size: 14px; text-align: center;
    border-bottom: 1px solid #b39c5e;
  }
  #recipe-body { padding: 10px 14px 12px; }
  #recipe-body .lbl { font-size: 10px; opacity: 0.65; text-transform: uppercase; letter-spacing: 0.6px; margin-top: 8px; font-weight: 700; }
  #recipe-body ul { list-style: none; padding: 0; margin: 4px 0 8px; }
  #recipe-body ul li {
    display: flex; justify-content: space-between; padding: 2px 0;
    font-family: 'SF Mono', Consolas, monospace; font-size: 12px;
  }
  #recipe-body .formula { background: rgba(0,0,0,0.05); padding: 6px 10px; border-radius: 6px; font-family: 'SF Mono', monospace; font-size: 12px; }

  /* ===== Right panel: live pH + curve + counter ===== */
  #panel {
    position: absolute; top: 60px; right: 12px; z-index: 10;
    width: 320px;
    background: rgba(255,255,255,0.96);
    border-radius: 12px; padding: 14px 18px;
    box-shadow: 0 6px 18px rgba(0,0,0,0.18);
    border: 1px solid rgba(0,0,0,0.06);
  }
  #panel h3 { margin: 0 0 8px; font-size: 13px; opacity: 0.7; letter-spacing: 0.4px; text-transform: uppercase; }
  #ph-display {
    font-family: 'SF Mono', monospace;
    font-size: 38px; font-weight: 800;
    background: linear-gradient(135deg, #14b8a6, #0f766e);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-align: center; line-height: 1; margin: 4px 0;
  }
  #ph-label { text-align: center; font-size: 12px; opacity: 0.7; margin-bottom: 8px; }
  #volume-display { text-align: center; font-family: 'SF Mono', monospace; font-size: 18px; margin-top: 4px; }
  #volume-display .unit { opacity: 0.6; font-size: 13px; }
  #curve-canvas { width: 100%; height: 130px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; margin: 10px 0 8px; }
  #endpoint-indicator {
    text-align: center; font-size: 13px; padding: 6px 10px; border-radius: 8px;
    background: rgba(0,0,0,0.04); color: #6b7280; transition: all 0.3s;
  }
  #endpoint-indicator.near { background: rgba(251,191,36,0.18); color: #92400e; font-weight: 600; }
  #endpoint-indicator.past { background: rgba(236,72,153,0.18); color: #9d174d; font-weight: 600; }

  /* ===== Bottom drip control ===== */
  #drip-control {
    position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%);
    z-index: 10; display: flex; gap: 12px; align-items: center;
    background: rgba(255,255,255,0.95); backdrop-filter: blur(8px);
    padding: 10px 14px; border-radius: 16px;
    box-shadow: 0 6px 24px rgba(0,0,0,0.18); border: 1px solid rgba(0,0,0,0.06);
  }
  #drip-control button {
    padding: 10px 18px; border-radius: 10px; border: none;
    font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer;
    transition: all 0.15s;
  }
  #drip-control .drip-btn {
    background: linear-gradient(135deg, #0ea5e9, #0369a1); color: white;
    min-width: 120px; user-select: none;
  }
  #drip-control .drip-btn:hover { background: linear-gradient(135deg, #38bdf8, #0284c7); transform: translateY(-1px); }
  #drip-control .drip-btn:active { transform: translateY(1px) scale(0.98); }
  #drip-control .drip-btn.fast { background: linear-gradient(135deg, #ef4444, #b91c1c); }
  #drip-control .submit { background: linear-gradient(135deg, #10b981, #047857); color: white; }
  #drip-control .submit:hover { background: linear-gradient(135deg, #34d399, #059669); }
  #drip-control .reset { background: rgba(0,0,0,0.06); color: #1f2937; }

  /* ===== Result modal ===== */
  #result-modal {
    display: none;
    position: fixed; inset: 0; z-index: 50;
    background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px);
    align-items: center; justify-content: center;
  }
  #result-modal.open { display: flex; }
  #result-card {
    background: white; border-radius: 18px; padding: 28px 32px;
    max-width: 520px; width: 90%;
    box-shadow: 0 30px 80px rgba(0,0,0,0.4);
  }
  #result-card h2 { margin: 0 0 6px; font-size: 22px; }
  #result-card .stars { font-size: 36px; text-align: center; margin: 12px 0 6px; }
  #result-card .score { font-size: 32px; font-weight: 800; text-align: center;
    background: linear-gradient(135deg, #10b981, #047857);
    -webkit-background-clip: text; background-clip: text; color: transparent; }
  #result-card.poor .score { background: linear-gradient(135deg, #ef4444, #b91c1c); -webkit-background-clip: text; background-clip: text; }
  #result-card .row { display: flex; justify-content: space-between; padding: 8px 12px; border-radius: 8px; margin: 4px 0; background: #f3f4f6; font-size: 14px; }
  #result-card .row.true { background: #dcfce7; }
  #result-card .actions { display: flex; gap: 10px; margin-top: 16px; }
  #result-card button { flex: 1; padding: 12px; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; font-family: inherit; font-size: 14px; }
  #result-card .again { background: rgba(0,0,0,0.06); }
  #result-card .home { background: linear-gradient(135deg, #6366f1, #4338ca); color: white; }

  /* ===== Điện thoại: cảnh 3D ở giữa, bảng dài thu gọn (chạm để mở), nút thao tác to ở đáy ===== */
  @media (max-width: 720px), (max-height: 500px) and (max-width: 1000px) {
    a.back { top: 8px; left: 8px; width: 44px; height: 44px; padding: 0; font-size: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
    a.back::before { content: '←'; font-size: 20px; }
    #topbar { top: 8px; left: 58px; right: 8px; transform: none; height: 44px; box-sizing: border-box; padding: 0 12px; gap: 8px; white-space: nowrap; overflow: hidden; font-size: 14px; font-weight: 600; }
    #topbar .lvl-pill { display: none; }
    #result-card { max-height: calc(100dvh - 24px); overflow-y: auto; box-sizing: border-box; max-width: calc(100vw - 24px); }
    #recipe::before, #panel h3, #ph-label { display: none; }
    #recipe { top: auto; bottom: calc(132px + env(safe-area-inset-bottom, 0px)); left: 8px; width: min(320px, calc(100vw - 16px)); z-index: 12; font-size: 14px; }
    #recipe:not(.mo) { width: auto; }
    #recipe:not(.mo) #recipe-body { display: none; }
    #recipe.mo #recipe-body { max-height: calc(100dvh - 330px); overflow-y: auto; }
    #recipe-head { padding: 11px 14px; cursor: pointer; }
    #recipe-body [style] { font-size: 13.5px !important; }
    #panel { top: 60px; left: 8px; right: 8px; width: auto; padding: 8px 12px; display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; }
    #ph-display { font-size: 30px; margin: 0; line-height: 1; }
    #ph-display::before { content: 'pH '; font-size: 14px; color: #64748b; }
    #volume-display { margin: 0; font-size: 14px; text-align: right; grid-column: 2; grid-row: 1; }
    #curve-canvas { grid-column: 1 / -1; height: 84px; margin: 6px 0; }
    #endpoint-indicator { grid-column: 1 / -1; margin: 0; padding: 5px 8px; font-size: 13px; }
    #drip-control { left: 8px; right: 8px; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); transform: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px; }
    #drip-control button { min-height: 48px; padding: 6px 8px; font-size: 14px; }
    #drip-control .drip-btn { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  }
  @media (max-height: 500px) and (max-width: 1000px) {
    #panel { left: auto; width: 260px; top: 60px; }
    #recipe { bottom: calc(76px + env(safe-area-inset-bottom, 0px)); }
    #recipe.mo #recipe-body { max-height: 130px; }
    #drip-control { grid-template-columns: repeat(4, 1fr); right: 284px; }
    #drip-control button { font-size: 12.5px; }
  }
`;

// Body markup copied verbatim from the original <body>; every id/class kept so
// the legacy engine's querySelector/getElementById calls hit. Only the two
// root-relative navigation hrefs were made absolute (they used to resolve from
// the site root; under the /L2-1-titration/ route a bare "index.html" would
// resolve wrong).
const SKELETON = `
<a class="back" href="/">← Trang chủ</a>

<div id="topbar">
  <span class="pill">L2.1</span>
  <span>Chuẩn độ acid–base</span>
  <span class="lvl-pill">Năm 2 · Hoá phân tích</span>
</div>

<!-- Instruction clipboard -->
<div id="recipe">
  <div id="recipe-head">📋 Bài thí nghiệm</div>
  <div id="recipe-body">
    <div><b>Mục tiêu:</b> Xác định nồng độ HCl bằng dung dịch NaOH 0.100 M chuẩn (phenolphthalein làm chỉ thị).</div>

    <div class="lbl">Dụng cụ</div>
    <ul>
      <li><span>Buret 50 mL</span><span>NaOH 0.100 M</span></li>
      <li><span>Bình tam giác</span><span>HCl + chỉ thị</span></li>
      <li><span>Máy khuấy từ</span><span>—</span></li>
    </ul>

    <div class="lbl">Hoá chất</div>
    <ul>
      <li><span>HCl</span><span id="rcp-vol-hcl">25.0 mL</span></li>
      <li><span>Phenolphthalein</span><span>2 giọt</span></li>
      <li><span>NaOH chuẩn</span><span>0.100 M</span></li>
    </ul>

    <div class="lbl">Công thức tính</div>
    <div class="formula">
      C<sub>HCl</sub> × V<sub>HCl</sub> = C<sub>NaOH</sub> × V<sub>NaOH</sub><br>
      → C<sub>HCl</sub> = (V<sub>NaOH</sub> × 0.100) / 25.0
    </div>

    <div class="lbl">Quy trình</div>
    <div style="font-size:11.5px">
      1. Quan sát màu hồng nhạt đầu tiên xuất hiện<br>
      2. Mở buret CHẬM khi gần điểm tương đương<br>
      3. Khi giữ được màu hồng bền 30s → ghi V<sub>NaOH</sub><br>
      4. Bấm <b>"Hoàn thành"</b> để chấm điểm
    </div>
  </div>
</div>

<!-- Live measurement panel -->
<div id="panel">
  <h3>📊 Theo dõi trực tiếp</h3>
  <div id="ph-display">1.0</div>
  <div id="ph-label">pH dung dịch trong bình</div>

  <canvas id="curve-canvas" width="280" height="130"></canvas>

  <div id="volume-display">
    NaOH đã thêm: <b id="vol-added">0.0</b> <span class="unit">mL</span>
  </div>

  <div id="endpoint-indicator">⚪ Chưa đến điểm tương đương</div>
</div>

<!-- Drip control -->
<div id="drip-control">
  <button class="drip-btn" id="btn-fast">⚡ Mở van NHANH (giữ)</button>
  <button class="drip-btn" id="btn-slow">💧 Nhỏ giọt CHẬM (giữ)</button>
  <button class="reset" id="btn-reset">↺ Làm lại</button>
  <button class="submit" id="btn-submit">✅ Hoàn thành</button>
</div>

<!-- Result modal -->
<div id="result-modal">
  <div id="result-card">
    <h2 id="r-title">Kết quả chuẩn độ</h2>
    <div class="stars" id="r-stars">⭐⭐⭐</div>
    <div class="score" id="r-score">100/100</div>
    <div id="r-rows" style="margin-top:14px"></div>
    <div class="actions">
      <button class="again" id="r-again">Làm lại</button>
      <button class="home" id="r-home">Về trang chủ</button>
    </div>
  </div>
</div>
`;

export default function L2Titration() {
  const mounted = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode double-invoke duplicating the engine.
    if (mounted.current) return;
    mounted.current = true;

    // OrbitControls của three.js nhập bằng tên trần "three" nên phải có importmap trước khi nạp.
    if (!document.querySelector('script[type="importmap"]')) {
      const im = document.createElement('script');
      im.type = 'importmap';
      im.textContent = JSON.stringify({ imports: { three: '/vendor/three-0.160/build/three.module.js', 'three/addons/': '/vendor/three-0.160/examples/jsm/' } });
      document.head.appendChild(im);
    }

    // The original script is an ES module (uses `import`); load it as such.
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/legacy/L2-1-titration.js';
    document.body.appendChild(script);

    return () => {
      script.remove();
      // Remove the WebGL canvas the engine appended to <body> so navigating
      // away doesn't leave a stray fullscreen canvas behind.
      document.querySelectorAll('body > canvas').forEach((c) => c.remove());
    };
  }, []);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <div dangerouslySetInnerHTML={{ __html: SKELETON }} />
    </>
  );
}
