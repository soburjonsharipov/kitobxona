// =========================================================
// 8.1 REST / GraphQL · 8.2 Fetch va Axios · 6.2 Promise, async/await
// Haqiqiy backend o'rniga brauzer ichida ishlaydigan "mock server".
// U haqiqiy Response obyektlarini status kodlari bilan qaytaradi,
// shuning uchun front-end kodi real API bilan xuddi shunday ishlaydi.
//
// REST endpointlar (resurs + HTTP metod = CRUD):
//   GET    /api/books               — kitoblar ro'yxati          (Read)
//   GET    /api/books/:id           — bitta kitob                (Read)
//   GET    /api/reservations        — mening bronlarim           (Read)
//   POST   /api/reservations        — yangi bron        → 201    (Create)
//   PATCH  /api/reservations/:id    — kunlarni o'zgartirish      (Update, qisman)
//   DELETE /api/reservations/:id    — bronni bekor qilish → 204  (Delete)
//   GET    /api/comments · POST /api/comments (CSRF token talab qiladi)
// =========================================================
import { getCsrfToken, validators } from './security.js';

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Bekor qilindi', 'AbortError')); });
});

const store = {
  read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};

let booksCache = null;
async function loadBooks() {
  if (booksCache) return booksCache;
  const res = await fetch('data/books.json');          // haqiqiy fetch — statik JSON fayl
  if (!res.ok) throw new Error('books.json yuklanmadi: ' + res.status);
  booksCache = await res.json();                        // response.json() ham Promise
  return booksCache;
}

const json = (status, data) => new Response(status === 204 ? null : JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json' },
});

/** Mock server: fetch bilan bir xil imzo — (url, options) => Promise<Response> */
export async function mockFetch(url, { method = 'GET', headers = {}, body, signal } = {}) {
  await wait(250 + Math.random() * 450, signal);       // tarmoq kechikishini simulyatsiya
  const path = new URL(url, location.href).pathname.replace(/^.*\/api/, '/api');
  const m = method.toUpperCase();
  const data = body ? JSON.parse(body) : null;
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));

  // CSRF tekshiruvi: o'zgartiruvchi so'rovlar uchun token majburiy
  if (m !== 'GET' && h['x-csrf-token'] !== getCsrfToken()) return json(403, { error: 'CSRF token noto\'g\'ri' });

  const books = await loadBooks();
  const reservations = store.read('kx_reservations', []);

  let match;
  if (path === '/api/books' && m === 'GET') return json(200, books);
  if ((match = path.match(/^\/api\/books\/(\d+)$/)) && m === 'GET') {
    const b = books.find(x => x.id === +match[1]);
    return b ? json(200, b) : json(404, { error: 'Kitob topilmadi' });
  }
  if (path === '/api/reservations' && m === 'GET') return json(200, reservations);
  if (path === '/api/reservations' && m === 'POST') {
    const book = books.find(b => b.id === data?.bookId);
    if (!book) return json(400, { error: 'bookId noto\'g\'ri' });
    const name = validators.name(data.name), phone = validators.phone(data.phone);
    if (!name.ok || !phone.ok) return json(400, { error: name.message || phone.message });
    if (reservations.some(r => r.bookId === book.id)) return json(409, { error: 'Bu kitob allaqachon band qilingan' });
    const taken = reservations.filter(r => r.bookId === book.id).length;
    if (book.copies - taken <= 0) return json(409, { error: 'Bo\'sh nusxa qolmagan' });
    const item = { id: Date.now(), bookId: book.id, name: name.value, phone: phone.value, days: data.days ?? 7, createdAt: new Date().toISOString() };
    store.write('kx_reservations', [...reservations, item]);
    return json(201, item);
  }
  if ((match = path.match(/^\/api\/reservations\/(\d+)$/))) {
    const id = +match[1];
    const idx = reservations.findIndex(r => r.id === id);
    if (idx === -1) return json(404, { error: 'Bron topilmadi' });
    if (m === 'PATCH') {
      const days = Math.min(14, Math.max(1, Number(data?.days)));
      const next = reservations.map(r => r.id === id ? { ...r, days } : r);   // immutable yangilash
      store.write('kx_reservations', next);
      return json(200, next[idx]);
    }
    if (m === 'DELETE') { store.write('kx_reservations', reservations.filter(r => r.id !== id)); return json(204); }
  }
  if (path === '/api/comments' && m === 'GET') return json(200, store.read('kx_comments', []));
  if (path === '/api/comments' && m === 'POST') {
    const name = validators.name(data?.name), text = validators.comment(data?.text);
    if (!name.ok || !text.ok) return json(400, { error: name.message || text.message });
    const c = { id: Date.now(), name: name.value, text: text.value, createdAt: new Date().toISOString() };
    store.write('kx_comments', [c, ...store.read('kx_comments', [])].slice(0, 30));
    return json(201, c);
  }
  return json(404, { error: 'Endpoint topilmadi: ' + m + ' ' + path });
}

