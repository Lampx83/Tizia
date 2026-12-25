"""Vá khe hở giữa cổ và cổ áo của các mẫu người (web-next/public/sim3d/nguoi/*.glb).

Đầu và trang phục lấy từ hai mẫu khác nhau nên đáy cổ không nối tới áo, nhìn xuyên ra sau.
Từ mép hở của đầu, dựng tiếp một mảng da xuống ngực, vai, gáy; bán kính luôn bị chặn bên trong áo.
Màu da lấy đúng màu ở mép cổ. Chạy lại nhiều lần vẫn được: mảng cũ (m_co) thì bỏ qua.
  python3 scripts/va-co-nguoi.py [thư mục ra]
"""
import glob, json, os, struct, sys
import numpy as np

DAY = os.path.join(os.path.dirname(__file__), '../web-next/public/sim3d/nguoi')
KIEU = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
SO = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
VONG = 9


def doc(p):
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
    return json.loads(d[20:20 + n]), bytearray(d[28 + n:28 + n + struct.unpack('<I', d[20 + n:24 + n])[0]])


def ghi(p, j, b):
    while len(b) % 4: b.append(0)
    j['buffers'][0]['byteLength'] = len(b); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(b), 0x004E4942) + bytes(b))


def lay(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = KIEU[a['componentType']]; n = SO[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', 0) or n * k().itemsize
    x = np.stack([np.frombuffer(b, k, n, o + q * s) for q in range(a['count'])]) if s != n * k().itemsize else np.frombuffer(b, k, n * a['count'], o).reshape(-1, n)
    return np.maximum(x / np.iinfo(k).max, -1.0) if a.get('normalized') else x.copy()


def mep(P, T):
    """Các vòng mép hở, mỗi vòng là dãy đỉnh theo thứ tự."""
    _, dau, ma = np.unique(np.round(P * 20000).astype(int), axis=0, return_index=True, return_inverse=True); ma = ma.reshape(-1); M = ma[T]
    canh = {}
    for t, m in zip(T, M):
        if len(set(m)) < 3: continue
        for a in range(3): canh[(m[a], m[(a + 1) % 3])] = (t[a], t[(a + 1) % 3])
    ke = {a: (b, v) for (a, b), v in canh.items() if (b, a) not in canh}; ra = []
    while ke:
        a, (b, v) = ke.popitem(); d = [v[0]]
        while b in ke: b, v = ke.pop(b); d.append(v[0])
        ra.append(d)
    return ra


def ban(goc, huong, A, E1, E2):
    """Khoảng cách tới mặt áo gần nhất trên tia (vô cực nếu lọt ra ngoài)."""
    h = np.cross(huong, E2); a = (E1 * h).sum(1); ok = np.abs(a) > 1e-12; f = np.where(ok, 1 / np.where(ok, a, 1), 0); s = goc - A; u = f * (s * h).sum(1); q = np.cross(s, E1); v = f * (q @ huong); t = f * (E2 * q).sum(1)
    m = ok & (u >= -1e-3) & (v >= -1e-3) & (u + v <= 1.001) & (t > 1e-4); return t[m].min() if m.any() else np.inf


def va(p, ra):
    j, b = doc(p); ten = os.path.basename(p)[:-4]
    if any(x.get('name') == 'm_co' for x in j['nodes']): return print(ten, 'đã vá')
    md = next(m for m in j['meshes'] if m['name'] == 'head')['primitives'][0]; mb = next(m for m in j['meshes'] if m['name'] == 'body')['primitives'][0]
    L = lambda pr, k: lay(j, b, pr['attributes'][k]); P, N, J, W, U = (L(md, k) for k in ('POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', 'TEXCOORD_0')); T = lay(j, b, md['indices']).reshape(-1, 3).astype(int)
    B, BJ, BW = (L(mb, k) for k in ('POSITION', 'JOINTS_0', 'WEIGHTS_0')); BT = lay(j, b, mb['indices']).reshape(-1, 3).astype(int); tran = ten in ('benh-nhan', 'coi-ao'); m = P[:, 1].max() / {'be-trai': 1.434}.get(ten, 1.78)  # đơn vị của tệp cho một mét
    vong = [v for v in mep(P, T) if len(v) > 10]; v = min(vong, key=lambda v: P[v][:, 1].mean() - 0.3 * np.ptp(P[v][:, 0])); v = np.array(v)
    chia = lambda A: np.stack([A * (1 - q / 3) + np.roll(A, -1, 0) * (q / 3) for q in range(3)], 1).reshape(-1, A.shape[1]); Q = chia(P[v]); Nm = chia(N[v]); n = len(Q)  # chia nhỏ mép cho mịn
    tam = np.array([0, 0, (Q[:, 2].max() + Q[:, 2].min()) / 2]); R = Q - tam; r0 = np.hypot(R[:, 0], R[:, 2]); H = np.stack([R[:, 0] / r0, 0 * r0, R[:, 2] / r0], 1)
    truoc = np.clip(H[:, 2], 0, 1) ** 1.5; sau = np.clip(-H[:, 2], 0, 1) ** 1.5; ben = 1 - np.maximum(truoc, sau)
    A = B[BT[:, 0]]; E1 = B[BT[:, 1]] - A; E2 = B[BT[:, 2]] - A; san = Q[:, 1].min()
    # màu: từ mép cổ đi ngược lên phía cằm (soi gương), nên liền màu và không bị sậm ở mép
    ke = {}
    for t in T:
        for a in t: ke.setdefault(int(a), set()).update(int(q) for q in t)
    def leo(i):
        g = {int(i)}
        for _ in range(3): g |= {q for a in g for q in ke[a]}
        return min(g, key=lambda q: ((P[q] - P[i] - [0, 0.035 * m, 0]) ** 2).sum())
    U0 = chia(U[v]); U1 = chia(U[[leo(i) for i in v]])
    lop = []
    for k in range(VONG + 1):
        t = k / VONG; y = Q[:, 1] * (1 - t) + (np.minimum(Q[:, 1], san + 0.05 * m) - m * (0.15 * truoc + 0.05 * ben + 0.1 * sau)) * t
        r = r0 + (0 if tran else m) * (0.055 * truoc + 0.1 * ben + 0.03 * sau) * t ** 1.4; X = Q.copy()
        if k:
            chan = np.array([ban(np.array([0, y[i], tam[2]]), H[i], A, E1, E2) for i in range(n)]); le = (0.02 if tran else 0.009) * m * min(1, k / 2); r = np.minimum(r, chan - le); q = np.stack([np.roll(r, d) for d in range(-4, 5)]); r = np.minimum(r, q.mean(0)); r = np.maximum(r, 0.55 * r0); X = np.stack([H[:, 0] * r, y, tam[2] + H[:, 2] * r], 1)
        lop.append(X)
    X = np.concatenate(lop); F = []
    for k in range(VONG):
        for i in range(n):
            a, c = k * n + i, k * n + (i + 1) % n; F += [[a, a + n, c], [c, a + n, c + n]]
    F = np.array(F)
    if np.sum(np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]) * (X[F].mean(1) - [0, 0, tam[2]]) * [1, 0, 1]) < 0: F = F[:, ::-1]
    G = np.zeros_like(X); c = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); [np.add.at(G, F[:, q], c) for q in range(3)]; G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)
    for k in range(4): s = slice(k * n, k * n + n); G[s] = G[s] * (k / 4) + Nm * (1 - k / 4)
    G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)
    XJ = np.zeros((len(X), 4), np.uint8); XW = np.zeros((len(X), 4), np.uint8)
    for i, x in enumerate(X): # trọng số xương: từ cổ chuyển dần sang của lớp áo gần nhất
        t = min(1, (i // n) / 5); q = v[(i % n) // 3]; e = np.argmin(((B - x) ** 2).sum(1)); d = {}
        for g, w in list(zip(J[q], W[q] * (1 - t))) + list(zip(BJ[e], BW[e] * t)): d[int(g)] = d.get(int(g), 0) + w
        z = sorted(d.items(), key=lambda q: -q[1])[:4]; w = np.array([a for _, a in z]); w = np.round(w / w.sum() * 255).astype(int); w[0] += 255 - w.sum(); XJ[i, :len(z)] = [a for a, _ in z]; XW[i, :len(z)] = w
    def them(a, kieu, loai, chuan=False, dich=34962, **o):
        while len(b) % 4: b.append(0)
        if loai == 'VEC3': a = np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1)
        j['bufferViews'].append({'buffer': 0, 'byteOffset': len(b), 'byteLength': a.nbytes, 'target': dich, **({'byteStride': a.shape[1] * a.itemsize} if dich == 34962 else {})}); b.extend(a.tobytes())
        j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': kieu, 'count': len(a), 'type': loai, **({'normalized': True} if chuan else {}), **o}); return len(j['accessors']) - 1
    Xi = np.round(X * 32767).astype(np.int16)
    at = {'POSITION': them(Xi, 5122, 'VEC3', True, min=Xi.min(0).tolist(), max=Xi.max(0).tolist()), 'NORMAL': them(np.round(G * 127).astype(np.int8), 5120, 'VEC3', True), 'JOINTS_0': them(XJ, 5121, 'VEC4'), 'WEIGHTS_0': them(XW, 5121, 'VEC4', True), 'TEXCOORD_0': them(np.round(np.concatenate([U0 + (U1 - U0) * min(1, k / 4) for k in range(VONG + 1)]) * 65535).astype(np.uint16), 5123, 'VEC2', True)}
    j['materials'][mb['material']]['doubleSided'] = True  # thấy được mặt trong của cổ áo
    vl = json.loads(json.dumps(j['materials'][md['material']])); vl['name'] = 'co'; vl.pop('normalTexture', None); j['materials'].append(vl)
    j['meshes'].append({'name': 'co', 'primitives': [{'attributes': at, 'indices': them(F.reshape(-1, 1).astype(np.uint16), 5123, 'SCALAR', dich=34963), 'material': len(j['materials']) - 1}]})
    dau = next(x for x in j['nodes'] if x.get('name') == 'm_head'); j['nodes'].append({'name': 'm_co', 'mesh': len(j['meshes']) - 1, 'skin': dau['skin']}); j['scenes'][0]['nodes'].append(len(j['nodes']) - 1)
    ghi(os.path.join(ra, os.path.basename(p)), j, b); print(ten, 'vòng', [len(q) for q in vong], 'mép', n, 'y', round(san / m, 3), '+', len(X), 'đỉnh')


ra = sys.argv[1] if len(sys.argv) > 1 else DAY
for p in sorted(glob.glob(DAY + '/*.glb')): va(p, ra)
