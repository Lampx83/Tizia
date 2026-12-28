/** @type {import('next').NextConfig} */
// Next là CỬA TRƯỚC của Tizia: mọi TRANG đều là route Next (dựng động). Express chỉ còn /api, WebSocket
// và file tĩnh (/js, /models, /img, /vendor…) — xem rewrites() bên dưới.
const BASE_PATH = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const hasBasePath = BASE_PATH.length > 0;
const LEGACY =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:8042' : 'http://localhost:8041');

const nextConfig = {
  output: 'standalone',
  turbopack: { root: import.meta.dirname },
  images: { unoptimized: true },
  ...(hasBasePath && { basePath: BASE_PATH, assetPrefix: BASE_PATH }),
  env: { ...(hasBasePath && { NEXT_PUBLIC_BASE_PATH: BASE_PATH }) },
  // Khớp với header Express (contexts/security) để trang Next-native cũng chống clickjacking và đoán sai kiểu file.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }, {
      // tệp trang trí ngày lễ: lưu đệm một giờ để mỗi lần đổi trang không phải hỏi lại máy chủ
      source: '/:tep(le-hoi|le-hoi-rieng).js',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
    }];
  },
  async redirects() {
    // Không còn trang nào mang đuôi .html. Địa chỉ cũ → địa chỉ sạch (308, giữ query) để link đã gửi vẫn dùng được.
    // Chừa app người dùng tải lên (/portal-apps/u/…), tệp tải về và thư viện: ở đó .html là tệp thật.
    return [
      { source: '/index', destination: '/', permanent: true },
      { source: '/campus-mp', destination: '/the-gioi', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/ugc/index.html', destination: '/ugc', permanent: true },
      { source: '/it-english-reading', destination: '/doc-hieu-tieng-anh', permanent: true },
      // 28/12/2026: đổi tên theo yêu cầu; link cũ đã phát cho sinh viên vẫn phải mở được, giữ cả ?view=map, ?tu=…
      { source: '/tu-thuoc-mo-phong', destination: '/nhathuocthuchanh', permanent: true },
      { source: '/tu-thuoc-mo-phong.html', destination: '/nhathuocthuchanh', permanent: true },
      { source: '/leaderboard', destination: '/bang-phong-than', permanent: true },
      { source: '/campus-proto/campus-3d.html', destination: '/khung/khuon-vien', permanent: true },
      { source: '/campus-proto/b-iso-canvas.html', destination: '/khung/khuon-vien-sua', permanent: true },
      { source: '/:trang((?!portal-apps/|downloads/|uploads/|vendor/|js/|api/|scoreup/|codelab/|smartdoc/|feedback/).+)\\.html', destination: '/:trang', permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // LUÔN đẩy /api sang Express (kể cả khi có page trùng tên).
        { source: '/api/:path*', destination: `${LEGACY}/api/:path*` },
      ],
      // Trình duyệt và iPhone tự hỏi các đường dẫn gốc này dù HTML đã khai icon ở chỗ khác.
      afterFiles: [
        { source: '/favicon.ico', destination: `${LEGACY}/icons/icon-192.png` },
        { source: '/apple-touch-icon:rest(.*).png', destination: `${LEGACY}/icons/apple-touch-icon.png` },
      ],
      // Next không có route/file thì hỏi Express, nhưng CHỈ với tệp (đoạn cuối có dấu chấm) và vài nhánh riêng.
      // Còn lại là địa chỉ sai → trang not-found của Next.
      fallback: [
        ...['portal-apps/u', 'uploads', 'downloads', 'scoreup', 'codelab', 'smartdoc', 'feedback', 'sim'].map((p) => (
          { source: `/${p}/:path*`, destination: `${LEGACY}/${p}/:path*` })),
        // WebSocket (phòng học, đố vui trực tiếp, nhiều người chơi)
        { source: '/:ws(ws(?:-[a-z]+)?)', destination: `${LEGACY}/:ws` },
        { source: '/welcome', destination: `${LEGACY}/welcome` },
        { source: '/:path*/:tep([^/]+\\.[a-zA-Z0-9]+)', destination: `${LEGACY}/:path*/:tep` },
      ],
    };
  },
};

export default nextConfig;
