import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { tiziaFetch } from '@/lib/tizia';
import styles from './index.module.css';
import DaoTruong from './DaoTruong';
import HeroTutorButton from './HeroTutorButton';

// Trang chủ. absoluteTitle vì tiêu đề đã tự chứa thương hiệu — để template nối
// thêm "· Tizia" sẽ thành "Tizia … · Tizia". canonical LUÔN là "/" (route /index
// đã 301 về "/", xem next.config.mjs) để Google chỉ thấy một trang chủ duy nhất.
export const metadata: Metadata = pageMeta({
  absoluteTitle: 'Tizia — Vũ trụ giáo dục ảo 3D · VR · AI cho học sinh Việt Nam',
  title: 'Trang chủ',
  description:
    'Tizia (The Intelligent Zone for Interactive Academy) — vũ trụ giáo dục ảo do AI điều hành: trường Dược, CNTT, Kinh tế và phổ thông theo GDPT 2018, học bằng mô phỏng 2D · 3D · VR · Metaverse, có gia sư AI và bảng xếp hạng.',
  path: '/',
  keywords: [
    'học trực tuyến', 'giáo dục ảo', 'GDPT 2018', 'luyện thi',
    'mô phỏng 3D', 'VR giáo dục', 'gia sư AI', 'Tizia',
  ],
});

// ───────────────────────── Types (mirror API thật) ─────────────────────────
type Me = {
  id: number;
  username?: string;
  display_name: string;
  role: string;
  plan?: string;
  plan_expires_at?: number | null;
  enrolled_domain?: string | null;
  granted_domains?: string[];
};

type Rank = { name: string; icon: string; color: string; levels_to_next: number; next: { name: string; icon: string } | null };
type Quest = { kind: string; label: string; progress: number; target: number };
type Dashboard = {
  ok: boolean;
  personal: { level: number; xp_into_level: number; xp_span: number; xp_pct: number; rank: Rank; title: string };
  engagement: { streak: number; quests: Quest[]; quests_done: number; quests_total: number } | null;
  league: { tier: { icon: string; label: string }; my_rank: number | null } | null;
  wallet: { coins: number; achievements: number };
  skills: { earned: number };
  recommendation: { action: string; subject_name: string; emoji: string; reason: string; url: string } | null;
};

// Trường chưa mở: chỉ nêu tên. Tám trường đang mở là tám hòn đảo trong /campus-proto/dao-truong.html.
const SAP_MO = [
  'Kinh tế', 'Kinh doanh', 'Tài chính – Ngân hàng', 'Y', 'Điều dưỡng', 'Luật', 'Sư phạm', 'Kỹ thuật – Công nghệ', 'Kiến trúc – Xây dựng', 'Nông nghiệp', 'Du lịch – Khách sạn', 'Mỹ thuật – Thiết kế', 'Báo chí – Truyền thông', 'Khoa học Xã hội & Nhân văn', 'Khoa học Tự nhiên', 'Logistics – Chuỗi cung ứng', 'Quản trị Nhà nước',
];

// Phòng vào thử ngay: ảnh thật chụp từ chính phòng đó (/sim-thumb/<mã>.jpg).
const PHONG: { href: string; ten: string; anh: string; to?: boolean }[] = [
  { href: '/phan-tich-hoa', ten: 'Phân tích hoa', anh: 'phan-tich-hoa', to: true },
  { href: '/thi-nghiem/te-bao', ten: 'Tế bào', anh: 'te-bao' },
  { href: '/thi-nghiem/nong-trai', ten: 'Nông trại đếm số', anh: 'nong-trai' },
  { href: '/thi-nghiem/lai-xe', ten: 'Tập lái trong sa hình', anh: 'lai-xe' },
  { href: '/thi-nghiem/quang-dien', ten: 'Quang điện', anh: 'quang-dien' },
  { href: '/nha-thuoc-3d?sandbox=1&xem=1', ten: 'Nhà thuốc 3D', anh: 'nha-thuoc-3d', to: true },
  { href: '/thi-nghiem/do-vat', ten: 'Từ vựng trong căn phòng', anh: 'do-vat' },
  { href: '/thi-nghiem/adn', ten: 'Phân tử ADN', anh: 'adn' },
  { href: '/thi-nghiem/he-mat-troi', ten: 'Hệ Mặt Trời', anh: 'he-mat-troi' },
  { href: '/thi-nghiem/goi-tin', ten: 'Gói tin trong mạng', anh: 'goi-tin' },
];

