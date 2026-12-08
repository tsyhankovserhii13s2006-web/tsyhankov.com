// Languages: de (default), en, ru, uk. Elements with data-i18n="key" get their text replaced.
const I18N = {
  de: {
    menu: 'Menü', lang_name: 'Deutsch',
    backstage_title: 'Backstage',
    view_project: 'Projekt ansehen', all_projects: 'Alle Projekte', fullscreen: 'Vollbild', photos_word: 'Fotos',
    tagline: "Sport- und Eventfotografie aus Paderborn.", cta: 'Anfrage senden',
    nav_portfolio: 'Portfolio', nav_about: 'Über mich', nav_gear: 'Technik', nav_contact: 'Kontakt',
    role: 'Fotograf · Paderborn',
    about_title: 'Über mich',
    about: "Ich bin Fotograf aus Paderborn und fotografiere Sport, Veranstaltungen und Menschen – für Vereine, Organisationen, Unternehmen und private Kunden. Seit über fünf Jahren arbeite ich in der Reportagefotografie und leite ein Medienteam, das Fotografie und Live-Übertragungen internationaler Jugendkonferenzen verantwortet. Ich arbeite mit professioneller Nikon-Ausrüstung.",
    contact_title: 'Kontakt', contact_lead: 'Für Anfragen und Termine:',
    place: 'Paderborn · NRW · deutschlandweit',
    all: 'Alle', cat_Sport: 'Sport', cat_Events: 'Events', cat_Menschen: 'Menschen',
    gear_title: 'Technik', gear_lead: 'Damit fotografiere ich.',
    g_z9: 'Hauptkamera: schnell, lautlos – gebaut für Sport.',
    g_z6: 'Zweitkamera, stark bei wenig Licht.',
    g_70200: 'Sport und Bühne, auch in der Halle.',
    g_180600: 'Große Distanz: Rennbahn, Fußball, Natur.',
    g_2470: 'Events, Reportage, Menschen.',
    g_50: 'Lichtstark für Abend und Nacht.',
    alt: 'Foto von Serhii Tsyhankov'
  },
  en: {
    menu: 'Menu', lang_name: 'English',
    backstage_title: 'Behind the scenes',
    view_project: 'View project', all_projects: 'All projects', fullscreen: 'Full screen', photos_word: 'photos',
    tagline: "Sports and event photography from Paderborn.", cta: 'Send an enquiry',
    nav_portfolio: 'Portfolio', nav_about: 'About', nav_gear: 'Gear', nav_contact: 'Contact',
    role: 'Photographer · Paderborn',
    about_title: 'About',
    about: "I am a photographer based in Paderborn, Germany, covering sport, events and people for clubs, organisations, companies and private clients. I have more than five years of experience in reportage photography and lead a media team responsible for photography and live streaming at international youth conferences. I work with professional Nikon equipment.",
    contact_title: 'Contact', contact_lead: 'For enquiries and bookings:',
    place: 'Paderborn · NRW · all over Germany',
    all: 'All', cat_Sport: 'Sport', cat_Events: 'Events', cat_Menschen: 'People',
    gear_title: 'Gear', gear_lead: 'What I shoot with.',
    g_z9: 'Main body: fast, silent – built for sport.',
    g_z6: 'Second body, great in low light.',
    g_70200: 'Sport and stage, even indoors.',
    g_180600: 'Long reach: racetrack, football, wildlife.',
    g_2470: 'Events, reportage, people.',
    g_50: 'Fast lens for evening and night.',
    alt: 'Photo by Serhii Tsyhankov'
  },
  ru: {
    menu: 'Меню', lang_name: 'Русский',
    backstage_title: 'Бэкстейдж',
    view_project: 'Смотреть проект', all_projects: 'Все проекты', fullscreen: 'На весь экран', photos_word: 'фото',
    tagline: "Спортивная и репортажная фотография. Падерборн.", cta: 'Написать мне',
    nav_portfolio: 'Портфолио', nav_about: 'Обо мне', nav_gear: 'Техника', nav_contact: 'Контакты',
    role: 'Фотограф · Падерборн',
    about_title: 'Обо мне',
    about: "Я фотограф из Падерборна. Снимаю спорт, мероприятия и людей — для клубов, организаций, компаний и частных клиентов. Более пяти лет работаю в репортажной фотографии и руковожу медиакомандой, которая отвечает за фотосъёмку и прямые трансляции международных молодёжных конференций. Работаю на профессиональной технике Nikon.",
    contact_title: 'Контакты', contact_lead: 'Для запросов и съёмок:',
    place: 'Падерборн · NRW · по всей Германии',
    all: 'Все', cat_Sport: 'Спорт', cat_Events: 'Мероприятия', cat_Menschen: 'Люди',
    gear_title: 'Техника', gear_lead: 'На что я снимаю.',
    g_z9: 'Основная камера: быстрая, бесшумная — для спорта.',
    g_z6: 'Вторая камера, хороша при слабом свете.',
    g_70200: 'Спорт и сцена, в том числе в зале.',
    g_180600: 'Дальние дистанции: скачки, футбол, природа.',
    g_2470: 'Мероприятия, репортаж, люди.',
    g_50: 'Светосильный — для вечера и ночи.',
    alt: 'Фото: Сергей Цыганков'
  },
  uk: {
    menu: 'Меню', lang_name: 'Українська',
    backstage_title: 'Бекстейдж',
    view_project: 'Дивитися проєкт', all_projects: 'Усі проєкти', fullscreen: 'На весь екран', photos_word: 'фото',
    tagline: "Спортивна та репортажна фотографія. Падерборн.", cta: 'Написати мені',
    nav_portfolio: 'Портфоліо', nav_about: 'Про мене', nav_gear: 'Техніка', nav_contact: 'Контакти',
    role: 'Фотограф · Падерборн',
    about_title: 'Про мене',
    about: "Я фотограф із Падерборна. Знімаю спорт, заходи та людей — для клубів, організацій, компаній і приватних клієнтів. Понад п'ять років працюю в репортажній фотографії та керую медіакомандою, яка відповідає за фотозйомку і прямі трансляції міжнародних молодіжних конференцій. Працюю на професійній техніці Nikon.",
    contact_title: 'Контакти', contact_lead: 'Для запитів і зйомок:',
    place: 'Падерборн · NRW · по всій Німеччині',
    all: 'Усі', cat_Sport: 'Спорт', cat_Events: 'Події', cat_Menschen: 'Люди',
    gear_title: 'Техніка', gear_lead: 'На що я знімаю.',
    g_z9: 'Основна камера: швидка, безшумна — для спорту.',
    g_z6: 'Друга камера, добра при слабкому світлі.',
    g_70200: 'Спорт і сцена, зокрема в залі.',
    g_180600: 'Далекі дистанції: перегони, футбол, природа.',
    g_2470: 'Події, репортаж, люди.',
    g_50: 'Світлосильний — для вечора й ночі.',
    alt: 'Фото: Сергій Циганков'
  }
};
const LANGS = ['de', 'en', 'ru', 'uk'];
const NAMES = {de: 'Serhii Tsyhankov', en: 'Serhii Tsyhankov', ru: 'Сергей Цыганков', uk: 'Сергій Циганков'};

function pickLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  const s = localStorage.getItem('lang');
  if (LANGS.includes(s)) return s;
  const b = (navigator.language || 'de').slice(0, 2);
  return LANGS.includes(b) ? b : 'de';
}
let LANG = pickLang();
const t = k => (I18N[LANG] && I18N[LANG][k]) || I18N.de[k] || k;

// round flags (simple, drawn as SVG)
const FLAG = {
  de: '<rect width="24" height="8" fill="#111"/><rect y="8" width="24" height="8" fill="#DD0000"/><rect y="16" width="24" height="8" fill="#FFCE00"/>',
  uk: '<rect width="24" height="12" fill="#0057B7"/><rect y="12" width="24" height="12" fill="#FFD700"/>',
  ru: '<rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#0039A6"/><rect y="16" width="24" height="8" fill="#D52B1E"/>',
  en: '<rect width="24" height="24" fill="#012169"/><path d="M0 0L24 24M24 0L0 24" stroke="#fff" stroke-width="5"/><path d="M0 0L24 24M24 0L0 24" stroke="#C8102E" stroke-width="1.6"/><path d="M12 0V24M0 12H24" stroke="#fff" stroke-width="7"/><path d="M12 0V24M0 12H24" stroke="#C8102E" stroke-width="4"/>'
};
const LNAME = {de: 'Deutsch', en: 'English', ru: 'Русский', uk: 'Українська'};
const flag = l => `<svg class="flag" viewBox="0 0 24 24"><clipPath id="c-${l}"><circle cx="12" cy="12" r="12"/></clipPath><g clip-path="url(#c-${l})">${FLAG[l]}</g></svg>`;

