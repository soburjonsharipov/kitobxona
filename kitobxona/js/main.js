// =========================================================
// KitobXona — asosiy modul
// 5.4 JS interaktivlik · 6.1 DOM va ES6+ · 6.2 async/await
// 8.3 Dinamik kontent · 9.1 Lazy loading · 9.3 XSS himoyasi
// Formula: TANLA (querySelector) → TINGLA (addEventListener) → O'ZGARTIR (textContent / classList)
// =========================================================
import { api, ApiError } from './api.js';
import Bron, { subscribe } from './reservations.js';           // default + named import
import * as security from './security.js';                     // namespace import
import { toast, debounce, setBusy, $, $$ } from './ui.js';

const state = { books: [], genre: 'Hammasi', query: '' };
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const fmtDate = d => `${d.getDate()}-${OY[d.getMonth()]}`;
const fmtDateTime = d => `${fmtDate(d)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// ---------- Mavzu (kun/tun) ----------
const root = document.documentElement;
const savedTheme = (() => { try { return localStorage.getItem('kx_theme'); } catch { return null; } })();
if (savedTheme) root.dataset.theme = savedTheme;
const themeBtn = $('#theme-btn');
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;  // JS media query
const syncThemeLabel = () => themeBtn.setAttribute('aria-label', isDark() ? 'Yorug\' rejimni yoqish' : 'Qorong\'i rejimni yoqish');
syncThemeLabel();
themeBtn.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('kx_theme', root.dataset.theme); } catch {}
  syncThemeLabel();
});

// ---------- Mobil menyu: havola bosilganda yopiladi ----------
const navToggle = $('#nav-toggle');
$('.main-nav').addEventListener('click', e => { if (e.target.closest('a')) navToggle.checked = false; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') navToggle.checked = false; });

// "/" — qidiruvga tez o'tish (klaviatura yorlig'i)
document.addEventListener('keydown', e => {
  if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); }
});

// ---------- Katalog ----------
const grid = $('#book-grid');
const status = $('#status');
const tpl = $('#book-tpl');

function renderSkeleton(n = 8) {
  grid.replaceChildren(...Array.from({ length: n }, () => {
    const el = document.createElement('div');
    el.className = 'skeleton';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="sk sk-cover"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div>'; // statik, foydalanuvchi matni emas
    return el;
  }));
}

const available = book => book.copies - (Bron.has(book.id) ? 1 : 0);

function bookCard(book, i) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.style.setProperty('--i', i);
  node.dataset.id = book.id;
  const img = node.querySelector('img');
  img.src = book.cover;
  img.alt = `"${book.title}" kitobining muqovasi`;         // 9.2 mazmunli alt
  node.querySelector('.book-title').textContent = book.title;        // textContent — XSS xavfsiz
  node.querySelector('.book-author').textContent = `${book.author} · ${book.year}`;
  const badge = node.querySelector('.badge');
  const btn = node.querySelector('button');
  const free = available(book);
  btn.setAttribute('aria-label', `"${book.title}" kitobini band qilish`);

  if (Bron.has(book.id)) {
    const stamp = document.createElement('span');
    stamp.className = 'stamp'; stamp.textContent = 'BRONDA';
    node.append(stamp);
    badge.textContent = 'Sizda bron';
    btn.textContent = 'Bronlarim'; btn.dataset.action = 'goto';
    btn.className = 'btn btn-secondary btn-sm';
    btn.setAttribute('aria-label', `"${book.title}" — bronlarimga o'tish`);
  } else if (free <= 0) {
    badge.textContent = 'Band'; badge.classList.add('out');
    btn.textContent = 'Nusxa yo\'q'; btn.disabled = true;
    btn.setAttribute('aria-label', `"${book.title}" — bo'sh nusxa yo'q`);
  } else {
    badge.textContent = `${free} ta bo'sh`;
  }
  return node;
}

