// =========================================================
// 6.3 Modulyar JS: kapsulyatsiya.
// `items` va `listeners` tashqaridan ko'rinmaydi — faqat eksport
// qilingan funksiyalar orqali ishlatiladi. (Savat moduli g'oyasi)
// =========================================================
import { api } from './api.js';

let items = [];                 // private holat
const listeners = new Set();    // private obunachilar

const emit = () => listeners.forEach(fn => fn(getAll()));

// ---- Named exportlar ----
export const getAll = () => items.map(r => ({ ...r }));       // nusxa qaytaradi, asl holat himoyalangan
export const has = bookId => items.some(r => r.bookId === bookId);
export const count = () => items.length;
export const totalDays = () => items.reduce((sum, r) => sum + r.days, 0);

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);      // obunani bekor qilish funksiyasi
}

export async function load() {
  const { data } = await api.get('/reservations');
  items = data;
  emit();
}

export async function add({ bookId, name, phone, days = 7 }) {
  const { data } = await api.post('/reservations', { bookId, name, phone, days });
  items = [...items, data];      // spread — yangi massiv (immutable)
  emit();
  return data;
}

export async function changeDays(id, delta) {
  const current = items.find(r => r.id === id);
  if (!current) return;
  const days = Math.min(14, Math.max(1, current.days + delta));
  if (days === current.days) return;
  // Optimistik yangilash: avval UI, keyin server; xato bo'lsa — qaytarish
  const prev = items;
  items = items.map(r => r.id === id ? { ...r, days } : r);
  emit();
  try { await api.patch(`/reservations/${id}`, { days }); }
  catch (e) { items = prev; emit(); throw e; }
}

export async function remove(id) {
  await api.delete(`/reservations/${id}`);
  items = items.filter(r => r.id !== id);
  emit();
}

// ---- Default export: hammasini bitta obyekt sifatida ----
export default { getAll, has, count, totalDays, subscribe, load, add, changeDays, remove };
