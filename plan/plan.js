(async () => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); };
  const copy = t => navigator.clipboard.writeText(t).then(() => toast('Скопировано'), () => toast('Не удалось скопировать'));

  // ---------- key (from #k=…, remembered on this device) ----------
  let k = (location.hash.match(/k=([\w-]+)/) || [])[1];
  if (k) { localStorage.setItem('planKey', k); history.replaceState(null, '', location.pathname); }
  else k = localStorage.getItem('planKey');
  if (!k) { $('#lock').hidden = false; return; }
  const kb = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - k.length % 4) % 4)), c => c.charCodeAt(0));
  const KEY = await crypto.subtle.importKey('raw', kb, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const dec = async txt => { const raw = Uint8Array.from(atob(txt.trim()), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: raw.slice(0, 12)}, KEY, raw.slice(12)))); };
  const enc = async obj => { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, KEY, new TextEncoder().encode(JSON.stringify(obj)))); const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return b64(o); };

  // ---------- GitHub (same token as Studio: localStorage gh_token) ----------
  const OWNER = 'tsyhankovserhii13s2006-web', REPO = 'tsyhankov.com', BRANCH = 'main', PATH = 'plan/data.bin';
  const tok = () => localStorage.getItem('gh_token') || '';
  const gh = async (p, o = {}) => { const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${p}`, {...o, headers: {Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github+json', ...(o.body ? {'Content-Type': 'application/json'} : {})}}); if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; } return r.json(); };

  let D;
  try {
    const draft = localStorage.getItem('planDraft');
    if (draft) { D = await dec(draft); }
    else if (tok()) { const f = await gh(`/contents/${PATH}?ref=${BRANCH}&t=${Date.now()}`); D = await dec(atob(f.content.replace(/\n/g, ''))); }
    else D = await dec(await (await fetch('data.bin?' + Date.now())).text());
  } catch (e) {
    try { D = await dec(await (await fetch('data.bin?' + Date.now())).text()); } catch (e2) { localStorage.removeItem('planKey'); $('#lock').hidden = false; return; }
  }

  async function save(msg) {
    D.updated = new Date().toISOString().slice(0, 10);
    const txt = await enc(D);
    localStorage.setItem('planDraft', txt);
    render(); hero();
    if (!tok()) { toast('Сохранено на телефоне. Для сайта нужен токен — ⋯ → Настройки'); $('#unsaved').hidden = false; return; }
    try {
      for (let i = 0; i < 3; i++) {
        let sha; try { sha = (await gh(`/contents/${PATH}?ref=${BRANCH}&t=${Date.now()}`)).sha; } catch (e) { if (e.status !== 404) throw e; }
        try { await gh(`/contents/${PATH}`, {method: 'PUT', body: JSON.stringify({message: 'Planer: ' + msg, content: btoa(txt), sha, branch: BRANCH})}); break; }
        catch (e) { if (e.status !== 409 || i === 2) throw e; }
      }
      localStorage.removeItem('planDraft'); $('#unsaved').hidden = true; toast('Сохранено ✓');
    } catch (e) { $('#unsaved').hidden = false; toast('Не отправилось (' + e.message + '). Сохранено на телефоне'); }
  }

  // ---------- helpers ----------
  const SP = D.sports, IM = D.images;
  const ST = {acc: '✓ Можно снимать', sent: '✉ Ждём ответ', none: '○ Не писал', hard: '⛔ Сложно', done: '★ Снято', no: '✕ Отказ'};
  const WD = ['вс','пн','вт','ср','чт','пт','сб'], MON = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const MONg = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const today = new Date(); today.setHours(0,0,0,0);
  const dt = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
  const days = s => Math.round((dt(s) - today) / 864e5);
  const fmt = s => { const d = dt(s); return d.getDate() + ' ' + MONg[d.getMonth()]; };
  const range = e => e.end ? fmt(e.date) + ' – ' + fmt(e.end) : fmt(e.date) + ', ' + WD[dt(e.date).getDay()];
  const drive = m => m ? (m >= 60 ? Math.floor(m/60) + ' ч' + (m%60 ? ' ' + m%60 + ' мин' : '') : m + ' мин') : '—';
  const deDate = s => { const d = dt(s); return String(d.getDate()).padStart(2,'0') + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + d.getFullYear(); };
  const sorted = () => D.events.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||''));
  const pics = e => (e.photo ? [{src: e.photo, by: 'своё', lic: '', pg: e.photo}] : []).concat(IM[e.img] || []);
  const cpyBtn = (t, label = '⧉') => t ? `<button class="cpy" data-c="${esc(t)}" title="Скопировать">${label}</button>` : '';
  document.addEventListener('click', e => { const b = e.target.closest('.cpy'); if (b) { e.stopPropagation(); copy(b.dataset.c); } }, true);

  // ---------- hero ----------
  function hero() {
    const up = sorted().filter(e => days(e.end || e.date) >= 0);
    const n1 = up.find(e => e.status === 'acc');
    if (n1) { const n = days(n1.date); $('#next-title').textContent = n1.title;
      $('#next-sub').innerHTML = `Следующая съёмка <b>${n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'}</b> · ${esc(range(n1))}${n1.time ? ' · ' + n1.time : ''}`; }
    else $('#next-title').textContent = 'Сезон 2026/27';
    const c = s => up.filter(e => e.status === s).length;
    $('#stats').innerHTML = [['all', up.length, 'событий впереди'], ['acc', c('acc'), 'можно снимать'], ['sent', c('sent'), 'ждут ответа'], ['none', c('none'), 'ещё не писал']]
      .map(([k, n, t]) => `<div class="stat${fSt === k ? ' on' : ''}" data-st="${k}"><b>${n}</b><span>${t}</span></div>`).join('');
    $('#upd').textContent = deDate(D.updated);
  }

  // ---------- filters ----------
  let fSport = 'all', fSt = 'all', showPast = false;
  function filters() {
    const used = [...new Set(D.events.map(e => e.sport))];
    $('#filters').innerHTML = `<button class="chip${fSport === 'all' ? ' on' : ''}" data-sp="all">Все</button>` +
      used.map(s => `<button class="chip${fSport === s ? ' on' : ''}" data-sp="${s}">${SP[s].e} ${SP[s].ru}</button>`).join('') +
      `<button class="chip${showPast ? ' on' : ''}" data-past="1">Прошедшие</button><button class="chip add" data-add="1">＋ Событие</button>`;
  }
  $('#filters').onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.add) return edit(null);
    if (b.dataset.past) showPast = !showPast; else fSport = b.dataset.sp;
    filters(); render();
  };
  $('#stats').onclick = e => { const b = e.target.closest('.stat'); if (!b) return; fSt = (fSt === b.dataset.st || b.dataset.st === 'all') ? 'all' : b.dataset.st; hero(); render(); $('#filters').scrollIntoView({behavior: 'smooth'}); };

  // ---------- list ----------
  function render() {
    const list = sorted().filter(e => (fSport === 'all' || e.sport === fSport) && (fSt === 'all' || e.status === fSt) && (showPast || days(e.end || e.date) >= 0));
    const byDay = {}; list.forEach(e => (byDay[e.date] = byDay[e.date] || []).push(e));
    let html = '', lastM = '';
    Object.keys(byDay).sort().forEach(d => {
      const D0 = dt(d), m = d.slice(0, 7);
      if (m !== lastM) { lastM = m; html += `<h2 class="month">${MON[D0.getMonth()]} ${D0.getFullYear()} <small>${list.filter(e => e.date.startsWith(m)).length} событ.</small></h2>`; }
      const n = days(d);
      html += `<section class="day${n < 0 ? ' past' : ''}"><div class="date"><b>${D0.getDate()}</b><span>${WD[D0.getDay()]}</span>${n >= 0 && n <= 30 ? `<i>${n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'}</i>` : ''}</div><div class="cards">${byDay[d].map(card).join('')}</div></section>`;
    });
    $('#list').innerHTML = html || '<p style="padding:40px 0;color:var(--soft)">Ничего не найдено.</p>';
  }
  const card = e => {
    const i = pics(e)[0], nc = (e.comments || []).length;
    return `<article class="card" data-id="${e.id}">
      <div class="pic">${i ? `<img loading="lazy" src="${esc(i.src)}" alt="">` : ''}<span class="sp">${SP[e.sport]?.e || ''} ${SP[e.sport]?.ru || ''}</span><span class="st ${e.status}">${ST[e.status] || e.status}</span>
      <span class="when">${esc(e.end ? range(e) : (e.time || 'время уточнить'))}${e.tentative ? ' · дата примерная' : ''}</span></div>
      <div class="body"><div class="h3row"><h3>${esc(e.title)}</h3><button class="dots" data-menu="${e.id}" aria-label="Меню">⋯</button></div>
      <div class="meta">📍 ${esc((e.place || '').split(',').slice(-1)[0].trim())} · 🚗 ${drive(e.drive)}${nc ? ` · 💬 ${nc}` : ''}</div>
      ${nc ? `<div class="lastc">💬 ${esc(e.comments[nc - 1].t)}</div>` : ''}
      <div class="nextline"><b>Дальше:</b> ${esc(e.next)}</div></div></article>`;
  };
  $('#list').onclick = e => {
    const m = e.target.closest('[data-menu]'); if (m) { e.stopPropagation(); return menu(m, m.dataset.menu); }
    const c = e.target.closest('.card'); if (c) open(c.dataset.id);
  };

  // ---------- ⋯ menu ----------
  const pop = $('#pop');
  function menu(btn, id) {
    const e = id && D.events.find(x => x.id === id);
    const items = e ? [['edit', '✏️ Редактировать'], ['comment', '💬 Комментарий'], ['status', '🔁 Сменить статус'], ['addr', '⧉ Копировать адрес'], ['park', '🅿️ Копировать парковку'], ['ics', '📅 В календарь'], ['dup', '⎘ Дублировать'], ['del', '🗑 Удалить']]
                    : [['new', '＋ Новое событие'], ['settings', '⚙️ Настройки'], ['export', '⬇️ Скачать копию (JSON)']];
    pop.innerHTML = items.map(([a, t]) => `<button data-a="${a}">${t}</button>`).join('');
    const r = btn.getBoundingClientRect();
    pop.style.top = Math.min(innerHeight - items.length * 44 - 20, r.bottom + 6) + 'px';
    pop.style.left = Math.max(10, Math.min(innerWidth - 240, r.right - 230)) + 'px';
    pop.hidden = false;
    pop.onclick = ev => { const a = ev.target.closest('button')?.dataset.a; pop.hidden = true; if (a) act(a, e); };
  }
  document.addEventListener('click', e => { if (!pop.hidden && !e.target.closest('#pop') && !e.target.closest('[data-menu]')) pop.hidden = true; });
  $('#gmenu').onclick = e => { e.stopPropagation(); menu($('#gmenu'), null); };

  async function act(a, e) {
    if (a === 'edit') edit(e);
    else if (a === 'new') edit(null);
    else if (a === 'comment') comment(e);
    else if (a === 'addr') copy(e.place || '');
    else if (a === 'park') e.parking ? copy(e.parking) : toast('Парковка не указана — добавь через «Редактировать»');
    else if (a === 'ics') ics(e);
    else if (a === 'status') statusPick(e);
    else if (a === 'dup') { const c = JSON.parse(JSON.stringify(e)); c.id = e.id + '-' + Date.now().toString(36); c.comments = []; D.events.push(c); await save('копия ' + e.title); edit(c); }
    else if (a === 'del') { if (confirm('Удалить «' + e.title + '»?')) { D.events = D.events.filter(x => x !== e); await save('удалено ' + e.title); close(); } }
    else if (a === 'settings') settings();
    else if (a === 'export') { const b = new Blob([JSON.stringify(D, null, 1)], {type: 'application/json'}); const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'planer-' + D.updated + '.json'; l.click(); }
  }

  // ---------- sheets ----------
  const sheet = html => { $('#sheet-body').innerHTML = html; $('#sheet').classList.add('open'); $('#sheet').setAttribute('aria-hidden', 'false'); $('.sheet-card').scrollTop = 0; };
  const close = () => { $('#sheet').classList.remove('open'); $('#sheet').setAttribute('aria-hidden', 'true'); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  addEventListener('keydown', e => e.key === 'Escape' && (close(), pop.hidden = true));

  function statusPick(e) {
    sheet(`<div class="sb"><h2>Статус</h2><p class="lead">${esc(e.title)}</p><div class="stpick">${Object.entries(ST).map(([k, t]) => `<button class="pill big ${k}${e.status === k ? ' cur' : ''}" data-s="${k}">${t}</button>`).join('')}</div>
      <label class="fl">Пояснение<input id="stt" value="${esc(e.statusText)}"></label><div class="btns"><button class="btn main" id="sts">Сохранить</button></div></div>`);
    let s = e.status;
    $('.stpick').onclick = ev => { const b = ev.target.closest('[data-s]'); if (!b) return; s = b.dataset.s; document.querySelectorAll('.stpick .pill').forEach(x => x.classList.toggle('cur', x === b)); };
    $('#sts').onclick = async () => { e.status = s; e.statusText = $('#stt').value; await save('статус ' + e.title); open(e.id); };
  }

  function comment(e) {
    const list = (e.comments || []).map((c, i) => `<div class="cm"><small>${esc(c.d)}</small><p>${esc(c.t)}</p><button class="cdel" data-i="${i}">✕</button></div>`).join('');
    sheet(`<div class="sb"><h2>Комментарии</h2><p class="lead">${esc(e.title)}</p>${list || '<p class="ru">Пока нет комментариев.</p>'}
      <label class="fl">Новый комментарий<textarea id="ct" rows="4" placeholder="Например: звонил, сказали подойти к пресс-центру в 9:30"></textarea></label>
      <div class="btns"><button class="btn main" id="cs">Добавить</button><button class="btn" id="cb">← К карточке</button></div></div>`);
    setTimeout(() => $('#ct').focus(), 300);
    $('#cs').onclick = async () => { const t = $('#ct').value.trim(); if (!t) return; (e.comments = e.comments || []).push({t, d: new Date().toLocaleString('ru-RU', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})}); await save('комментарий ' + e.title); comment(e); };
    $('#cb').onclick = () => open(e.id);
    document.querySelectorAll('.cdel').forEach(b => b.onclick = async () => { if (!confirm('Удалить комментарий?')) return; e.comments.splice(+b.dataset.i, 1); await save('комментарий удалён'); comment(e); });
  }

  function edit(e) {
    const isNew = !e;
    e = e || {id: 'ev-' + Date.now().toString(36), date: new Date().toISOString().slice(0, 10), sport: 'other', status: 'none', statusText: '', title: '', contact: {}, links: {}, shoot: []};
    const c = e.contact || {};
    const f = (id, label, v, type = 'text', ph = '') => `<label class="fl">${label}<input id="f-${id}" type="${type}" value="${esc(v ?? '')}" placeholder="${esc(ph)}"></label>`;
    const t = (id, label, v, rows = 3, ph = '') => `<label class="fl">${label}<textarea id="f-${id}" rows="${rows}" placeholder="${esc(ph)}">${esc(v ?? '')}</textarea></label>`;
    sheet(`<div class="sb form"><h2>${isNew ? 'Новое событие' : 'Редактировать'}</h2>
      ${f('title', 'Название', e.title)}
      <div class="row3">${f('date', 'Дата', e.date, 'date')}${f('end', 'До (если несколько дней)', e.end, 'date')}${f('time', 'Время', e.time, 'time')}</div>
      <div class="row2"><label class="fl">Вид спорта<select id="f-sport">${Object.entries(SP).map(([k, s]) => `<option value="${k}"${k === e.sport ? ' selected' : ''}>${s.e} ${s.ru}</option>`).join('')}</select></label>
      <label class="fl">Статус<select id="f-status">${Object.entries(ST).map(([k, s]) => `<option value="${k}"${k === e.status ? ' selected' : ''}>${s}</option>`).join('')}</select></label></div>
      ${f('statusText', 'Пояснение к статусу', e.statusText)}
      ${t('what', 'Что это', e.what)}
      ${f('place', 'Адрес', e.place)}
      ${f('parking', 'Парковка', e.parking, 'text', 'адрес или описание парковки')}
      <div class="row2">${f('drive', 'Дорога, мин', e.drive, 'number')}${f('price', 'Вход', e.price)}</div>
      <h5 class="fh">Контакт</h5>
      <div class="row2">${f('cname', 'Имя', c.name)}${f('crole', 'Роль', c.role)}</div>
      <div class="row2">${f('cphone', 'Телефон', c.phone, 'tel')}${f('cemail', 'E-mail', c.email, 'email')}</div>
      ${t('next', 'Что делать дальше', e.next)}
      ${t('shoot', 'Что снимать (каждый пункт с новой строки)', (e.shoot || []).join('\n'), 4)}
      ${t('people', 'Кого снимать', e.people, 2)}
      ${t('also', 'Ещё даты / заметки', e.also, 2)}
      ${t('links', 'Ссылки (Название | https://…), каждая с новой строки', Object.entries(e.links || {}).map(([a, b]) => a + ' | ' + b).join('\n'), 3)}
      ${f('photo', 'Своё фото (ссылка на картинку)', e.photo, 'url')}
      <label class="fl">Фото-примеры<select id="f-img"><option value="">—</option>${Object.keys(IM).map(k => `<option${k === e.img ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <div class="btns"><button class="btn main" id="fs">Сохранить</button><button class="btn" data-close2>Отмена</button></div></div>`);
    document.querySelector('[data-close2]').onclick = () => isNew ? close() : open(e.id);
    $('#fs').onclick = async () => {
      const v = id => $('#f-' + id).value.trim();
      if (!v('title') || !v('date')) return toast('Нужны название и дата');
      Object.assign(e, {title: v('title'), date: v('date'), end: v('end') || undefined, time: v('time'), sport: v('sport'), status: v('status'), statusText: v('statusText'), what: v('what'), place: v('place'), parking: v('parking'),
        drive: +v('drive') || 0, price: v('price'), next: v('next'), shoot: v('shoot').split('\n').map(s => s.trim()).filter(Boolean), people: v('people'), also: v('also'), photo: v('photo'), img: v('img'),
        contact: {name: v('cname'), role: v('crole'), phone: v('cphone'), email: v('cemail')},
        links: Object.fromEntries(v('links').split('\n').map(l => l.split('|').map(s => s.trim())).filter(p => p.length === 2 && p[1]))});
      if (isNew) D.events.push(e);
      filters(); await save((isNew ? 'новое ' : 'правка ') + e.title); open(e.id);
    };
  }

  function settings() {
    sheet(`<div class="sb form"><h2>Настройки</h2>
      <p class="lead">Чтобы правки сразу попадали на сайт, нужен тот же GitHub-токен, что и в «Студии» (Contents: read &amp; write только на репозиторий tsyhankov.com). Он хранится только на этом телефоне.</p>
      <p>Токен: <b>${tok() ? 'есть ✓' : 'нет'}</b></p>
      <label class="fl">Вставить токен<input id="tk" type="password" autocomplete="off" placeholder="github_pat_…"></label>
      <div class="btns"><button class="btn main" id="tks">Сохранить токен</button>${tok() ? '<button class="btn" id="tkd">Удалить токен</button>' : ''}<a class="btn" href="../studio.html">Открыть Студию ↗</a></div>
      ${localStorage.getItem('planDraft') ? '<div class="box"><h5>Есть неотправленные правки</h5><div class="btns"><button class="btn main" id="rs">Отправить сейчас</button><button class="btn" id="rd">Сбросить правки</button></div></div>' : ''}</div>`);
    $('#tks').onclick = () => { const v = $('#tk').value.trim(); if (!v) return; localStorage.setItem('gh_token', v); toast('Токен сохранён'); settings(); };
    $('#tkd') && ($('#tkd').onclick = () => { localStorage.removeItem('gh_token'); settings(); });
    $('#rs') && ($('#rs').onclick = () => save('отправка правок'));
    $('#rd') && ($('#rd').onclick = () => { if (confirm('Сбросить неотправленные правки?')) { localStorage.removeItem('planDraft'); location.reload(); } });
  }
  $('#unsaved').onclick = settings;

  // ---------- letters ----------
  const SIG = '\n\nSerhii Tsyhankov\nFotograf · tsyhankov.com\nfoto@tsyhankov.com';
  function letter(e) {
    const d = deDate(e.date), first = (e.contact?.name || '').split(' ')[0];
    if (e.status === 'none') return {subj: `Foto-Akkreditierung am ${d}`,
      de: `Sehr geehrte Damen und Herren,\n\nmein Name ist Serhii Tsyhankov, ich bin Sportfotograf aus Salzkotten (Kreis Paderborn). Gerne würde ich am ${d} bei Ihrer Veranstaltung (${(e.place || '').split(',')[0]}) fotografieren.\n\nSie erhalten eine Auswahl der Bilder innerhalb von 48 Stunden – kostenlos zur Nutzung für Website, Presse und Social Media.\n\nPortfolio: https://tsyhankov.com\n\nWäre eine Foto-Akkreditierung möglich? Für Rückfragen stehe ich gerne zur Verfügung.\n\nMit freundlichen Grüßen` + SIG,
      ru: 'Перевод: представляюсь, хочу снимать на вашем событии, дам подборку фото за 48 часов бесплатно, ссылка на портфолио, прошу аккредитацию.'};
    if (e.status === 'sent') return {subj: `Nachfrage: Foto-Akkreditierung am ${d}`,
      de: `Sehr geehrte Damen und Herren,\n\nich hatte Ihnen am ${e.sentDate || '…'} wegen einer Foto-Akkreditierung für den ${d} geschrieben und wollte kurz nachfragen, ob das möglich ist.\n\nMeine Arbeiten finden Sie unter https://tsyhankov.com – die Bilder stelle ich Ihnen gerne kostenlos zur Verfügung.\n\nVielen Dank und viele Grüße` + SIG,
      ru: 'Перевод: напоминаю о письме про аккредитацию на эту дату, портфолио по ссылке, фото бесплатно.'};
    if (e.status === 'acc') return {subj: `Kurze Bestätigung für den ${d}`,
      de: `Hallo${first ? ' ' + first : ''},\n\nkurze Bestätigung: Ich komme am ${d}${e.time ? ' gegen ' + e.time : ''} zum Fotografieren. Gibt es etwas, das ich beachten soll (Treffpunkt, Weste, Bereiche)?\n\nViele Grüße` + SIG,
      ru: 'Перевод: подтверждаю, что приеду в этот день, спрашиваю, на что обратить внимание (место встречи, жилет, зоны).'};
    return null;
  }

  // ---------- detail ----------
  function open(id) {
    const e = D.events.find(x => x.id === id); if (!e) return close();
    const L = letter(e), c = e.contact || {};
    const gal = pics(e).map(i => `<figure><img src="${esc(i.src)}" alt=""><figcaption>${i.lic ? `© <a href="${esc(i.pg)}" target="_blank" rel="noopener">${esc(i.by)}</a> · ${esc(i.lic)}` : 'твоё фото'}</figcaption></figure>`).join('');
    const links = Object.entries(e.links || {}).map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('');
    const mail = L && c.email ? `mailto:${c.email}?subject=${encodeURIComponent(L.subj)}&body=${encodeURIComponent(L.de)}` : '';
    const route = q => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(D.home)}&destination=${encodeURIComponent(q)}`;
    const cms = (e.comments || []).map(x => `<div class="cm"><small>${esc(x.d)}</small><p>${esc(x.t)}</p></div>`).join('');
    sheet(`${gal ? `<div class="gal">${gal}</div><p class="galnote">Примеры с прошлых лет / похожих событий — свайп →</p>` : ''}
      <div class="sb">
        <div class="top"><span class="pill">${SP[e.sport]?.e || ''} ${SP[e.sport]?.ru || ''}</span><button class="pill ${e.status}" id="o-st">${ST[e.status] || e.status}</button>${e.tentative ? '<span class="pill">дата примерная</span>' : ''}<button class="dots big" data-menu2="1" aria-label="Меню">⋯</button></div>
        <h2>${esc(e.title)}</h2>
        ${e.what ? `<p class="lead">${esc(e.what)}</p>` : ''}
        <div class="facts">
          <div class="fact"><small>Когда</small><b>${esc(range(e))}${e.time ? ' · ' + e.time : ''}</b></div>
          <div class="fact"><small>Дорога</small><b>🚗 ${drive(e.drive)} из ${esc(D.home)}</b></div>
          ${e.price ? `<div class="fact"><small>Вход</small><b>${esc(e.price)}</b></div>` : ''}
        </div>
        <div class="box"><h5>Адрес</h5><div class="line"><span>${esc(e.place || '—')}</span>${cpyBtn(e.place, '⧉ Копировать')}</div>
          <h5 style="margin-top:12px">Парковка</h5><div class="line"><span>${e.parking ? esc(e.parking) : '<i class="ru">не указана — ⋯ → Редактировать</i>'}</span>${cpyBtn(e.parking, '⧉ Копировать')}</div>
          <div class="btns"><a class="btn main" href="${route(e.parking || e.place)}" target="_blank" rel="noopener">🧭 Маршрут${e.parking ? ' к парковке' : ''}</a></div></div>
        <div class="box next"><h5>Что делать дальше</h5><p>${esc(e.next || '—')}</p><p style="opacity:.75;margin-top:6px;font-size:13px">Статус: ${esc(e.statusText || '')}</p></div>
        <div class="box contact"><h5>Контакт</h5><p><b>${esc(c.name || '—')}</b>${c.role ? ' · ' + esc(c.role) : ''}</p>
          ${c.phone ? `<div class="line"><a href="tel:${esc(c.phone.replace(/\s/g, ''))}">📞 ${esc(c.phone)}</a>${cpyBtn(c.phone)}</div>` : ''}
          ${c.email ? `<div class="line"><a href="mailto:${esc(c.email)}">✉ ${esc(c.email)}</a>${cpyBtn(c.email)}</div>` : ''}</div>
        <div class="box"><h5>Комментарии</h5>${cms || '<p class="ru">Нет комментариев.</p>'}<div class="btns"><button class="btn" id="o-cm">💬 Добавить комментарий</button></div></div>
        ${L ? `<div class="box"><h5>Готовое письмо (DE)</h5>
          <div class="line"><span><b>Betreff:</b> ${esc(L.subj)}</span>${cpyBtn(L.subj)}</div>
          <div class="letter">${esc(L.de)}</div><p class="ru">${esc(L.ru)}</p>
          <div class="btns">${mail ? `<a class="btn main" href="${mail}">✉ Открыть в почте</a>` : ''}${cpyBtn(L.de, '⧉ Копировать текст')}${cpyBtn(L.subj + '\n\n' + L.de, '⧉ Тема + текст')}</div></div>` : ''}
        ${(e.shoot || []).length ? `<div class="box"><h5>Что снимать</h5><ul>${e.shoot.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
        ${e.people ? `<div class="box"><h5>Кого снимать</h5><p>${esc(e.people)}</p></div>` : ''}
        ${e.also ? `<div class="box"><h5>Ещё даты / заметки</h5><p>${esc(e.also)}</p></div>` : ''}
        <div class="btns"><button class="btn" id="o-ed">✏️ Редактировать</button><button class="btn" id="o-ics">📅 В календарь</button>${links}</div>
      </div>`);
    $('#o-ed').onclick = () => edit(e); $('#o-cm').onclick = () => comment(e); $('#o-ics').onclick = () => ics(e); $('#o-st').onclick = () => statusPick(e);
    document.querySelector('[data-menu2]').onclick = ev => { ev.stopPropagation(); menu(ev.currentTarget, e.id); };
  }

  function ics(e) {
    const d = e.date.replace(/-/g, ''), t = (e.time || '').replace(':', '');
    const nx = s => { const x = dt(s); x.setDate(x.getDate() + 1); return x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0'); };
    const when = t ? `DTSTART;TZID=Europe/Berlin:${d}T${t}00\nDTEND;TZID=Europe/Berlin:${d}T${String(Math.min(23, +t.slice(0, 2) + 4)).padStart(2, '0')}${t.slice(2)}00` : `DTSTART;VALUE=DATE:${d}\nDTEND;VALUE=DATE:${nx(e.end || e.date)}`;
    const q = s => String(s || '').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, ' ');
    const body = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//tsyhankov//planer//RU\nBEGIN:VEVENT\nUID:${e.id}@tsyhankov.com\nDTSTAMP:20261214T000000Z\n${when}\nSUMMARY:📷 ${q(e.title)}\nLOCATION:${q(e.place)}\nDESCRIPTION:${q((e.next || '') + ' | ' + (e.statusText || '') + (e.parking ? ' | Парковка: ' + e.parking : ''))}\nBEGIN:VALARM\nTRIGGER:-P1D\nACTION:DISPLAY\nDESCRIPTION:Завтра съёмка\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body.replace(/\n/g, '\r\n')], {type: 'text/calendar'})); a.download = e.id + '.ics'; a.click();
  }

  // ---------- people ----------
  $('#people').innerHTML = `<h2>Контакты в танцах</h2><div class="pgrid">` + (D.contacts || []).map(p =>
    `<div class="pcard"><h4>${esc(p.name)}</h4><p>${esc(p.note)}</p><a href="${esc(p.ig)}" target="_blank" rel="noopener">Instagram ↗</a>${p.ig2 ? `<a href="${esc(p.ig2)}" target="_blank" rel="noopener">Партнёр ↗</a>` : ''}</div>`).join('') + `</div>`;

  if (localStorage.getItem('planDraft')) $('#unsaved').hidden = false;
  filters(); hero(); render();
})();
