// Private portfolio: every file is AES-256-GCM encrypted (the repo is public).
// Opens with the key in the link (#k=…) or with the password (PBKDF2 unwraps the same key).
(async () => {
  const L = {
    de: {c: 'Preise', t: 'Privates Portfolio', n: 'Nur für Sie. Bitte nicht weitergeben.', p: 'Passwort', o: 'Öffnen', e: 'Passwort stimmt nicht.', w: 'Hochzeiten', f: 'Familien', x: 'Bitte neu laden.'},
    en: {c: 'Prices', t: 'Private portfolio', n: 'For you only. Please do not share.', p: 'Password', o: 'Open', e: 'Wrong password.', w: 'Weddings', f: 'Families', x: 'Please reload.'},
    ru: {c: 'Цены', t: 'Закрытое портфолио', n: 'Только для вас. Пожалуйста, не пересылайте.', p: 'Пароль', o: 'Открыть', e: 'Пароль не подходит.', w: 'Свадьбы', f: 'Семейные', x: 'Обновите страницу.'},
    uk: {c: 'Ціни', t: 'Закрите портфоліо', n: 'Тільки для вас. Будь ласка, не пересилайте.', p: 'Пароль', o: 'Відкрити', e: 'Пароль не підходить.', w: 'Весілля', f: 'Сімейні', x: 'Оновіть сторінку.'}
  };
  const $ = i => document.getElementById(i), D = 'privat/', S = crypto.subtle;
  const tr = k => (L[document.documentElement.lang] || L.de)[k] || k;
  const texts = () => { document.querySelectorAll('[data-p]').forEach(e => e.textContent = tr(e.dataset.p)); $('pw').placeholder = tr('p'); document.title = tr('t') + ' · Serhii Tsyhankov'; };
  texts(); document.addEventListener('langchange', texts);
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const aes = raw => S.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const dec = (key, b) => S.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, key, b.slice(12));
  const get = async f => { const r = await fetch(D + f); if (!r.ok) throw Error(f); return new Uint8Array(await r.arrayBuffer()); };
  async function open(raw) {
    const key = await aes(raw), meta = JSON.parse(new TextDecoder().decode(await dec(key, await get('index.bin'))));
    const url = async f => URL.createObjectURL(new Blob([await dec(key, await get(f))], {type: 'image/jpeg'}));
    $('lock').hidden = true; try { sessionStorage.setItem('pk', btoa(String.fromCharCode(...raw))); } catch (e) {}
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); const p = e.target._p; url(p.s).then(u => { p.small = u; e.target.src = u; }).catch(() => {}); } }), {rootMargin: '900px'});
    if (meta.price) { $('cost').href = 'p.html#k=' + meta.price; $('cost').hidden = false; }
    for (const s of meta.sections) {
      const h = document.createElement('h2'); h.className = 'psec'; h.dataset.p = s.key; $('pgrid').appendChild(h);
      const b = document.createElement('button'); b.className = 'btn'; b.dataset.p = s.key; b.onclick = () => scrollTo({top: h.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth'}); if (meta.sections.length > 1) $('jump').appendChild(b);
      s.photos.forEach(p => Object.defineProperty(p, 'full', {get() {
        if (p.big) return p.big;
        url(p.b).then(u => { p.big = u; const i = document.querySelector('.lb img'); if (i && i.src === p.small) i.src = u; });
        return p.small;
      }}));
      const rows = pairRows(s.photos), order = rows.flat(); let i = 0;
      for (const r of rows) {
        const row = document.createElement('div'); row.className = 'grow' + (r.length > 1 ? ' pair' : ''); $('pgrid').appendChild(row);
        for (const p of r) {
          const n = i++, fig = document.createElement('figure'), im = new Image(p.w, p.h);
          fig.className = p.w < p.h ? 'port' : 'land'; im.alt = ''; im._p = p; im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}"/>`); fig.appendChild(im); row.appendChild(fig); io.observe(im);
          fig.onclick = () => { if (p.small) Viewer.open(order, n); };
        }
      }
    }
    texts();
  }
  $('lock').onsubmit = async ev => {
    ev.preventDefault(); $('err').textContent = ''; $('go').disabled = true;
    try {
      const k = await (await fetch(D + 'key.json')).json();
      const base = await S.importKey('raw', new TextEncoder().encode($('pw').value.trim()), 'PBKDF2', false, ['deriveKey']);
      const w = await S.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: un64(k.salt), iterations: k.iter}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
      let raw; try { raw = new Uint8Array(await dec(w, un64(k.wrap))); } catch (e) { $('err').textContent = tr('e'); $('go').disabled = false; return; }
      await open(raw);
    } catch (e) { $('err').textContent = tr('x'); }
    $('go').disabled = false;
  };
  const m = location.hash.match(/k=([\w-]{43})/);
  if (m) { $('lock').hidden = true; try { await open(un64(m[1])); return; } catch (e) {} }
  try { const s = sessionStorage.getItem('pk'); if (s) { await open(un64(s)); return; } } catch (e) { sessionStorage.removeItem('pk'); }
  $('lock').hidden = false;
})();