// =========================================================
// 8.2 Axios'ga o'xshash yordamchi: baseURL, interceptorlar, timeout,
// avtomatik JSON va 2xx bo'lmasa xato (catch'ga tushadi).
// Fetch'da 404 — reject emas! Shuning uchun response.ok ni tekshiramiz.
// =========================================================
export class ApiError extends Error {
  constructor(status, message) { super(message); this.name = 'ApiError'; this.status = status; }
}

export function createApi({ baseURL = '', timeout = 8000, transport = mockFetch } = {}) {
  const interceptors = { request: [], response: [] };

  async function request(method, url, data) {
    let config = { method, url: baseURL + url, headers: { 'Content-Type': 'application/json' }, data };
    for (const fn of interceptors.request) config = await fn(config);   // so'rov interceptori

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await transport(config.url, {
        method: config.method, headers: config.headers, signal: controller.signal,
        body: config.data !== undefined ? JSON.stringify(config.data) : undefined,
      });
      const payload = res.status === 204 ? null : await res.json();
      if (!res.ok) throw new ApiError(res.status, payload?.error || 'Server xatosi');
      let out = { status: res.status, data: payload };
      for (const fn of interceptors.response) out = await fn(out);       // javob interceptori
      return out;
    } catch (err) {
      if (err.name === 'AbortError') throw new ApiError(408, 'So\'rov vaqti tugadi (timeout)');
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, 'Tarmoq xatosi: internetni tekshiring');
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    interceptors: { request: { use: fn => interceptors.request.push(fn) }, response: { use: fn => interceptors.response.push(fn) } },
    get: url => request('GET', url),
    post: (url, data) => request('POST', url, data),
    patch: (url, data) => request('PATCH', url, data),
    put: (url, data) => request('PUT', url, data),
    delete: url => request('DELETE', url),
  };
}

export const api = createApi({ baseURL: '/api', timeout: 6000 });
// Har bir so'rovga CSRF tokenni qo'shuvchi interceptor
api.interceptors.request.use(cfg => ({ ...cfg, headers: { ...cfg.headers, 'X-CSRF-Token': getCsrfToken() } }));

// =========================================================
// 8.1 GraphQL g'oyasi: bitta endpoint, klient FAQAT kerakli maydonlarni so'raydi.
//   query { books(genre: "Roman") { title author } }
// =========================================================
export async function graphql(query) {
  const m = query.match(/(\w+)\s*(?:\(\s*genre:\s*"([^"]*)"\s*\))?\s*\{\s*([\w\s]+)\}/);
  if (!m) return { errors: [{ message: 'So\'rov sintaksisi noto\'g\'ri' }] };
  const [, root, genre, fieldsRaw] = m;
  if (root !== 'books') return { errors: [{ message: `"${root}" maydoni mavjud emas` }] };
  const fields = fieldsRaw.trim().split(/\s+/);
  const books = await loadBooks();
  const list = genre ? books.filter(b => b.genre === genre) : books;
  return { data: { books: list.map(b => Object.fromEntries(fields.map(f => [f, b[f] ?? null]))) } };
}
