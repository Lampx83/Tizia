import type { Metadata, Viewport } from 'next';
import { pageMeta } from '@/lib/seo';
import { tiziaFetch } from '@/lib/tizia';
import TrangCu, { THREE_MAP } from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: 'Nhà thuốc thực hành 3D',
  description: 'Thực hành nghề trong nhà thuốc đạt chuẩn GPP: dự trù, kiểm nhập, sắp xếp tủ thuốc, kiểm kê và xử lý thuốc thu hồi. Kèm hai trò chơi Pharma Crush và Pharma Sort.',
  path: '/nhathuocthuchanh',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Chọn đúng màn trước lần vẽ đầu tiên: ?tu=… → tủ thuốc, ?view=map → sơ đồ, còn lại → mặt tiền.
// cho-3d, cho-mt: máy vẽ được 3D thì giấu ảnh sơ đồ và hình mặt tiền cũ trong lúc chờ cảnh 3D, khỏi hiện hình cũ rồi
// giật sang hình mới. Cảnh 3D hiện xong (hoặc hỏng, hoặc quá 15 giây chưa tải được) thì gỡ.
const TRUOC = `(function(){try{var q=new URLSearchParams(location.search);
if(q.get('dangnhap')==='1')sessionStorage.setItem('tt:forceLogin','1');
document.body.classList.add(q.has('tu')?'view-pharmacy':q.get('view')==='map'?'view-map':'view-facade');
if(window.WebGL2RenderingContext||window.WebGLRenderingContext){var b=document.body.classList;b.add('cho-3d','cho-mt');
setTimeout(function(){if(!window.__map3d)b.remove('cho-3d');if(!window.__mat3d)b.remove('cho-mt');dispatchEvent(new Event('resize'));},15000);}
}catch(e){}})();`;

export default async function Trang() {
  // Số phiên bản các file của trang nằm ở một chỗ (public/js/tu-thuoc/phien-ban.json); máy chủ API cũng đọc file này
  // để nhắc các trang đang mở lâu tự tải lại khi có bản mới.
  const ban = (await tiziaFetch<Record<string, string>>('/js/tu-thuoc/phien-ban.json')).data ?? {};
  const f = (duong: string) => { const v = ban[duong.split('/').pop()!]; return duong + (v ? `?v=${v}` : ''); };
  return (
    <TrangCu
      ma="/nhathuocthuchanh"
      html={HTML}
      tran
      importmap={THREE_MAP}
      truoc={TRUOC}
      css={[
        'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@700;800;900&family=Patrick+Hand&display=swap',
        f('/js/tu-thuoc/style.css'),
      ]}
      scripts={[
        { src: '/api/content/tu-thuoc-catalog/script.js' },
        { src: '/api/content/tu-thuoc-catalog-2/script.js', khi: ['tt:danh-muc', '2'] },
        { src: f('/js/tu-thuoc/app.js') },
        { src: f('/js/tu-thuoc/m45.js') },
        { src: f('/js/tu-thuoc/mat-tien.js'), module: true },
        { src: f('/js/tu-thuoc/map3d.js'), module: true },
        { src: f('/js/tu-thuoc/ngu-canh.js') },
        { src: f('/js/tt-access.js') },
        { src: f('/js/tu-thuoc/quy.js') },
        { src: f('/js/tu-thuoc/ca.js') },
        { src: f('/js/tu-thuoc/gop-y.js') },
        { src: f('/js/tutor-floating.js'), data: { domain: 'pharmacy', context: 'tu-thuoc-mo-phong', label: 'Trợ lý AI' } },
        { src: f('/js/auth-header.js'), module: true },
        { src: f('/js/notifications-bell.js'), module: true },
      ]}
    />
  );
}
