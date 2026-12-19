// =========================================================
// UI yordamchilari — kichik, qayta ishlatiladigan funksiyalar (6.3)
// =========================================================
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Debounce: ketma-ket chaqiruvlarda faqat oxirgisini bajaradi */
export function debounce(fn, ms = 250) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/** Toast xabari (1.2 feedback tamoyili) — textContent bilan */
export function toast(message, type = 'ok', ms = 3200) {
  const region = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'err' ? ' err' : '');
  el.textContent = message;
  region.append(el);
  setTimeout(() => {
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 250 }).onfinish = () => el.remove();
  }, ms);
}

/** Tugmani "yuklanmoqda" holatiga o'tkazish — qayta bosishning oldini oladi */
export function setBusy(btn, busy, label = 'Kuting') {
  if (busy) {
    btn.dataset.label = btn.textContent;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span></span>`;
    btn.lastElementChild.textContent = label + '…';
  } else {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }
}
