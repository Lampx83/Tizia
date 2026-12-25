// DATA seed source — 28 cây của Vườn dược liệu 3D (/herb-garden-3d).
// Collection DB: pharm-vuon-duoc-lieu
//
// Tên, họ, bộ phận dùng của 24 loài lấy từ bộ mẫu Phân tích hoa để hai phòng luôn khớp.
//   khu        khu trồng theo điều kiện sống (mục _khu)
//   noiSong    nơi sống, ánh sáng, đất
//   cao        chiều cao ngoài đời (cây leo: chiều dài dây), theo nguồn ở `nguon`; không có nguồn thì bỏ trống
//   congDung   chỉ ghi cho sáu cây đã có sẵn từ bản vườn trước
// Mô hình từng cây: web-next/public/sim3d/vuon-cay.js. Vị trí trồng: web-next/public/legacy/herb-garden-3d.js.

import { PHARM_PHAN_TICH_HOA } from './pharm-phan-tich-hoa.js';

const NC = (p) => `https://plants.ces.ncsu.edu/plants/${p}/`;
const TF = (p) => `https://temperate.theferns.info/plant/${p}`;
const TR = (p) => `https://tropical.theferns.info/viewtropical.php?id=${p}`;

/** Các khu trong vườn, xếp theo thứ tự trong danh sách chọn cây. */
export const KHU = [
  { id: 'nang', ten: 'Luống nắng, thoát nước' },
  { id: 'cat', ten: 'Đất cát khô, nắng' },
  { id: 'nuoc', ten: 'Ao và bờ ao ẩm' },
  { id: 'ram', ten: 'Bóng râm, đất mùn ẩm' },
  { id: 'gian', ten: 'Giàn cây leo' },
  { id: 'go', ten: 'Cây gỗ, cây bụi' },
];

const CAY = [
  ['tieu-hoi', 'nang', '1,2–1,8 m', 'Nơi nhiều nắng, đất thoát nước.', NC('foeniculum-vulgare')],
  ['ca-doc-duoc', 'nang', '1–1,2 m', 'Nơi nhiều nắng, đất thoát nước.', NC('datura-metel')],
  ['bach-hop', 'nang', 'khoảng 1,2 m', 'Đất thoát nước tốt, giàu mùn.', 'https://www.rhs.org.uk/plants/10155/lilium-brownii-ixb-c-a/details'],
  ['ich-mau', 'nang', '30–120 cm', 'Nơi nhiều nắng, đất thoát nước.', TF('Leonurus+japonicus')],
  ['lay-on', 'nang', '30–180 cm', 'Nơi nhiều nắng, đất màu thoát nước, không để khô hạn.', NC('gladiolus')],
  ['cai-canh', 'nang', 'tới 1,6 m khi ra hoa', 'Nơi nhiều nắng, đất màu mỡ, giữ ẩm mà thoát nước.', TF('Brassica+juncea')],
  ['dai-mach', 'nang', 'tới 1 m', 'Nơi nhiều nắng, đất nhẹ.', TF('Hordeum+vulgare')],
  ['cuc-hoa-vang', 'nang', '25–100 cm', 'Nơi nhiều nắng, đất thoát nước.', 'https://www.rhs.org.uk/plants/157673/chrysanthemum-indicum/details'],
  ['cam-thao', 'cat', '30–70 cm', 'Đất cát khô, bờ sông khô, nhiều nắng.', TF('Glycyrrhiza+uralensis')],
  ['dua-can', 'cat', '15–46 cm', 'Nơi nhiều nắng, chịu được khô hạn.', NC('catharanthus-roseus')],
  ['sen', 'nuoc', '0,9–1,8 m trên mặt nước', 'Thân rễ nằm trong bùn, lá và hoa vươn khỏi mặt nước; ưa nắng.', NC('nelumbo-nucifera')],
  ['diep-ca', 'nuoc', '30–60 cm', 'Ven suối, đồng cỏ ẩm, đất luôn ướt.', TF('Houttuynia+cordata')],
  ['bac-ha', 'nuoc', '', 'Đất ẩm, gần nước.', ''],
  ['gung', 'ram', '60–120 cm', 'Bóng bán phần, đất ẩm giàu mùn.', NC('zingiber-officinale')],
  ['rieng', 'ram', '', 'Bóng nhẹ, đất ẩm thoát nước.', ''],
  ['nhan-sam', 'ram', '45–60 cm', 'Dưới tán rừng; khi trồng phải che 70–80% ánh nắng.', 'https://www.ontario.ca/page/ginseng-production-ontario'],
  ['ban-ha-nam', 'ram', 'khoảng 45 cm', 'Rừng thứ sinh, bụi rậm, ven đường; ưa đất ẩm, bóng bán phần.', 'https://www.nparks.gov.sg/florafaunaweb/flora/8/3/8385'],
  ['ca-phe', 'ram', '1,8–4,6 m', 'Bóng lốm đốm dưới tán cây lớn, đất ẩm.', NC('coffea-arabica')],
  ['dau-van-trang', 'gian', '3–7,6 m', 'Dây leo quấn, ưa nắng.', NC('lablab-purpureus')],
  ['muop-dang', 'gian', '3,7–6,1 m', 'Dây leo bằng tua cuốn, ưa nắng.', NC('momordica-charantia')],
  ['ha-thu-o', 'gian', '', 'Dây leo quấn, rễ củ nằm dưới đất.', ''],
  ['cu-mai', 'gian', '', 'Dây leo quấn, rễ củ ăn sâu thẳng xuống đất; đất tơi xốp, thoát nước.', ''],
  ['cau', 'go', 'khoảng 15 m, có thể tới 30 m', 'Đất ẩm thoát nước, mưa nhiều; không chịu được khô hạn.', TR('Areca+catechu')],
  ['buoi', 'go', '5–10 m', 'Nơi nhiều nắng, đất sâu, giữ ẩm mà thoát nước.', TR('Citrus+maxima')],
  ['dao', 'go', '4,6–7,6 m', 'Nơi nhiều nắng, đất thoát nước.', NC('prunus-persica')],
  ['dau-tam', 'go', '9–18 m', 'Nơi nhiều nắng, chịu được nhiều loại đất.', NC('morus-alba')],
  ['dam-but', 'go', '1,2–3 m', 'Nơi nhiều nắng, đất ẩm thoát nước.', NC('hibiscus-rosa-sinensis')],
  ['long-nao', 'go', '10–15 m, có thể tới 40 m', 'Nơi nhiều nắng, đất cát màu mỡ, không chịu úng.', TF('Cinnamomum+camphora')],
];

