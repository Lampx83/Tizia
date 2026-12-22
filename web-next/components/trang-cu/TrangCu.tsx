import './trang-cu.css';
import ChayScript, { type Script } from './ChayScript';

type Props = {
  /** Đường dẫn sạch của trang, vd "/gpp". */
  ma: string;
  /** Tiêu đề H1 cho trình đọc màn hình và máy tìm kiếm, dùng khi thân trang không có H1. */
  tieuDe?: string;
  /** Phần thân trang. */
  html: string;
  /** Script chạy lần lượt sau khi trang đã sẵn sàng. */
  scripts: Script[];
  /** Tràn kín màn hình: ẩn thanh đầu trang chung của Tizia. */
  tran?: boolean;
  importmap?: Record<string, string>;
  /** Đoạn script nhỏ phải chạy trước lần vẽ đầu tiên (chọn màn, đặt class cho body). */
  truoc?: string;
  /** CSS đặt trên máy chủ Express (dùng chung với các script của nó). */
  css?: string[];
};

/**
 * Khung cho các trang viết bằng JavaScript thuần: máy chủ Next dựng sẵn nội dung và metadata,
 * trình duyệt chạy script của trang sau khi React gắn xong nên hai bên không giẫm chân nhau.
 * Vào bằng chuyển trang trong ứng dụng (không tải lại) thì ChayScript tự tải lại một lần, vì importmap
 * và module chỉ chạy đúng khi trang được tải mới.
 */
export default function TrangCu({ ma, tieuDe, html, scripts, tran, importmap, truoc, css }: Props) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `window.__trangCu=${JSON.stringify(ma)};${truoc ?? ''}` }} />
      {importmap && <script type="importmap" dangerouslySetInnerHTML={{ __html: JSON.stringify({ imports: importmap }) }} />}
      {css?.map((h) => <link key={h} rel="stylesheet" href={h} />)}
      {tieuDe ? <h1 className="sr-only">{tieuDe}</h1> : null}
      <div className="trang-cu" data-tran={tran ? '' : undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
      <ChayScript ma={ma} scripts={scripts} />
    </>
  );
}

/** three.js dùng chung cho các cảnh 3D. */
export const THREE_MAP = {
  three: '/vendor/three-0.160/build/three.module.js',
  'three/addons/': '/vendor/three-0.160/examples/jsm/',
};