function filtered() {
  const q = state.query.toLowerCase().replace(/[ʻʼ'`’]/g, '');
  return state.books.filter(b =>
    (state.genre === 'Hammasi' || b.genre === state.genre) &&
    (!q || `${b.title} ${b.author}`.toLowerCase().replace(/[ʻʼ'`’]/g, '').includes(q)));
}

function renderBooks() {
  const list = filtered();
  grid.setAttribute('aria-busy', 'false');
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'empty span-all';
    const p = document.createElement('p');
    p.textContent = `"${state.query}" bo'yicha hech narsa topilmadi.`;      // foydalanuvchi matni → textContent
    p.style.margin = '0 auto var(--s-3)';
    const b = document.createElement('button');
    b.className = 'btn btn-secondary'; b.type = 'button'; b.textContent = 'Filtrlarni tozalash';
    b.addEventListener('click', clearFilters);
    empty.append(p, b);
    grid.replaceChildren(empty);
  } else {
    grid.replaceChildren(...list.map(bookCard));
  }
  const active = state.genre !== 'Hammasi' || state.query;
  status.replaceChildren(document.createTextNode(`${list.length} ta kitob topildi`));
  if (active) {
    const clr = document.createElement('button');
    clr.className = 'btn btn-ghost btn-sm'; clr.type = 'button'; clr.textContent = '✕ Hammasini tozalash';
    clr.addEventListener('click', clearFilters);
    status.append(clr);
  }
  $('#kpi-free').textContent = state.books.reduce((s, b) => s + Math.max(0, available(b)), 0);
}

function renderFilters() {
  const genres = ['Hammasi', ...new Set(state.books.map(b => b.genre))];   // Set + spread
  $('#filters').replaceChildren(...genres.map(g => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = g; b.dataset.genre = g;
    b.setAttribute('aria-pressed', String(g === state.genre));
    return b;
  }));
}

function showFiltering() {
  // 1.2 Feedback: foydalanuvchi tizim ishlayotganini ko'radi
  status.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> Qidirilmoqda…';
}

function clearFilters() {
  state.genre = 'Hammasi'; state.query = '';
  $('#q').value = '';
  renderFilters(); renderBooks();
  $('#q').focus();
}

// Event delegation: bitta tinglovchi — barcha chiplar uchun
$('#filters').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.genre = chip.dataset.genre;
  renderFilters(); renderBooks();
});

// "input" hodisasi har harfda ishlaydi; debounce — 250ms kutib keyin filtrlaydi
const runSearch = debounce(() => renderBooks(), 250);
$('#q').addEventListener('input', e => { state.query = e.target.value.trim(); showFiltering(); runSearch(); });
$('#search-form').addEventListener('submit', e => { e.preventDefault(); renderBooks(); document.getElementById('katalog').scrollIntoView(); });

grid.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.closest('.book').dataset.id);
  if (btn.dataset.action === 'reserve') openReserve(state.books.find(b => b.id === id), btn);
  if (btn.dataset.action === 'goto') document.getElementById('bronlar').scrollIntoView();
});

// ---------- Bron oynasi + forma validatsiyasi ----------
const dlg = $('#reserve-dialog');
const rForm = $('#reserve-form');
let currentBook = null, returnFocus = null;

function openReserve(book, trigger) {
  currentBook = book; returnFocus = trigger;
  $('#rd-cover').src = book.cover;
  $('#rd-book').textContent = `${book.title} — ${book.author}`;
  rForm.reset();
  $$('.field-error', rForm).forEach(el => (el.textContent = ''));
  $$('.input', rForm).forEach(el => el.removeAttribute('aria-invalid'));
  try { const saved = JSON.parse(localStorage.getItem('kx_me')); if (saved) { $('#r-name').value = saved.name; $('#r-phone').value = security.formatPhone(saved.phone); } } catch {}
  dlg.showModal();
  $('#r-name').focus();
}
const closeReserve = () => { dlg.close(); returnFocus?.focus(); };
$('#rd-cancel').addEventListener('click', closeReserve);
dlg.addEventListener('click', e => { if (e.target === dlg) closeReserve(); });   // fon bosilsa yopiladi

function showFieldError(input, result) {
  const err = document.getElementById(input.id + '-err');
  input.setAttribute('aria-invalid', String(!result.ok));
  err.textContent = result.ok ? '' : result.message;
  return result.ok;
}