const CONG_DUNG = {
  gung: 'Ấm bụng, chống nôn', 'bac-ha': 'Giải cảm, sát khuẩn họng', 'cam-thao': 'Giảm ho, điều vị, giải độc',
  'nhan-sam': 'Bồi bổ khí', 'cuc-hoa-vang': 'Mát gan, sáng mắt', 'diep-ca': 'Kháng khuẩn, lợi tiểu',
};

// Bốn cây chưa có trong phòng Phân tích hoa
const THEM = {
  gung: { ten: 'Gừng', la: 'Zingiber officinale Roscoe', ho: 'Zingiberaceae', hoVi: 'họ Gừng', boPhanDung: 'Thân rễ' },
  'bac-ha': { ten: 'Bạc hà', la: 'Mentha arvensis L.', ho: 'Lamiaceae', hoVi: 'họ Bạc hà', boPhanDung: 'Lá' },
  'cam-thao': { ten: 'Cam thảo bắc', la: 'Glycyrrhiza uralensis Fisch.', ho: 'Fabaceae', hoVi: 'họ Đậu', boPhanDung: 'Rễ' },
  'diep-ca': { ten: 'Diếp cá', la: 'Houttuynia cordata Thunb.', ho: 'Saururaceae', hoVi: 'họ Lá giấp', boPhanDung: 'Lá' },
};
const HOA = Object.fromEntries(PHARM_PHAN_TICH_HOA.map((x) => [x.id, x]));

export const PHARM_VUON_DUOC_LIEU = [
  ...CAY.map(([id, khu, cao, noiSong, nguon]) => {
    const s = THEM[id] || HOA[id];
    if (!s) throw new Error(`Vườn dược liệu: thiếu tên cây ${id}`);
    return { id, ten: s.ten, la: s.la, ho: s.ho, hoVi: s.hoVi, boPhanDung: s.boPhanDung.startsWith('chưa') ? '' : s.boPhanDung, congDung: CONG_DUNG[id] || '', khu, noiSong, cao, nguon, phanTichHoa: !THEM[id] };
  }),
  { id: '_khu', ds: KHU },
];
