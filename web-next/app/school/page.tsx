import type { Metadata } from 'next';
import { pageMeta, breadcrumbLd, courseLd } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { redirect } from 'next/navigation';
import { tiziaFetch } from '@/lib/tizia';
import {
  canEnterDomain,
  domainMeta,
  getRequiredPlan,
  isDomainOpen,
  type SchoolUser,
} from './domains';
import CampusFrame from './CampusFrame';

// ── Shape API (đã verify với backend) ──
// GET /api/auth/me → { user: {...} }  (server/contexts/identity/auth.js:518)
type Me = SchoolUser & {
  id: number;
  display_name: string;
  role: string;
  enrolled_domain?: string | null;
};
type MeRes = { user: Me | null };

type SearchParams = Promise<{ domain?: string | string[] }>;

function pickDomain(sp: { domain?: string | string[] }): string {
  const raw = Array.isArray(sp.domain) ? sp.domain[0] : sp.domain;
  return raw || 'pharmacy';
}

// <title>/description động theo domain (SEO). Trang gốc đổi document.title theo
// tên+icon trường (public/school.html:121,198).
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const dom = pickDomain(sp);
  const meta = domainMeta(dom);
  // Trước đây title tự nối "· Tizia" trong khi template ở layout cũng nối →
  // ra "… · Tizia · Tizia". Nay để template lo phần thương hiệu.
  // canonical giữ nguyên ?domain= vì mỗi trường là một trang nội dung khác nhau.
  return pageMeta({
    title: `${meta.icon} ${meta.name} — Khuôn viên ảo và lộ trình học`,
    description: `${meta.name} trên Tizia: khuôn viên 3D, các phòng học và phòng thí nghiệm ảo, lộ trình môn học theo chương trình chuẩn. Học bằng mô phỏng 2D · 3D · VR.`,
    path: `/school?domain=${dom}`,
  });
}

export default async function School({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const dom = pickDomain(sp);

  // Trường đang khoá / không tồn tại → quay về trang chọn trường (public/school.html:154).
  if (!isDomainOpen(dom)) redirect('/');

  const res = await tiziaFetch<MeRes>('/api/auth/me');
  const me: Me | null = res.ok && res.data ? res.data.user : null;

  // Gate truy cập theo gói cước (public/school.html:162-172):
  //   • chưa login + trường ≠ mở-cho-khách → redirect login (giữ return URL)
  //   • đã login nhưng gói chưa đủ → redirect /pricing
  if (!canEnterDomain(dom, me)) {
    const ret = encodeURIComponent(`/school?domain=${dom}`);
    if (!me) {
      redirect(`/login?return=${ret}`);
    } else {
      const required = getRequiredPlan(dom);
      redirect(
        `/pricing?want=${encodeURIComponent(required)}&domain=${encodeURIComponent(dom)}&return=${ret}`,
      );
    }
  }

  const meta = domainMeta(dom);
  const isAdmin = me?.role === 'admin';

  return (
    <div className="relative -mx-4 -my-6 h-[calc(100dvh-57px)] min-h-[420px] sm:-mx-6">
      {/* Dữ liệu có cấu trúc: đường dẫn Trang chủ › Trường ảo › <tên trường> và
          mô tả trường như một khoá học → Google hiện breadcrumb + rich result. */}
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Trang chủ', path: '/' },
            { name: 'Trường ảo', path: '/school' },
            { name: meta.name, path: `/school?domain=${dom}` },
          ]),
          courseLd({
            name: `${meta.name} — Tizia`,
            description: `Lộ trình học tại ${meta.name} trên Tizia: khuôn viên ảo 3D, phòng học và phòng thí nghiệm mô phỏng, bài học và bài kiểm tra theo chương trình chuẩn.`,
            path: `/school?domain=${dom}`,
          }),
        ]}
      />

      {/* Khuôn viên là toàn bộ trang; bấm toà nhà là vào thẳng phòng bên trong. */}
      <CampusFrame domain={dom} />
      <h1
        id="campus-title"
        className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-5 py-2 text-[17px] font-bold text-[#16303b] shadow-lg"
      >
        {meta.icon} {meta.name}
      </h1>

      {/* Admin → nút "✏️ Sửa campus" góc trên-phải BÊN TRONG khung campus. */}
        {isAdmin && (
          <a
            href={`/admin/campus-editor.html?domain=${encodeURIComponent(dom)}`}
            title={`Mở Campus Editor cho trường "${dom}"`}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              zIndex: 50,
              padding: '8px 16px',
              borderRadius: 22,
              fontSize: 13,
              fontWeight: 800,
              background: '#0f172a',
              color: '#fff',
              textDecoration: 'none',
              boxShadow: '0 6px 18px rgba(0,0,0,.4)',
              border: '1px solid rgba(255,255,255,.15)',
            }}
          >
            ✏️ Sửa khuôn viên
          </a>
        )}
    </div>
  );
}