// Xatoning oldini olish: raqam avtomatik formatlanadi, harf kiritib bo'lmaydi
const phone = $('#r-phone');
phone.addEventListener('input', () => {
  const digits = phone.value.replace(/\D/g, '');
  phone.value = digits ? security.formatPhone(digits) : '';
  if (phone.getAttribute('aria-invalid') === 'true') showFieldError(phone, security.validators.phone(phone.value));
});
phone.addEventListener('blur', () => phone.value && showFieldError(phone, security.validators.phone(phone.value)));
$('#r-name').addEventListener('blur', e => e.target.value && showFieldError(e.target, security.validators.name(e.target.value)));

rForm.addEventListener('submit', async e => {
  e.preventDefault();                                   // sahifa qayta yuklanmasin
  const nameOk = showFieldError($('#r-name'), security.validators.name($('#r-name').value));
  const phoneOk = showFieldError(phone, security.validators.phone(phone.value));
  if (!nameOk || !phoneOk) { rForm.querySelector('[aria-invalid="true"]').focus(); return; }

  const btn = $('#rd-submit');
  setBusy(btn, true, 'Band qilinmoqda');
  try {
    await Bron.add({ bookId: currentBook.id, name: $('#r-name').value, phone: phone.value });
    try { localStorage.setItem('kx_me', JSON.stringify({ name: $('#r-name').value, phone: phone.value })); } catch {}
    toast(`✓ "${currentBook.title}" band qilindi`);
    closeReserve();
  } catch (err) {
    toast(err instanceof ApiError ? err.message : 'Kutilmagan xato', 'err');
  } finally {
    setBusy(btn, false);
  }
});

// ---------- Bronlar ro'yxati (+ / − kunlar) ----------
function renderReservations(items) {
  const list = $('#reserve-list');
  $('#bron-summary').textContent = items.length
    ? `${items.length} ta kitob · jami ${Bron.totalDays()} kun. Kunlar soni 1 dan 14 gacha.`
    : 'Hali hech narsa band qilinmagan. Katalogdan kitob tanlang.';
  list.replaceChildren(...items.map(r => {
    const book = state.books.find(b => b.id === r.bookId);
    if (!book) return document.createTextNode('');
    const li = document.createElement('li');
    li.className = 'reserve-item'; li.dataset.id = r.id;
    const img = document.createElement('img'); img.src = book.cover; img.alt = ''; img.width = 40; img.height = 56;
    const info = document.createElement('div');
    const t = document.createElement('strong'); t.textContent = book.title;
    const s = document.createElement('span'); s.className = 'muted'; s.style.fontSize = 'var(--fs-xs)';
    const due = fmtDate(new Date(Date.now() + r.days * 864e5));
    s.textContent = `Qaytarish: ${due}`;
    info.append(t, s);
    const ctrl = document.createElement('div');
    ctrl.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:end';
    ctrl.innerHTML = `
      <div class="qty" role="group" aria-label="Kunlar soni">
        <button type="button" data-act="dec" aria-label="Bir kun kamaytirish" ${r.days <= 1 ? 'disabled' : ''}>−</button>
        <output aria-live="polite">${Number(r.days)} kun</output>
        <button type="button" data-act="inc" aria-label="Bir kun ko'paytirish" ${r.days >= 14 ? 'disabled' : ''}>+</button>
      </div>
      <button class="btn btn-ghost btn-sm" type="button" data-act="del">Bekor qilish</button>`;   // faqat raqam — xavfsiz
    li.append(img, info, ctrl);
    return li;
  }));
  if (state.books.length) renderBooks();
}

$('#reserve-list').addEventListener('click', async e => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('.reserve-item').dataset.id);
  try {
    if (btn.dataset.act === 'inc') await Bron.changeDays(id, +1);
    if (btn.dataset.act === 'dec') await Bron.changeDays(id, -1);
    if (btn.dataset.act === 'del') {
      btn.disabled = true;
      await Bron.remove(id);
      toast('Bron bekor qilindi');
    }
  } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
});
subscribe(renderReservations);

