// =========================================================
// 9.3 Xavfsizlik: XSS, CSRF, validatsiya
// Qoida: brauzer — ishonchsiz muhit. Har bir kiritilgan matn
//   1) validatsiya (to'g'ri formatmi?)  2) sanitizatsiya (tozalash)
//   3) output encoding — DOM'ga faqat textContent orqali yoziladi.
// =========================================================

/** HTML maxsus belgilarini xavfsiz ko'rinishga o'tkazish (output encoding) */
export function escapeHTML(str = '') {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, ch => map[ch]);
}

/** Sanitizatsiya: boshqaruv belgilari va ortiqcha bo'shliqlarni olib tashlash */
export function sanitizeText(str = '', max = 500) {
  return String(str)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, max);
}

// ---- Validatorlar: { ok, message } qaytaradi ----
export const validators = {
  name(v) {
    const s = sanitizeText(v, 60);
    if (!s) return { ok: false, message: 'Ismingizni kiriting.' };
    if (s.length < 2) return { ok: false, message: 'Ism kamida 2 ta harfdan iborat bo\'lsin.' };
    if (!/^[\p{L}\s'ʻʼ’`-]+$/u.test(s)) return { ok: false, message: 'Ismda faqat harflar bo\'lishi mumkin.' };
    return { ok: true, value: s };
  },
  phone(v) {
    const digits = String(v).replace(/\D/g, '');
    const local = digits.startsWith('998') ? digits.slice(3) : digits;
    if (!local) return { ok: false, message: 'Telefon raqamni kiriting.' };
    if (local.length !== 9) return { ok: false, message: `Raqam 9 xonali bo'lishi kerak (hozir ${local.length} ta).` };
    if (!/^(33|50|55|77|88|90|91|93|94|95|97|98|99|20)/.test(local)) return { ok: false, message: 'Operator kodi noto\'g\'ri (masalan: 90, 93, 99).' };
    return { ok: true, value: '+998' + local };
  },
  comment(v) {
    const s = sanitizeText(v, 300);
    if (s.length < 3) return { ok: false, message: 'Izoh kamida 3 ta belgidan iborat bo\'lsin.' };
    return { ok: true, value: s };
  },
};

/** +998 90 123 45 67 ko'rinishida avtomatik formatlash (xatoning oldini olish — 1.2) */
export function formatPhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('998')) d = d.slice(3);
  d = d.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return '+998 ' + parts.join(' ');
}

// ---- CSRF: Synchronizer token pattern ----
// Server sessiya uchun tasodifiy token beradi, har bir o'zgartiruvchi so'rov
// (POST/PATCH/DELETE) shu tokenni X-CSRF-Token sarlavhasida yuboradi.
// Cookie'lar SameSite=Strict bilan beriladi (server tomonda).
const CSRF_KEY = 'kx_csrf';
export function getCsrfToken() {
  let t = null;
  try { t = sessionStorage.getItem(CSRF_KEY); } catch {}
  if (!t) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    t = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem(CSRF_KEY, t); } catch {}
    window.__csrfFallback = t;
  }
  return t || window.__csrfFallback;
}

/** Tashqi havola xavfsizligi: faqat http(s) ruxsat (javascript: emas) */
export function safeUrl(url) {
  try {
    const u = new URL(url, location.href);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '#';
  } catch { return '#'; }
}