// Công cụ khác: để gọn trong một mục mở ra, không chiếm chỗ của hình.
const CONG_CU: [string, string][] = [
  ['/assets', 'Thư viện Asset 3D'], ['/cast', 'Cast trình chiếu'], ['/patient-sim', 'Mô phỏng bệnh nhân VN'],
  ['/history-vn', 'Gặp danh nhân VN'], ['/negotiation', 'Đàm phán Game Theory'], ['/teacher-live', 'GV điều khiển live'],
  ['/pdf-tutor', 'Học SGK bằng AI'], ['/lesson-builder', 'Soạn bài no-code'], ['/marketplace', 'Chợ bài giảng'],
  ['/voice-demo', 'Spatial VoIP'], ['/math-fun', 'Toán vui (lớp 2 & 6)'], ['/nang-luc', 'Năng lực của em'],
  ['/cay-tri-thuc', 'Cây Tri Thức'], ['/bao-so-hoc', 'Bão Số Học'], ['/ban-do-vn', 'Bản đồ Tri thức VN'],
  ['/lab-hoa-ao', 'Lab Hoá Học Ảo'], ['/do-chu-ghep-van', 'Đố Chữ Ghép Vần'], ['/pet-tri-thuc', 'Pet Tri Thức'],
  ['/bang-phong-than', 'Bảng Phong Thần'], ['/pixel-art-studio', 'Pixel Art Studio'], ['/code-quest', 'Code Quest (kéo thả)'],
];

const KIND_ICO: Record<string, string> = { lesson: '📘', quiz: '❓', minigame: '🎮', code: '💻' };
const KIND_HREF: Record<string, string> = { lesson: '/space', quiz: '/space', minigame: '/space#mini-games', code: '/lap-trinh-game' };

// ───────────────────────── Page ─────────────────────────
export default async function IndexPage() {
  const [meRes, dashRes] = await Promise.all([
    tiziaFetch<{ user: Me | null }>('/api/auth/me'),
    tiziaFetch<Dashboard>('/api/dashboard/me'),
  ]);
  const me = meRes.data?.user ?? null;
  const dash = dashRes.ok && dashRes.data?.ok ? dashRes.data : null;
  const streak = dash?.engagement?.streak || 0;
  const quests = dash?.engagement?.quests ?? [];
  const goiY = dash?.recommendation;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <DaoTruong my={me?.enrolled_domain ?? null} />
        <div className={styles.dau}>
          <div>
            <h1>{me ? <>Chào {me.display_name}</> : <>Học trong thế giới 3D</>}</h1>
            {dash ? (
              <p className={styles.hud}>
                <a href="/dashboard" title={dash.personal.rank.name}>{dash.personal.rank.icon} Cấp {dash.personal.level}<i style={{ width: `${dash.personal.xp_pct}%` }} /></a>
                {streak > 0 && <span title="Chuỗi ngày học liên tục">🔥 {streak} ngày</span>}
                <span title="Coin tích luỹ">🪙 {dash.wallet.coins}</span>
                {quests.length > 0 && <a href="#nhiem-vu">🎯 Nhiệm vụ {dash.engagement?.quests_done || 0}/{dash.engagement?.quests_total || quests.length}</a>}
              </p>
            ) : (
              <p>Chọn một hòn đảo để vào trường.</p>
            )}
          </div>
          <div className={styles.nut}>
            {goiY
              ? <a className={styles.nutChinh} href={goiY.url}>{goiY.emoji} Học tiếp {goiY.subject_name}</a>
              : <a className={styles.nutChinh} href="#vao-thu">Vào thử một phòng</a>}
            <HeroTutorButton />
          </div>
        </div>
      </section>

      {quests.length > 0 && (
        <section id="nhiem-vu" className={styles.nhiemVu} aria-label="Nhiệm vụ hôm nay">
          {quests.map((q, i) => {
            const xong = q.progress >= q.target;
            return (
              <a key={i} href={KIND_HREF[q.kind] || '/space'}>
                <span>{xong ? '✅' : KIND_ICO[q.kind] || '⭐'}</span>
                <b>{q.label}</b>
                <em>{q.progress}/{q.target}</em>
                <i style={{ width: `${Math.min(100, Math.round((q.progress / q.target) * 100))}%` }} />
              </a>
            );
          })}
        </section>
      )}

      <section id="vao-thu" className={styles.phong}>
        <h2>Vào thử ngay</h2>
        <div className={styles.tranh}>
          {PHONG.map((p) => (
            <a key={p.anh} href={p.href} className={p.to ? styles.to : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/sim-thumb/${p.anh}${p.to ? '@2x' : ''}.jpg`} alt="" loading="lazy" width={512} height={320} />
              <span>{p.ten}</span>
            </a>
          ))}
        </div>
        <div className={styles.them}>
          <a href="/kham-pha">Xem tất cả tính năng</a>
          <details>
            <summary>Công cụ khác ({CONG_CU.length})</summary>
            <span className={styles.congCu}>{CONG_CU.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</span>
          </details>
          <details>
            <summary>Trường sắp mở ({SAP_MO.length})</summary>
            <span>{SAP_MO.join(', ')}</span>
          </details>
        </div>
      </section>
    </div>
  );
}
