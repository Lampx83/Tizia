import test from 'node:test';
import assert from 'node:assert/strict';

// Bật Google TRƯỚC khi nạp oauth.js (provider được dựng lúc import).
process.env.GOOGLE_CLIENT_ID = 'cid.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'csecret';
process.env.OAUTH_BASE_URL = 'https://tizia.vn';
process.env.NODE_ENV = 'production';

const { attachOAuth } = await import('../../server/contexts/identity/oauth.js');

// ── Hạ tầng giả: router, req/res, DB, fetch (Google) ──
function makeRouter() {
  const routes = {};
  return { routes, get: (p, h) => { routes[p] = h; } };
}
function makeRes() {
  const res = { code: 200, headers: {}, body: null, location: null };
  res.getHeader = (k) => res.headers[k.toLowerCase()];
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.redirect = (u) => { res.location = u; res.code = 302; };
  res.status = (c) => { res.code = c; return res; };
  res.send = (x) => { res.body = x; return res; };
  return res;
}
function cookiesOf(res) {
  const sc = [].concat(res.headers['set-cookie'] || []);
  return Object.fromEntries(sc.map((c) => { const [kv] = c.split(';'); const i = kv.indexOf('='); return [kv.slice(0, i), decodeURIComponent(kv.slice(i + 1))]; }));
}
function makeDb(over = {}) {
  const users = new Map(); const links = []; const sessions = [];
  let seq = 100;
  const db = {
    users, links, sessions, touched: [],
    findUserByOAuth: async (p, s) => { const l = links.find((x) => x.provider === p && x.subject === s); return l ? users.get(l.user_id) : null; },
    linkOAuth: async (l) => { links.push(l); },
    createUser: async (u) => { const id = ++seq; users.set(id, { id, grade: null, major: null, age: null, ...u }); return { id }; },
    updateUserProfile: async (id, p) => { const u = users.get(id); if (p.email) u.email = p.email; if (p.avatar_url) u.avatar_url = p.avatar_url; },
    isUsernameTaken: async (n) => [...users.values()].some((u) => u.username === n),
    createSession: async (s) => { sessions.push(s); return { expires_at: Date.now() + 1000 }; },
    getUserById: async (id) => users.get(id) || null,
    touchLogin: async (id) => { db.touched.push(id); },
    ...over,
  };
  return db;
}
function googleFetch(profile, { tokenOk = true } = {}) {
  const calls = [];
  const f = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('oauth2.googleapis.com/token')) {
      return tokenOk ? { ok: true, json: async () => ({ access_token: 'at' }) } : { ok: false, status: 400, text: async () => 'bad' };
    }
    return { ok: true, json: async () => profile };
  };
  f.calls = calls;
  return f;
}

async function startFlow(router, query = {}) {
  const res = makeRes();
  router.routes['/api/auth/oauth/:provider/start']({ params: { provider: 'google' }, query, headers: {} }, res);
  const url = new URL(res.location);
  return { res, url, cookie: cookiesOf(res).tizia_oauth };
}
async function callback(router, { cookie, state, code = 'abc', error } = {}) {
  const res = makeRes();
  await router.routes['/api/auth/oauth/:provider/callback']({
    params: { provider: 'google' },
    query: { state, code, ...(error ? { error } : {}) },
    headers: { cookie: cookie ? `tizia_oauth=${encodeURIComponent(cookie)}` : '' },
  }, res);
  return res;
}

test('start: chuyển sang Google với client_id, redirect_uri theo OAUTH_BASE_URL, PKCE S256, state', async () => {
  const r = makeRouter(); attachOAuth(r, { deps: makeDb() });
  const { url, res } = await startFlow(r);
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('client_id'), process.env.GOOGLE_CLIENT_ID);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://tizia.vn/api/auth/oauth/google/callback');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.ok(url.searchParams.get('state').length >= 16);
  assert.match(url.searchParams.get('scope'), /openid/);
  const sc = [].concat(res.headers['set-cookie'])[0];
  assert.match(sc, /HttpOnly/); assert.match(sc, /Secure/); assert.match(sc, /SameSite=Lax/);
});

test('người mới: tạo tài khoản + liên kết Google, cấp phiên, vào thẳng trang chủ (không bắt khai thêm vai trò/lớp/ngành)', async () => {
  const db = makeDb(); const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-1', email: 'an.nguyen@gmail.com', email_verified: true, name: 'An Nguyễn', picture: 'https://p/x.png' }) } });
  const { url, cookie } = await startFlow(r);
  const res = await callback(r, { cookie, state: url.searchParams.get('state') });
  assert.equal(res.location, '/');
  assert.equal(db.links.length, 1);
  assert.deepEqual([db.links[0].provider, db.links[0].subject], ['google', 'g-1']);
  const u = [...db.users.values()][0];
  assert.equal(u.username, 'an.nguyen'); assert.equal(u.password_hash, ''); assert.equal(u.role, 'student');
  assert.equal(u.age, null);
  assert.equal(db.sessions.length, 1); assert.equal(db.touched.length, 1);
  assert.ok(cookiesOf(res).tizia_sid, 'phải đặt cookie phiên');
});

