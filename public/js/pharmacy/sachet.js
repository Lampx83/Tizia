// Gói thuốc (sachet) dạng túi màng nhôm ép nhiệt, dựng theo ảnh mẫu của giảng viên (#264, 21/12 và 25/12/2026).
// Túi chữ nhật đúng tỷ lệ ảnh mẫu, phồng nhẹ ở giữa, các mép ép dẹt, màng nhôm cán mờ trắng.
// Nhãn hai mặt vẽ ở nhan-mau.js; số lô, NSX, HD, SĐK lấy từ danh mục thuốc.
import * as THREE from 'three';
import { mauCua, veGoiMau } from './nhan-mau.js?v=ph1230';

const goiCua = (d) => mauCua(d)?.goi || null;
export function hasSachetDesign(drug) { return !!goiCua(drug); }

// Ảnh từng mặt giữ lại theo thuốc; mỗi mesh tạo CanvasTexture riêng nên xoá mesh không làm hỏng mesh khác.
const _canvasCache = new Map();
function faceCanvas(drug, meta, side) {
  const key = `${drug.id}:${side}:${drug.lot || ''}:${drug.expDate || ''}`;
  if (!_canvasCache.has(key)) _canvasCache.set(key, veGoiMau(drug, meta, side === 'back' ? 'sau' : 'truoc'));
  return _canvasCache.get(key);
}
function faceTexture(drug, meta, side) {
  const tex = new THREE.CanvasTexture(faceCanvas(drug, meta, side));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Mặt túi phồng: lưới phẳng, đẩy z theo "gối" bên trong phần mép ép (mép giữ phẳng).
function pillowGeometry(w, h, seal, bulge) {
  const geo = new THREE.PlaneGeometry(w, h, 28, 36);
  const p = geo.attributes.position;
  const ax = w / 2 - seal, ay = h / 2 - seal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    let z = 0;
    if (Math.abs(x) < ax && Math.abs(y) < ay) {
      const fx = 1 - Math.pow(Math.abs(x) / ax, 4), fy = 1 - Math.pow(Math.abs(y) / ay, 4);
      z = bulge * Math.sqrt(fx * fy);
    }
    p.setZ(i, z + 0.0004);
  }
  geo.computeVertexNormals();
  return geo;
}

// Dựng gói: nằm phẳng trên mặt XZ, mặt trước hướng +Y, đầu nhãn quay về −Z (khớp gói cũ ở simulation.js).
// width = chiều rộng túi (m); chiều cao suy ra từ tỷ lệ ảnh mẫu.
export function buildSachet({ drug, meta, width }) {
  const w = width, h = width / goiCua(drug).tyLe;
  const seal = Math.min(w, h) * 0.045, bulge = Math.min(w, h) * 0.05;
  const foil = { roughness: 0.55, metalness: 0.12 };
  const inner = new THREE.Group();
  const front = new THREE.Mesh(pillowGeometry(w, h, seal, bulge),
    new THREE.MeshStandardMaterial({ map: faceTexture(drug, meta, 'front'), ...foil }));
  const backGeo = pillowGeometry(w, h, seal, bulge); backGeo.rotateY(Math.PI);
  const back = new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial({ map: faceTexture(drug, meta, 'back'), ...foil }));
  inner.add(front, back);
  inner.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(inner);
  g.userData.isSachetModel = true;
  return g;
}

// Xem nhanh texture 1 mặt (dùng khi chỉnh bố cục nhãn).
export function sachetFaceCanvas(drug, meta, side = 'front') { return hasSachetDesign(drug) ? faceCanvas(drug, meta, side) : null; }
export function sachetAspect(drug) { return goiCua(drug)?.tyLe || null; }