// ---------- Izohlar: validatsiya + XSS + CSRF + Ctrl+S ----------
const cForm = $('#comment-form');
const cText = $('#c-text');
$('#csrf').value = security.getCsrfToken();

function commentNode(c) {
  const li = document.createElement('li');
  li.className = 'comment';
  const av = document.createElement('span'); av.className = 'avatar'; av.setAttribute('aria-hidden', 'true');
  av.textContent = c.name.trim()[0]?.toUpperCase() ?? '?';
  const body = document.createElement('div');
  const head = document.createElement('div');
  const strong = document.createElement('strong'); strong.textContent = c.name;
  const time = document.createElement('time'); time.dateTime = c.createdAt;
  time.textContent = ' · ' + fmtDateTime(new Date(c.createdAt));
  head.append(strong, time);
  const p = document.createElement('p'); p.textContent = c.text;    // <script> yozilsa ham matn bo'lib ko'rinadi
  body.append(head, p);
  li.append(av, body);
  return li;
}

async function loadComments() {
  const ul = $('#comments');
  ul.innerHTML = '<li class="muted"><span class="dots"><i></i><i></i><i></i></span> Izohlar yuklanmoqda…</li>';
  try {
    const { data } = await api.get('/comments');
    const seed = data.length ? data : [
      { name: 'Madina', text: 'Oldin kitob bormi-yo\'qmi bilish uchun 2-qavatga tushardim. Endi telefondan ko\'raman!', createdAt: new Date(Date.now() - 864e5).toISOString() },
      { name: 'Javohir', text: 'Qidiruv juda tez. "Qodiriy" deb yozsam darhol chiqdi.', createdAt: new Date(Date.now() - 2 * 864e5).toISOString() },
    ];
    ul.replaceChildren(...seed.map(commentNode));
  } catch (err) {
    ul.replaceChildren(Object.assign(document.createElement('li'), { className: 'muted', textContent: 'Izohlarni yuklab bo\'lmadi: ' + err.message }));
  }
}

cText.addEventListener('input', () => { $('#c-text-hint').textContent = `${cText.value.length} / 300`; });

cForm.addEventListener('submit', async e => {
  e.preventDefault();
  const nameEl = $('#c-name');
  const okName = showFieldError(nameEl, security.validators.name(nameEl.value));
  const okText = showFieldError(cText, security.validators.comment(cText.value));
  if (!okName || !okText) return;
  const btn = $('#c-submit');
  setBusy(btn, true, 'Yuborilmoqda');
  try {
    const { data } = await api.post('/comments', { name: nameEl.value, text: cText.value, csrf: $('#csrf').value });
    $('#comments').prepend(commentNode(data));
    cForm.reset(); $('#c-text-hint').textContent = '0 / 300';
    try { localStorage.removeItem('kx_draft'); } catch {}
    toast('✓ Izohingiz qo\'shildi');
  } catch (err) { toast(err.message, 'err'); }
  finally { setBusy(btn, false); }
});

function saveDraft() {
  try { localStorage.setItem('kx_draft', JSON.stringify({ name: $('#c-name').value, text: cText.value })); } catch {}
  toast('💾 Qoralama saqlandi');
}
$('#c-save').addEventListener('click', saveDraft);
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveDraft(); }   // brauzerning "Sahifani saqlash"ini to'xtatamiz
});
try {
  const d = JSON.parse(localStorage.getItem('kx_draft'));
  if (d) { $('#c-name').value = d.name ?? ''; cText.value = d.text ?? ''; $('#c-text-hint').textContent = `${cText.value.length} / 300`; }
} catch {}

// ---------- FAQ akkordeon: bir vaqtda bittasi ochiq ----------
$('#faq').addEventListener('click', e => {
  const btn = e.target.closest('.acc-btn');
  if (!btn) return;
  const willOpen = btn.getAttribute('aria-expanded') !== 'true';
  $$('.acc-btn', $('#faq')).forEach(b => {
    b.setAttribute('aria-expanded', 'false');
    document.getElementById(b.getAttribute('aria-controls')).classList.remove('open');
  });
  btn.setAttribute('aria-expanded', String(willOpen));
  document.getElementById(btn.getAttribute('aria-controls')).classList.toggle('open', willOpen);
});