test('đăng nhập lại: không tạo trùng, người đã đủ hồ sơ vào thẳng trường phù hợp', async () => {
  const db = makeDb(); db.users.set(7, { id: 7, username: 'lan', display_name: 'Lan', role: 'pupil', age: 9, grade: 4 });
  db.links.push({ user_id: 7, provider: 'google', subject: 'g-7' });
  const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-7', email: 'lan@gmail.com', email_verified: true, name: 'Lan' }) } });
  const { url, cookie } = await startFlow(r);
  const res = await callback(r, { cookie, state: url.searchParams.get('state') });
  assert.equal(res.location, '/school.html?domain=primary');
  assert.equal(db.users.size, 1); assert.equal(db.links.length, 1);
});

test('?return= nội bộ được giữ; return ra ngoài bị bỏ (chống open-redirect)', async () => {
  for (const [ret, want] of [['/on-tap/lop-5', '/on-tap/lop-5'], ['https://evil.example/x', '/school.html?domain=primary'], ['//evil.example', '/school.html?domain=primary']]) {
    const db = makeDb(); db.users.set(7, { id: 7, username: 'lan', display_name: 'Lan', role: 'pupil', age: 9, grade: 4 });
    db.links.push({ user_id: 7, provider: 'google', subject: 'g-7' });
    const r = makeRouter();
    attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-7', email_verified: true, name: 'Lan' }) } });
    const { url, cookie } = await startFlow(r, { return: ret });
    const res = await callback(r, { cookie, state: url.searchParams.get('state') });
    assert.equal(res.location, want, `return=${ret}`);
  }
});

test('CSRF: state sai / thiếu cookie / provider hết hạn đều bị chặn, không tạo tài khoản', async () => {
  const db = makeDb(); const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-9', email_verified: true, name: 'X' }) } });
  const { cookie } = await startFlow(r);
  assert.equal((await callback(r, { cookie, state: 'sai-state' })).location, '/login?err=oauth_expired');
  assert.equal((await callback(r, { cookie: '', state: 'x' })).location, '/login?err=oauth_expired');
  assert.equal(db.users.size, 0); assert.equal(db.sessions.length, 0);
});

test('người dùng bấm Hủy ở Google (access_denied) → về /login, không lỗi, không tạo gì', async () => {
  const db = makeDb(); const r = makeRouter(); attachOAuth(r, { deps: db });
  const { url, cookie } = await startFlow(r);
  const res = await callback(r, { cookie, state: url.searchParams.get('state'), code: '', error: 'access_denied' });
  assert.equal(res.location, '/login'); assert.equal(db.users.size, 0);
});

test('email chưa xác minh thì không lưu vào hồ sơ', async () => {
  const db = makeDb(); const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-2', email: 'nguoikhac@gmail.com', email_verified: false, name: 'Bê' }) } });
  const { url, cookie } = await startFlow(r);
  await callback(r, { cookie, state: url.searchParams.get('state') });
  const u = [...db.users.values()][0];
  assert.equal(u.email, undefined);
  assert.equal(db.links[0].email, null);
  assert.equal(u.username, 'be'); // không lấy local-part email chưa xác minh làm username
});

test('trùng username → thêm hậu tố, không đè tài khoản có sẵn', async () => {
  const db = makeDb(); db.users.set(1, { id: 1, username: 'an.nguyen', role: 'student' });
  const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({ sub: 'g-3', email: 'an.nguyen@gmail.com', email_verified: true, name: 'An' }) } });
  const { url, cookie } = await startFlow(r);
  await callback(r, { cookie, state: url.searchParams.get('state') });
  const names = [...db.users.values()].map((u) => u.username).sort();
  assert.deepEqual(names, ['an.nguyen', 'an.nguyen_1']);
  assert.equal(db.users.get(1).role, 'student');
});

test('đổi token thất bại → 502, không tạo tài khoản, không cấp phiên', async () => {
  const db = makeDb(); const r = makeRouter();
  attachOAuth(r, { deps: { ...db, fetch: googleFetch({}, { tokenOk: false }) } });
  const { url, cookie } = await startFlow(r);
  const res = await callback(r, { cookie, state: url.searchParams.get('state') });
  assert.equal(res.code, 502); assert.equal(db.users.size, 0); assert.equal(db.sessions.length, 0);
});

test('gửi code_verifier (PKCE) và client_secret khi đổi token', async () => {
  const db = makeDb(); const r = makeRouter(); const f = googleFetch({ sub: 'g-4', email_verified: true, name: 'Z' });
  attachOAuth(r, { deps: { ...db, fetch: f } });
  const { url, cookie } = await startFlow(r);
  await callback(r, { cookie, state: url.searchParams.get('state') });
  const body = new URLSearchParams(String(f.calls[0].init.body));
  assert.equal(body.get('grant_type'), 'authorization_code');
  assert.equal(body.get('client_secret'), 'csecret');
  assert.ok(body.get('code_verifier').length >= 32);
  assert.equal(body.get('redirect_uri'), 'https://tizia.vn/api/auth/oauth/google/callback');
});
