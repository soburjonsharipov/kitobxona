// Hujjat sahifalari uchun: mundarija faolligi, kontrast hisoblagichi, grid demo
const $ = s => document.querySelector(s);
try { const t = localStorage.getItem('kx_theme'); if (t) document.documentElement.dataset.theme = t; } catch {}

// Mobil menyu
const toggle = $('#nav-toggle');
$('.main-nav')?.addEventListener('click', e => { if (e.target.closest('a')) toggle.checked = false; });

// Faol bo'limni mundarijada belgilash
const tocLinks = [...document.querySelectorAll('.toc a')];
if (tocLinks.length) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) tocLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + en.target.id));
  }), { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.doc-section').forEach(s => io.observe(s));
}

// ---- 4.1 WCAG kontrast nisbati ----
const hexToRgb = h => h.replace('#', '').match(/.{2}/g).map(x => parseInt(x, 16) / 255);
const lum = hex => {
  const [r, g, b] = hexToRgb(hex).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const sw = $('#swatches');
if (sw) {
  const css = getComputedStyle(document.documentElement);
  const v = n => css.getPropertyValue(n).trim();
  const items = [
    ['Fon · 60%', '--bg', '--ink'], ['Sirt', '--surface', '--ink'],
    ['Siyoh · 30%', '--ink', '--bg'], ['Aksent · 10%', '--accent', '--accent-ink'],
    ['Muvaffaqiyat', '--ok-soft', '--ok'], ['Xato', '--err-soft', '--err'],
    ['Ikkilamchi matn', '--bg', '--muted'], ['Chiziq', '--line', '--ink'],
  ];
  sw.replaceChildren(...items.map(([name, bg, fg]) => {
    const r = contrast(v(bg), v(fg));
    const el = document.createElement('div');
    el.className = 'swatch';
    el.innerHTML = `<div class="chipc" style="background:var(${bg});color:var(${fg})">Aa ${name}</div>
      <div class="info"><code>${bg}</code> ${v(bg)}<br>Matn bilan: <span class="${r >= 4.5 ? 'ratio-ok' : r >= 3 ? 'ratio-ok' : 'ratio-bad'}">${r.toFixed(2)}:1 ${r >= 4.5 ? 'AA ✓' : r >= 3 ? 'AA yirik ✓' : '✗'}</span></div>`;
    return el;
  }));
}

// ---- 4.2 Grid demo: ustunlar sonini CSS o'zgaruvchidan o'qish ----
const gd = $('#grid-demo');
if (gd) {
  const draw = () => {
    const n = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cols'));
    gd.replaceChildren(...Array.from({ length: n }, (_, i) => Object.assign(document.createElement('div'), { className: 'col', textContent: i + 1 })));
    $('#cols-now').textContent = n;
  };
  draw();
  // 5.2 JS media query: breakpoint o'zgarganda qayta chizish
  ['(min-width: 768px)', '(min-width: 1024px)'].forEach(q => matchMedia(q).addEventListener('change', draw));
}

$('#replay')?.addEventListener('click', () => {
  const s = $('#stamp-demo');
  s.style.animation = 'none'; void s.offsetWidth; s.style.animation = 'stamp .45s var(--ease-out) both';
});
