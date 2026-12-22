import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { tiziaFetch } from '@/lib/tizia';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';

export const metadata: Metadata = pageMeta({
  title: 'Phòng mô phỏng trường Dược — Toàn bộ công cụ thực hành',
  description:
    'Danh mục đầy đủ các phòng mô phỏng và công cụ của trường Dược trên Tizia: kiểm nghiệm, bào chế, dược lâm sàng, nhà thuốc GPP, vườn dược liệu và trung tâm mô phỏng OSCE.',
  path: '/mo-phong-duoc',
});

// ─────────────────────────────────────────────────────────────────────────
// Hub "Phòng mô phỏng trường Dược" — Server Component (dựng sẵn ở máy chủ để
// máy tìm kiếm đọc được).
//
// Danh mục lấy từ DB (collection 'pharm-sim-index', seed từ
// public/js/scenarios/_data/pharm-sim-index.js) — KHÔNG chép lại vào đây, để
// thêm phòng mới chỉ cần seed lại chứ không phải sửa code.
// ─────────────────────────────────────────────────────────────────────────

type SimItem = {
  id: string; ic: string; name: string; rd: string; href: string;
  b: string; year?: number; tag?: string;
};

// Tên và màu từng toà nhà — nhãn giao diện, khớp space-sets.js.
const BUILDINGS: { id: string; name: string; emoji: string; accent: string; intro: string }[] = [
  { id: 'lab_org', name: 'PTN Hoá hữu cơ', emoji: '🧪', accent: '#22d3ee', intro: 'Phản ứng, chuẩn độ và đọc phổ — nền của kiểm nghiệm định tính.' },
  { id: 'lab_qc', name: 'PTN Kiểm nghiệm', emoji: '⚗️', accent: '#0ea5e9', intro: 'Cân, pha chuẩn, sắc ký, độ hoà tan và kiểm nghiệm thành phẩm.' },
  { id: 'lab_micro', name: 'PTN Vi sinh', emoji: '🦠', accent: '#a855f7', intro: 'Kháng sinh đồ và kỹ thuật vô khuẩn.' },
  { id: 'gmp', name: 'Xưởng Bào chế – GMP', emoji: '🏭', accent: '#14b8a6', intro: 'Pha chế theo công thức, dây chuyền sản xuất và tuổi thọ thuốc.' },
  { id: 'clinpharm', name: 'Dược lý – Lâm sàng', emoji: '💉', accent: '#ec4899', intro: 'Tương tác thuốc, dược động học và theo dõi điều trị.' },
  { id: 'clinic', name: 'BV Thực hành', emoji: '🏥', accent: '#ef4444', intro: 'Tính liều, pha thuốc tiêm và xử trí ca lâm sàng.' },
  { id: 'garden', name: 'Vườn dược liệu', emoji: '🌿', accent: '#22c55e', intro: 'Nhận diện cây thuốc và soi vi học bột dược liệu.' },
  { id: 'gpp', name: 'Nhà thuốc GPP', emoji: '💊', accent: '#16a34a', intro: 'Nghiệp vụ quầy thuốc: sắp xếp, cấp phát, soi đơn, bảo quản.' },
  { id: 'sim', name: 'TT Mô phỏng – OSCE', emoji: '🎭', accent: '#f59e0b', intro: 'Giao tiếp với người bệnh và thi kỹ năng nhiều trạm.' },
];

const TAGS: Record<string, { label: string; cls: string }> = {
  moi: { label: 'Mới', cls: 'bg-primary text-primary-foreground' },
  '3d': { label: '3D', cls: 'bg-info text-info-foreground' },
  vr: { label: 'Thực tế ảo', cls: 'bg-info text-info-foreground' },
  'tinh-toan': { label: 'Tính toán', cls: 'bg-muted text-muted-foreground' },
  'thuc-hanh': { label: 'Thực hành', cls: 'bg-success text-success-foreground' },
};

export default async function MoPhongDuocPage() {
  const res = await tiziaFetch<{ items: SimItem[] }>('/api/content/pharm-sim-index');
  const items = Array.isArray(res.data?.items) ? res.data!.items : [];
  const fresh = items.filter((x) => x.tag === 'moi').length;

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-4 py-6">
      <PageHeader
        icon="🔬"
        title="Phòng mô phỏng trường Dược"
        description={
          items.length
            ? `${items.length} phòng thực hành và công cụ, xếp theo từng toà nhà trong khuôn viên trường. Phần lớn chạy được cả trên điện thoại; phòng nào chấm điểm thì điểm được ghi vào hồ sơ học tập của bạn.`
            : 'Danh mục các phòng thực hành và công cụ của trường Dược.'
        }
        actions={
          <a
            href="/space?b=gpp&domain=pharmacy"
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            Vào khuôn viên trường →
          </a>
        }
      >
        {fresh > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {fresh} phòng mới bổ sung tháng 12/2026
          </span>
        ) : null}
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState
          icon="🧪"
          title="Chưa nạp được danh mục"
          description="Danh mục phòng mô phỏng lấy từ máy chủ nhưng lần này chưa lấy được. Bạn thử tải lại trang, hoặc vào thẳng khuôn viên trường Dược."
          action={<a className="underline" href="/space?b=gpp&domain=pharmacy">Vào khuôn viên trường Dược</a>}
        />
      ) : (
        BUILDINGS.map((b) => {
          const list = items.filter((x) => x.b === b.id);
          if (!list.length) return null;
          return (
            <section key={b.id} className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border pb-2">
                <h2 className="text-lg font-semibold" style={{ color: b.accent }}>
                  <span aria-hidden>{b.emoji}</span> {b.name}
                </h2>
                <p className="text-sm text-muted-foreground">{b.intro}</p>
                <a
                  href={`/space?b=${b.id}&domain=pharmacy`}
                  className="ml-auto whitespace-nowrap text-xs text-muted-foreground underline hover:text-foreground"
                >
                  Mở toà nhà
                </a>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map((x) => {
                  const tag = x.tag ? TAGS[x.tag] : null;
                  return (
                    <li key={x.id}>
                      {/* <a> chứ không phải <Link>: nhiều phòng nạp engine 3D riêng qua importmap */}
                      <a
                        href={x.href}
                        className="flex h-full gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/25"
                      >
                        <span className="text-2xl leading-none" aria-hidden>{x.ic}</span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{x.name}</span>
                            {tag ? (
                              <span className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${tag.cls}`}>{tag.label}</span>
                            ) : null}
                            {x.year ? (
                              <span className="text-2xs text-muted-foreground">Năm {x.year}</span>
                            ) : null}
                          </span>
                          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{x.rd}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Các phòng mô phỏng dựng lại thao tác và cách suy luận của nghề, số liệu do máy sinh theo mô hình toán học.
        Chỉ tiêu chuyên môn trong từng phòng có ghi nguồn ngay trong bài. Đây là công cụ dạy học, không thay thế
        dược điển, tờ hướng dẫn sử dụng và hướng dẫn chuyên môn hiện hành.
      </p>
    </div>
  );
}
