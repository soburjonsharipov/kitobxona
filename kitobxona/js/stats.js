// =========================================================
// 9.1 Code splitting: bu modul faqat foydalanuvchi "Statistika"
// tugmasini bosganda dinamik import() orqali yuklanadi.
// 6.1 Event loop: og'ir hisoblash bo'laklarga bo'linadi — har bo'lakdan
// keyin setTimeout (macrotask) bilan brauzerga render qilishga imkon beramiz,
// shuning uchun sahifa "qotib" qolmaydi va progress chizig'i yangilanadi.
// =========================================================

const nextTick = () => new Promise(r => setTimeout(r, 0));

/**
 * @param {Array} books
 * @param {(percent:number)=>void} onProgress
 */
export async function computeStats(books, onProgress = () => {}) {
  const TOTAL = 2_000_000;     // "og'ir" ish: o'qish vaqtini simulyatsiya
  const CHUNK = 100_000;
  let checksum = 0;
  for (let i = 0; i < TOTAL; i += CHUNK) {
    for (let j = i; j < i + CHUNK; j++) checksum = (checksum + Math.sqrt(j) * 7) % 1e9;
    onProgress(Math.round(((i + CHUNK) / TOTAL) * 100));
    await nextTick();          // navbatni bo'shatish → UI yangilanadi
  }

  // ES6+: destructuring, reduce, spread, optional chaining
  const byGenre = books.reduce((acc, { genre }) => ({ ...acc, [genre]: (acc[genre] ?? 0) + 1 }), {});
  const totalCopies = books.reduce((s, b) => s + b.copies, 0);
  const oldest = [...books].sort((a, b) => a.year - b.year)[0];
  const authors = new Set(books.map(b => b.author)).size;

  return { byGenre, totalCopies, oldest: oldest?.title, oldestYear: oldest?.year, authors, count: books.length, checksum };
}

export default computeStats;
