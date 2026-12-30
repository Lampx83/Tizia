// Dùng chung cho các phòng 3D khi mở trên điện thoại.
export const CAM_UNG = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

// Màn cầm dọc: mở rộng góc nhìn đứng để bề ngang của cảnh không bị cắt như khi nhìn qua khe hẹp.
// goc: góc nhìn đứng lúc màn ngang (độ); rong: tỉ lệ ngang/đứng mà cảnh bày cho vừa; toiDa: giới hạn để hình không méo;
// nang: đưa cảnh lên trên chừng này phần chiều cao màn (vì các nút nằm ở đáy).
export function gocDoc(camera, goc, { rong = 1.2, toiDa = 72, nang = 0 } = {}) {
  const a = camera.aspect || 1, doc = a < 0.9;
  const t = Math.tan((goc * Math.PI) / 360) * Math.max(1, rong / a);
  camera.fov = Math.max(goc, Math.min(toiDa, (2 * Math.atan(t) * 180) / Math.PI));
  if (doc && nang) camera.setViewOffset(innerWidth, innerHeight, 0, Math.round(nang * innerHeight), innerWidth, innerHeight);
  else if (camera.view) camera.clearViewOffset();
  camera.updateProjectionMatrix();
}

// Bảng thu gọn trên điện thoại: chạm đầu bảng thì mở/đóng (CSS của trang quyết định khi nào thu).
export function gapBang(...cap) {
  for (const [bang, dau] of cap) {
    const b = document.querySelector(bang), d = document.querySelector(dau);
    if (!b || !d) continue;
    d.setAttribute('role', 'button'); d.tabIndex = 0;
    d.addEventListener('click', () => b.classList.toggle('mo'));
  }
}

// Bản nhẹ cho máy cảm ứng, gọi TRƯỚC khi tạo renderer và vật liệu; trả về mật độ điểm ảnh nên dùng.
// Kính kiểu transmission bắt vẽ cả cảnh thêm một lượt mỗi khung hình; trên điện thoại thay bằng kính trong suốt thường.
export function nheMay(THREE, toiDa = 2) {
  const dpr = globalThis.devicePixelRatio || 1;
  if (!CAM_UNG) return Math.min(dpr, toiDa);
  Object.defineProperty(THREE.MeshPhysicalMaterial.prototype, 'transmission', {
    configurable: true,
    get() { return 0; },
    set(v) { if (v > 0.5) { this.transparent = true; if (this.opacity === 1) this.opacity = 0.35; } },
  });
  return Math.min(dpr, 1.5);
}