function applyLang(l) {
  LANG = l; localStorage.setItem('lang', l);
  document.documentElement.lang = l;
  document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  document.querySelectorAll('[data-name]').forEach(e => e.textContent = NAMES[l]);
  document.querySelectorAll('.lang-btn').forEach(b => b.innerHTML = flag(l));
  document.querySelectorAll('.lang-pop button').forEach(b => b.classList.toggle('on', b.dataset.l === l));
  document.dispatchEvent(new Event('langchange'));
}

// header: ☰ menu (left) · wordmark (centre) · round flag (right)
function buildHeader() {
  const bar = document.querySelector('.bar'); if (!bar) return;
  const nav = bar.querySelector('nav.main'), langs = bar.querySelector('.langs');
  const burger = document.createElement('button');
  burger.className = 'burger'; burger.setAttribute('aria-label', 'Menu');
  burger.innerHTML = '<i></i><i></i><i></i>';
  bar.insertBefore(burger, bar.firstChild);
  const drawer = document.createElement('div');
  drawer.className = 'drawer'; drawer.innerHTML = '<div class="shade"></div><aside><button class="close" aria-label="close"><i></i><i></i></button><p class="eyebrow" data-i18n="menu"></p></aside>';
  const aside = drawer.querySelector('aside');
  if (nav) { nav.className = 'dnav'; aside.appendChild(nav); }
  const dl = document.createElement('div'); dl.className = 'dlangs';
  LANGS.forEach(l => { const b = document.createElement('button'); b.dataset.l = l; b.innerHTML = flag(l) + '<span>' + LNAME[l] + '</span>'; b.onclick = () => { applyLang(l); close(); }; dl.appendChild(b); });
  aside.appendChild(dl);
  document.body.appendChild(drawer);
  const open = () => { drawer.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const close = () => { drawer.classList.remove('open'); document.body.style.overflow = ''; };
  burger.onclick = open;
  drawer.querySelector('.shade').onclick = close;
  drawer.querySelector('.close').onclick = close;
  aside.querySelectorAll('.dnav a').forEach(a => a.addEventListener('click', close));
  addEventListener('keydown', e => { if (e.key === 'Escape') { close(); if (pop) pop.classList.remove('open'); } });
  if (langs) {
    langs.innerHTML = '<button class="lang-btn" aria-label="Language"></button><div class="lang-pop"></div>';
    var pop = langs.querySelector('.lang-pop');
    LANGS.forEach(l => { const b = document.createElement('button'); b.dataset.l = l; b.innerHTML = flag(l) + '<span>' + LNAME[l] + '</span>'; b.onclick = () => { applyLang(l); pop.classList.remove('open'); }; pop.appendChild(b); });
    langs.querySelector('.lang-btn').onclick = e => { e.stopPropagation(); pop.classList.toggle('open'); };
    document.addEventListener('click', e => { if (!langs.contains(e.target)) pop.classList.remove('open'); });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  buildHeader();
  const y = document.getElementById('y'); if (y) y.textContent = new Date().getFullYear();
  applyLang(LANG);
});
