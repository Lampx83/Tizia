// Ánh sáng trong phòng: mỗi phòng tự chụp ảnh phản chiếu của chính nó, phản chiếu chỉnh theo vị trí trong phòng (sàn bóng soi đúng dải đèn trần),
// và tối dần ở chân tường, góc phòng, gầm máy. Gắn một lần cho mỗi vật liệu, không thêm lượt vẽ khi chạy.
import { THREE, M } from './vat.js?v=3';

/** Hộp phòng đang đứng: [thấp, cao], tâm chụp ảnh phản chiếu, và công tắc. */
export const U = { uThap: { value: new THREE.Vector3() }, uCao: { value: new THREE.Vector3() }, uTam: { value: new THREE.Vector3() }, uHop: { value: 0 } };
const KHAI = `
uniform vec3 uThap, uCao, uTam; uniform float uHop;
vec3 choTheGioi() { return cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz; }
bool trongPhong( vec3 p ) { return uHop > 0.5 && all( greaterThan( p, uThap - 0.08 ) ) && all( lessThan( p, uCao + 0.08 ) ); }
vec3 chinhHop( vec3 d ) { vec3 p = choTheGioi(); if ( ! trongPhong( p ) ) return d; p = clamp( p, uThap + 0.01, uCao - 0.01 ); vec3 s = 1.0 / ( d + vec3( 1e-5 ) * sign( d + 1e-9 ) ), a = ( uCao - p ) * s, b = ( uThap - p ) * s, t = max( a, b ); return p + d * min( min( t.x, t.y ), t.z ) - uTam; }
`;
const KHUAT = `
#include <aomap_fragment>
{ vec3 p = choTheGioi(); if ( trongPhong( p ) ) { vec3 n = inverseTransformDirection( normal, viewMatrix ), a = exp( - max( p - uThap, 0.0 ) * 2.6 ) * ( 0.5 - 0.5 * n ), b = exp( - max( uCao - p, 0.0 ) * 2.6 ) * ( 0.5 + 0.5 * n );
  float k = ( 1.0 - 0.62 * a.x ) * ( 1.0 - 0.62 * b.x ) * ( 1.0 - 0.62 * a.z ) * ( 1.0 - 0.62 * b.z ) * ( 1.0 - 0.8 * a.y ) * ( 1.0 - 0.2 * b.y ); reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= mix( 1.0, k, 0.8 ); } }
`;
function sua(s) {
  Object.assign(s.uniforms, U);
  s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', KHAI + THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = normalize( chinhHop( inverseTransformDirection( reflectVec, viewMatrix ) ) );')).replace('#include <aomap_fragment>', KHUAT);
}
/** Gắn cho mọi vật liệu thường trong một nhánh cảnh. */
export function ganSang(o) { o.traverse((e) => { for (const m of [e.material].flat()) if (m?.isMeshStandardMaterial && m.onBeforeCompile !== sua) { m.onBeforeCompile = sua; m.needsUpdate = true; } }); return o; }

/** Máy chụp: chup(hộp, tâm, trước, sau) trả ảnh phản chiếu đã lọc. */
export function mayChup(R, S, co = 256) {
  const rt = new THREE.WebGLCubeRenderTarget(co, { type: THREE.HalfFloatType, generateMipmaps: false }), cam = new THREE.CubeCamera(0.05, 60, rt), pm = new THREE.PMREMGenerator(R); S.add(cam);
  return { chup(tam) { cam.position.copy(tam); cam.updateMatrixWorld(true); const c = M.den2.color.clone(); M.den2.color.setScalar(5.2); cam.update(R, S); M.den2.color.copy(c); return pm.fromCubemap(rt.texture).texture; }, bo() { rt.dispose(); pm.dispose(); } };
}
/** Đứng trong phòng nào thì dùng hộp và ảnh phản chiếu của phòng đó. */
export function dungPhong(S, mb, tam, anh) { if (!mb) { U.uHop.value = 0; S.environment = anh; return; } const [a, b, c, d, y] = mb; U.uThap.value.set(a, 0, c); U.uCao.value.set(b, y, d); U.uTam.value.copy(tam); U.uHop.value = 1; S.environment = anh; }
