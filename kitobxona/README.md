# KitobXona — maktab kutubxonasi ilovasi

**UX/UI va Front-end** fanidan chorak yakuniy loyihasi. Muallif: Sobirjon Sharipov.

> Vizion: *"Har bir o'quvchi kerakli kitobni 2 daqiqada topib, navbatsiz band qilsin."*

## Ishga tushirish

ES modullar `file://` orqali ishlamaydi, shuning uchun kichik server kerak:

```bash
# 1-variant (Python)
python -m http.server 8000
# 2-variant (Node)
npx serve .
```

Keyin brauzerda `http://localhost:8000` ni oching. VS Code'da **Live Server** kengaytmasi ham bo'ladi.

## Sahifalar

| Fayl | Nima bor |
|---|---|
| `index.html` | Ilova: katalog, qidiruv, filtr, bron, izohlar, FAQ, statistika, feedback |
| `ux.html` | UX hujjatlar: strategiya, UCD, tadqiqot, persona, user story, user flow, wireframe, test |
| `design.html` | Dizayn tizimi: ranglar va kontrast, tipografiya, grid, tugmalar, ikonkalar, animatsiyalar |
| `react.html` | React versiya: komponent, props, state, react-router-dom, Shadcn uslubidagi Button |

## Mavzular xaritasi (chorak mavzulari → loyihadagi joyi)

| № | Mavzu | Qayerda |
|---|---|---|
| 1.1 | UX-strategiya (vizion → KPI → reja, DesignOps) | `ux.html#strategiya` |
| 1.2 | UCD, xatoning oldini olish, feedback | `ux.html#ucd`, telefon avtoformati, toast'lar |
| 1.3 | 7 UX tamoyili | `ux.html#tamoyil` |
| 2.1 | Tadqiqot: intervyu, so'rovnoma | `ux.html#tadqiqot` |
| 2.2 | Persona va empatiya xaritasi | `ux.html#persona` |
| 2.3 | User story, Given–When–Then | `ux.html#story` |
| 3.1 | Prototip turlari, breadcrumbs | `ux.html#prototip` |
| 3.2 | User flow (happy/unhappy path) | `ux.html#flow` (SVG diagramma) |
| 3.3 | Low-fi wireframe | `ux.html#wireframe` |
| 4.1 | Ranglar 60-30-10, kontrast, tipografiya | `design.html#rang`, `css/style.css` tokenlar |
| 4.2 | 4/8/12 ustunli grid, 8pt | `.grid`, `--cols`, `--s-*` |
| 4.3 | Tugma ierarxiyasi va 5 holat, ikonka, navigatsiya | `.btn-*`, `design.html#tugma` |
| 5.1 | Semantik HTML, ARIA | `index.html` landmarklar, `label`, `alt`, `aria-*` |
| 5.2 | Media queries (mobile-first) | `style.css` oxiri: min-width, dark, print, retina, orientation, @supports |
| 5.3 | CSS animatsiya | skeleton, 3 nuqta, spinner, "BRONDA" muhri, CSS hamburger |
| 5.4 | JS interaktivlik, event delegation | `js/main.js` |
| 6.1 | DOM, ES6+, event loop | `js/main.js`, `js/stats.js` (bo'laklab hisoblash) |
| 6.2 | Promise, async/await, fetch | `js/api.js`, `Promise.all` |
| 6.3 | Modullar, kapsulyatsiya | `js/reservations.js` (named + default export) |
| 7.1 | React komponent, props, state | `react.html` |
| 7.2 | react-router-dom: Routes, NavLink, useParams, useNavigate, 404 | `react.html` |
| 7.3 | MUI / Shadcn / Tailwind | `react.html` (`cn()` + variantlar, utility klasslar) |
| 8.1 | REST CRUD + status kodlar, GraphQL | `js/api.js`, `react.html#/api` |
| 8.2 | Fetch va Axios (interceptor, timeout) | `createApi()` — `js/api.js` |
| 8.3 | Dinamik kontent | Katalog JSON'dan yaratiladi |
| 9.1 | Lazy loading, code splitting | `loading="lazy"`, `import('./stats.js')` |
| 9.2 | Lighthouse, WAVE | `ux.html#a11y` |
| 9.3 | XSS, CSRF, validatsiya, CSP | `js/security.js`, izohlar formasi |
| 10.1 | UX + front-end sikli | `ux.html#frontend` |
| 10.2 | Usability test, feedback | `ux.html#test`, ✎ feedback vidjeti |

## Tuzilma

```
kitobxona/
├── index.html  ux.html  design.html  react.html
├── css/style.css          dizayn tokenlari + barcha stillar
├── js/
│   ├── main.js            asosiy mantiq (DOM, hodisalar)
│   ├── api.js             mock REST server + Axios'ga o'xshash api + GraphQL
│   ├── reservations.js    bron moduli (kapsulyatsiya)
│   ├── security.js        validatsiya, XSS, CSRF
│   ├── ui.js              toast, debounce, setBusy
│   ├── stats.js           lazy yuklanadigan modul
│   └── docs.js            hujjat sahifalari uchun
├── data/books.json        12 ta kitob
└── img/                   SVG muqovalar
```

## Eslatma

- Backend o'rniga brauzer ichidagi **mock server** ishlatilgan (`js/api.js`): u haqiqiy `Response` obyektlarini status kodlari bilan qaytaradi, ma'lumot `localStorage`da saqlanadi.
- `ux.html` dagi tadqiqot va test raqamlari namuna. `[Tasdiqlang]` belgisi bor joylarni o'zingiz o'tkazgan intervyu/test natijalari bilan almashtiring.