// ---------- Statistika: dinamik import() — code splitting ----------
$('#stats-btn').addEventListener('click', async e => {
  const btn = e.currentTarget, out = $('#stats-out');
  setBusy(btn, true, 'Modul yuklanmoqda');
  out.innerHTML = '<div class="progress" style="margin-top:16px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Hisoblash jarayoni"><span></span></div><p class="muted" style="margin-top:8px;font-size:13px" id="pct">0%</p>';
  try {
    const { computeStats } = await import('./stats.js');         // faqat shu yerda yuklanadi
    const bar = out.querySelector('.progress');
    const s = await computeStats(state.books, p => {
      bar.firstElementChild.style.width = p + '%';
      bar.setAttribute('aria-valuenow', p);
      out.querySelector('#pct').textContent = `${p}% hisoblandi`;
    });
    const max = Math.max(...Object.values(s.byGenre));
    out.innerHTML = `
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat"><b>${s.count}</b><span>kitob</span></div>
        <div class="stat"><b>${s.totalCopies}</b><span>jami nusxa</span></div>
        <div class="stat"><b>${s.authors}</b><span>muallif</span></div>
        <div class="stat"><b>${s.oldestYear}</b><span>eng qadimiy nashr</span></div>
      </div>
      <div class="bars">${Object.entries(s.byGenre).map(([g, n]) => `
        <div class="bar-row"><span>${security.escapeHTML(g)}</span><div class="track"><div class="fill" style="width:${(n / max) * 100}%"></div></div><b>${n}</b></div>`).join('')}
      </div>`;
    btn.dataset.label = 'Qayta hisoblash';
  } catch (err) {
    out.textContent = 'Modulni yuklab bo\'lmadi: ' + err.message;
  } finally { setBusy(btn, false); }
});

// ---------- 10.2 Feedback vidjeti ----------
const fb = $('#feedback');
$('#feedback-btn').addEventListener('click', () => fb.showModal());
$('#fb-close').addEventListener('click', () => fb.close());
$('#feedback-form').addEventListener('change', e => { if (e.target.name === 'rate') $('#fb-send').disabled = false; });
$('#feedback-form').addEventListener('submit', e => {
  e.preventDefault();
  const rate = new FormData(e.target).get('rate');
  const text = security.sanitizeText($('#fb-text').value, 200);
  try {
    const all = JSON.parse(localStorage.getItem('kx_feedback') ?? '[]');
    localStorage.setItem('kx_feedback', JSON.stringify([...all, { rate: Number(rate), text, at: new Date().toISOString(), page: location.hash || 'bosh' }]));
  } catch {}
  fb.close(); e.target.reset(); $('#fb-send').disabled = true;
  toast('Rahmat! Fikringiz ilovani yaxshilashga yordam beradi 🙏');
});

// ---------- Faol bo'limni menyuda belgilash ----------
const links = $$('.main-nav a[href^="#"]');
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
    links.forEach(a => a.hasAttribute('aria-current') && a.setAttribute('aria-current', 'page'));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['katalog', 'bronlar', 'izohlar', 'savollar'].forEach(id => io.observe(document.getElementById(id)));

// ---------- Boshlash: parallel yuklash (Promise.all) ----------
async function init() {
  renderSkeleton();
  status.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> Katalog yuklanmoqda…';
  try {
    const [{ data: books }] = await Promise.all([api.get('/books'), Bron.load()]);
    state.books = books;
    $('#kpi-books').textContent = books.length;
    renderFilters();
    renderBooks();
    renderReservations(Bron.getAll());
  } catch (err) {
    grid.setAttribute('aria-busy', 'false');
    status.textContent = '';
    const box = document.createElement('div');
    box.className = 'empty span-all';
    box.textContent = `Katalogni yuklab bo'lmadi (${err.status ?? '—'}): ${err.message}. `;
    const retry = Object.assign(document.createElement('button'), { className: 'btn btn-secondary', type: 'button', textContent: 'Qayta urinish' });
    retry.addEventListener('click', init);
    box.append(retry);
    grid.replaceChildren(box);
  }
  loadComments();
}
init();
