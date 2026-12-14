(async () => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1800); };

  // ---- key: from #k=… (saved on this device) ----
  let k = (location.hash.match(/k=([\w-]+)/) || [])[1];
  if (k) { localStorage.setItem('planKey', k); history.replaceState(null, '', location.pathname); }
  else k = localStorage.getItem('planKey');
  if (!k) { $('#lock').hidden = false; return; }

  let D;
  try {
    const raw = Uint8Array.from(atob((await (await fetch('data.bin?' + Date.now())).text()).trim()), c => c.charCodeAt(0));
    const kb = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - k.length % 4) % 4)), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', kb, 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: raw.slice(0, 12)}, key, raw.slice(12));
    D = JSON.parse(new TextDecoder().decode(pt));
  } catch (e) { localStorage.removeItem('planKey'); $('#lock').hidden = false; return; }

  const SP = D.sports, IM = D.images;
  const ST = {acc: '✓ Можно снимать', sent: '✉ Ждём ответ', none: '○ Не писал', hard: '⛔ Сложно'};
  const WD = ['вс','пн','вт','ср','чт','пт','сб'], MON = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const MONg = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const today = new Date(); today.setHours(0,0,0,0);
  const dt = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
  const days = s => Math.round((dt(s) - today) / 864e5);
  const fmt = s => { const d = dt(s); return d.getDate() + ' ' + MONg[d.getMonth()]; };
  const range = e => e.end ? fmt(e.date) + ' – ' + fmt(e.end) : fmt(e.date) + ', ' + WD[dt(e.date).getDay()];
  const drive = m => m ? (m >= 60 ? Math.floor(m/60) + ' ч ' + (m%60 ? m%60 + ' мин' : '') : m + ' мин') : '';
  const deDate = s => { const d = dt(s); return String(d.getDate()).padStart(2,'0') + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + d.getFullYear(); };
  const ev = D.events.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||''));
  const img = e => (IM[e.img] || [])[0];

  // ---- hero ----
  const upcoming = ev.filter(e => days(e.end || e.date) >= 0);
  const nextAcc = upcoming.find(e => e.status === 'acc');
  if (nextAcc) {
    const n = days(nextAcc.date);
    $('#next-title').textContent = nextAcc.title;
    $('#next-sub').innerHTML = `Следующая съёмка <b>${n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'}</b> · ${esc(range(nextAcc))}${nextAcc.time ? ' · ' + nextAcc.time : ''}`;
  } else $('#next-title').textContent = 'Сезон 2026/27';
  const cnt = s => upcoming.filter(e => e.status === s).length;
  $('#stats').innerHTML = [['all', upcoming.length, 'событий впереди'], ['acc', cnt('acc'), 'можно снимать'], ['sent', cnt('sent'), 'ждут ответа'], ['none', cnt('none'), 'ещё не писал']]
    .map(([k, n, t]) => `<div class="stat" data-st="${k}"><b>${n}</b><span>${t}</span></div>`).join('');
  $('#upd').textContent = deDate(D.updated);

  // ---- filters ----
  let fSport = 'all', fSt = 'all', showPast = false;
  const used = [...new Set(ev.map(e => e.sport))];
  $('#filters').innerHTML = `<button class="chip on" data-sp="all">Все</button>` +
    used.map(s => `<button class="chip" data-sp="${s}">${SP[s].e} ${SP[s].ru}</button>`).join('') +
    `<button class="chip" data-past="1">Прошедшие</button>`;
  $('#filters').onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.past) { showPast = !showPast; b.classList.toggle('on', showPast); }
    else { fSport = b.dataset.sp; document.querySelectorAll('[data-sp]').forEach(c => c.classList.toggle('on', c === b)); }
    render();
  };
  $('#stats').onclick = e => {
    const b = e.target.closest('.stat'); if (!b) return;
    fSt = fSt === b.dataset.st || b.dataset.st === 'all' ? 'all' : b.dataset.st;
    document.querySelectorAll('.stat').forEach(s => s.classList.toggle('on', s.dataset.st === fSt && fSt !== 'all'));
    render(); $('#filters').scrollIntoView({behavior: 'smooth'});
  };

  // ---- list ----
  function render() {
    const list = ev.filter(e => (fSport === 'all' || e.sport === fSport) && (fSt === 'all' || e.status === fSt) && (showPast || days(e.end || e.date) >= 0));
    const byDay = {};
    list.forEach(e => (byDay[e.date] = byDay[e.date] || []).push(e));
    let html = '', lastM = '';
    Object.keys(byDay).sort().forEach(d => {
      const D0 = dt(d), m = D0.getFullYear() + '-' + D0.getMonth();
      if (m !== lastM) { lastM = m; const n = list.filter(e => e.date.startsWith(d.slice(0, 7))).length; html += `<h2 class="month">${MON[D0.getMonth()]} ${D0.getFullYear()} <small>${n} событ.</small></h2>`; }
      const n = days(d);
      html += `<section class="day${n < 0 ? ' past' : ''}"><div class="date"><b>${D0.getDate()}</b><span>${WD[D0.getDay()]}</span>${n >= 0 && n <= 30 ? `<i>${n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'}</i>` : ''}</div><div class="cards">` +
        byDay[d].map(card).join('') + `</div></section>`;
    });
    $('#list').innerHTML = html || '<p style="padding:40px 0;color:var(--soft)">Ничего не найдено.</p>';
  }
  const card = e => {
    const i = img(e);
    return `<article class="card" data-id="${e.id}">
      <div class="pic">${i ? `<img loading="lazy" src="${esc(i.src)}" alt="">` : ''}<span class="sp">${SP[e.sport].e} ${SP[e.sport].ru}</span><span class="st ${e.status}">${ST[e.status]}</span>
      <span class="when">${esc(e.end ? range(e) : (e.time || 'время уточнить'))}${e.tentative ? ' · дата примерная' : ''}</span></div>
      <div class="body"><h3>${esc(e.title)}</h3><div class="meta">📍 ${esc(e.place.split(',').slice(-1)[0].trim())} · 🚗 ${drive(e.drive)}</div>
      <div class="nextline"><b>Дальше:</b> ${esc(e.next)}</div></div></article>`;
  };
  $('#list').onclick = e => { const c = e.target.closest('.card'); if (c) open(c.dataset.id); };

  // ---- letters ----
  const SIG = '\n\nMit freundlichen Grüßen\nSerhii Tsyhankov\nFotograf · tsyhankov.com\nfoto@tsyhankov.com';
  function letter(e) {
    const d = deDate(e.date);
    if (e.status === 'none') return {subj: `Foto-Akkreditierung – ${e.title.split('—')[0].trim()} am ${d}`,
      de: `Sehr geehrte Damen und Herren,\n\nmein Name ist Serhii Tsyhankov, ich bin Sportfotograf aus Salzkotten (Kreis Paderborn). Gerne würde ich am ${d} bei Ihrer Veranstaltung (${e.place.split(',')[0]}) fotografieren.\n\nSie erhalten eine Auswahl der Bilder innerhalb von 48 Stunden – kostenlos zur Nutzung für Website, Presse und Social Media.\n\nPortfolio: https://tsyhankov.com\n\nWäre eine Foto-Akkreditierung möglich? Für Rückfragen stehe ich gerne zur Verfügung.` + SIG,
      ru: 'Перевод: представляюсь, хочу снимать на вашем событии, дам подборку фото за 48 часов бесплатно, ссылка на портфолио, прошу аккредитацию.'};
    if (e.status === 'sent') return {subj: `Nachfrage: Foto-Akkreditierung am ${d}`,
      de: `Sehr geehrte Damen und Herren,\n\nich hatte Ihnen am ${e.sentDate || '…'} wegen einer Foto-Akkreditierung für den ${d} geschrieben und wollte kurz nachfragen, ob das möglich ist.\n\nMeine Arbeiten finden Sie unter https://tsyhankov.com – die Bilder stelle ich Ihnen gerne kostenlos zur Verfügung.\n\nVielen Dank und viele Grüße` + SIG.replace('\n\nMit freundlichen Grüßen', ''),
      ru: 'Перевод: напоминаю о письме про аккредитацию на эту дату, портфолио по ссылке, фото бесплатно.'};
    if (e.status === 'acc') return {subj: `Kurze Bestätigung für den ${d}`,
      de: `Hallo${e.contact && e.contact.name ? ' ' + e.contact.name.split(' ')[0] : ''},\n\nkurze Bestätigung: Ich komme am ${d}${e.time ? ' gegen ' + e.time : ''} zum Fotografieren. Gibt es etwas, das ich beachten soll (Treffpunkt, Weste, Bereiche)?\n\nViele Grüße` + SIG.replace('\n\nMit freundlichen Grüßen', ''),
      ru: 'Перевод: подтверждаю, что приеду в этот день, спрашиваю, на что обратить внимание (место встречи, жилет, зоны).'};
    return null;
  }

  // ---- detail sheet ----
  function open(id) {
    const e = ev.find(x => x.id === id), L = letter(e), c = e.contact || {};
    const gal = (IM[e.img] || []).map(i => `<figure><img src="${esc(i.src)}" alt=""><figcaption>© <a href="${esc(i.pg)}" target="_blank" rel="noopener">${esc(i.by)}</a> · ${esc(i.lic)}</figcaption></figure>`).join('');
    const links = Object.entries(e.links || {}).map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('');
    const mail = L && c.email ? `mailto:${c.email}?subject=${encodeURIComponent(L.subj)}&body=${encodeURIComponent(L.de)}` : '';
    $('#sheet-body').innerHTML = `
      <div class="gal">${gal}</div>
      <p class="galnote">Примеры с прошлых лет / похожих событий — свайп →</p>
      <div class="sb">
        <div class="top"><span class="pill">${SP[e.sport].e} ${SP[e.sport].ru}</span><span class="pill ${e.status}">${ST[e.status]}</span>${e.tentative ? '<span class="pill">дата примерная</span>' : ''}</div>
        <h2>${esc(e.title)}</h2>
        <p class="lead">${esc(e.what)}</p>
        <div class="facts">
          <div class="fact"><small>Когда</small><b>${esc(range(e))}${e.time ? ' · ' + e.time : ''}</b></div>
          <div class="fact"><small>Где</small><b>${esc(e.place)}</b></div>
          <div class="fact"><small>Дорога</small><b>🚗 ${drive(e.drive)} из ${esc(D.home)}</b></div>
          ${e.price ? `<div class="fact"><small>Вход</small><b>${esc(e.price)}</b></div>` : ''}
        </div>
        <div class="box next"><h5>Что делать дальше</h5><p>${esc(e.next)}</p><p style="opacity:.75;margin-top:6px;font-size:13px">Статус: ${esc(e.statusText)}</p></div>
        <div class="box contact"><h5>Контакт</h5><p><b>${esc(c.name || '—')}</b>${c.role ? ' · ' + esc(c.role) : ''}</p>
          ${c.phone ? `<p>📞 <a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a></p>` : ''}${c.email ? `<p>✉ <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ''}</div>
        ${L ? `<div class="box"><h5>Готовое письмо (DE)</h5><div class="letter" id="ltr"><b>Betreff:</b> ${esc(L.subj)}\n\n${esc(L.de)}</div><p class="ru">${esc(L.ru)}</p>
          <div class="btns">${mail ? `<a class="btn main" href="${mail}">✉ Открыть в почте</a>` : ''}<button class="btn" id="cp">⧉ Скопировать</button></div></div>` : ''}
        <div class="box"><h5>Что снимать</h5><ul>${(e.shoot || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
        ${e.people ? `<div class="box"><h5>Кого снимать</h5><p>${esc(e.people)}</p></div>` : ''}
        ${e.also ? `<div class="box"><h5>Ещё даты</h5><p>${esc(e.also)}</p></div>` : ''}
        <div class="btns">
          <a class="btn main" href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(D.home)}&destination=${encodeURIComponent(e.place)}" target="_blank" rel="noopener">🧭 Маршрут</a>
          <button class="btn" id="ics">📅 В календарь</button>${links}
        </div>
      </div>`;
    $('#sheet').classList.add('open'); $('#sheet').setAttribute('aria-hidden', 'false');
    $('.sheet-card').scrollTop = 0;
    const cp = $('#cp'); if (cp) cp.onclick = () => navigator.clipboard.writeText(L.subj + '\n\n' + L.de).then(() => toast('Текст скопирован'));
    $('#ics').onclick = () => ics(e);
  }
  const close = () => { $('#sheet').classList.remove('open'); $('#sheet').setAttribute('aria-hidden', 'true'); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  addEventListener('keydown', e => e.key === 'Escape' && close());

  function ics(e) {
    const d = e.date.replace(/-/g, ''), t = (e.time || '').replace(':', '');
    const endD = (e.end || e.date).replace(/-/g, '');
    const nx = s => { const x = dt(s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6)); x.setDate(x.getDate()+1); return x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0'); };
    const when = t ? `DTSTART;TZID=Europe/Berlin:${d}T${t}00\nDTEND;TZID=Europe/Berlin:${d}T${String(Math.min(23, +t.slice(0,2) + 4)).padStart(2,'0')}${t.slice(2)}00`
                   : `DTSTART;VALUE=DATE:${d}\nDTEND;VALUE=DATE:${nx(endD)}`;
    const body = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//tsyhankov//planer//RU\nBEGIN:VEVENT\nUID:${e.id}@tsyhankov.com\nDTSTAMP:20261214T000000Z\n${when}\nSUMMARY:📷 ${e.title}\nLOCATION:${e.place.replace(/,/g, '\\,')}\nDESCRIPTION:${(e.next + ' | ' + e.statusText).replace(/,/g, '\\,')}\nBEGIN:VALARM\nTRIGGER:-P1D\nACTION:DISPLAY\nDESCRIPTION:Завтра съёмка\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body.replace(/\n/g, '\r\n')], {type: 'text/calendar'})); a.download = e.id + '.ics'; a.click();
  }

  // ---- people ----
  $('#people').innerHTML = `<h2>Контакты в танцах</h2><div class="pgrid">` + D.contacts.map(p =>
    `<div class="pcard"><h4>${esc(p.name)}</h4><p>${esc(p.note)}</p><a href="${esc(p.ig)}" target="_blank" rel="noopener">Instagram ↗</a>${p.ig2 ? `<a href="${esc(p.ig2)}" target="_blank" rel="noopener">Партнёр ↗</a>` : ''}</div>`).join('') + `</div>`;

  render();
})();
