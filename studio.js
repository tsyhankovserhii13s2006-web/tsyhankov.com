// Студия: upload from the phone straight into the site's GitHub repo (no server).
// Uses a fine-grained GitHub token (Contents: read & write on this repo), kept only in localStorage.
// Every action = one git commit; GitHub Pages publishes it in ~1 minute.
const OWNER = 'tsyhankovserhii13s2006-web', REPO = 'tsyhankov.com', BRANCH = 'main', SITE = 'https://tsyhankov.com/';
const $ = id => document.getElementById(id);
let TOKEN = localStorage.getItem('gh_token') || '';

// ---------- GitHub API ----------
async function api(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${path}`, {
    ...opts, headers: {Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? {'Content-Type': 'application/json'} : {})}
  });
  if (!r.ok) { const t = await r.text(); const e = new Error(`GitHub ${r.status}: ${t.slice(0, 200)}`); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
const b64ToText = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, '')), c => c.charCodeAt(0)));
const blobToB64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
async function readJSON(path, fallback) {
  try { const f = await api(`/contents/${encodeURI(path)}?ref=${BRANCH}&t=${Date.now()}`); return JSON.parse(b64ToText(f.content)); }
  catch (e) { if (e.status === 404) return fallback; throw e; }
}
async function putBlob(blob) { return (await api('/git/blobs', {method: 'POST', body: JSON.stringify({content: await blobToB64(blob), encoding: 'base64'})})).sha; }
// entries: [{path, sha}] uploaded blobs, [{path, del:true}] deletions; edit(): async → [{path, text}] computed from the LATEST data
async function commit(message, entries, edit) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const ref = await api(`/git/ref/heads/${BRANCH}`);
    const head = await api(`/git/commits/${ref.object.sha}`);
    const texts = edit ? await edit() : [];
    const tree = [
      ...entries.map(e => e.del ? {path: e.path, mode: '100644', type: 'blob', sha: null} : {path: e.path, mode: '100644', type: 'blob', sha: e.sha}),
      ...texts.map(e => ({path: e.path, mode: '100644', type: 'blob', content: e.text}))
    ];
    const nt = await api('/git/trees', {method: 'POST', body: JSON.stringify({base_tree: head.tree.sha, tree})});
    const nc = await api('/git/commits', {method: 'POST', body: JSON.stringify({message, tree: nt.sha, parents: [ref.object.sha]})});
    try { await api(`/git/refs/heads/${BRANCH}`, {method: 'PATCH', body: JSON.stringify({sha: nc.sha})}); return nc.sha; }
    catch (e) { if (e.status !== 422) throw e; }  // someone pushed meanwhile → redo on top
  }
  throw new Error('Не удалось сохранить, попробуй ещё раз');
}
const editPhotos = fn => async () => { const d = await readJSON('photos.json', {projects: []}); d.projects = d.projects || []; fn(d); return [{path: 'photos.json', text: JSON.stringify(d, null, 1)}]; };

// ---------- images ----------
async function decode(file) {
  try { return await createImageBitmap(file, {imageOrientation: 'from-image'}); }
  catch (e) { const u = URL.createObjectURL(file); const im = new Image(); im.src = u; await im.decode(); return im; }
}
async function resize(src, max, q) {
  const w0 = src.width, h0 = src.height, k = Math.min(1, max / Math.max(w0, h0));
  const w = Math.round(w0 * k), h = Math.round(h0 * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
  return {blob, w, h};
}
const TR = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',і:'i',ї:'yi',є:'ye',ґ:'g',ä:'ae',ö:'oe',ü:'ue',ß:'ss'};
const slug = s => (s || '').toLowerCase().split('').map(c => TR[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'foto';
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const today = () => new Date().toISOString().slice(0, 10);
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function msg(id, text, cls = '') { const m = $(id); m.textContent = text; m.className = 'msg ' + cls; }
function bar(id, p) { $(id).style.width = Math.round(p * 100) + '%'; }
function need() { if (TOKEN) return true; showTab('set'); msg('s-msg', 'Сначала вставь ключ GitHub', 'bad'); return false; }
function previews(input, box) {
  input.onchange = () => {
    $(box).innerHTML = '';
    [...input.files].slice(0, 40).forEach(f => {
      const el = document.createElement(f.type.startsWith('video') ? 'video' : 'img');
      el.src = URL.createObjectURL(f); if (el.tagName === 'VIDEO') { el.muted = true; el.playsInline = true; }
      $(box).appendChild(el);
    });
    if (input.files.length > 40) $(box).insertAdjacentHTML('beforeend', `<p class="msg">+ ещё ${input.files.length - 40}</p>`);
  };
}

// ---------- tabs ----------
function showTab(t) {
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 't-' + t));
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if (t === 'proj') loadProjects(); if (t === 'now') loadNow(); if (t === 'gal') loadGalleries();
  scrollTo(0, 0);
}
document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => showTab(b.dataset.t));

// ---------- settings ----------
$('s-token').value = TOKEN;
$('s-save').onclick = async () => {
  const raw = $('s-token').value, m = raw.match(/(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})/);
  if (!m) { msg('s-msg', raw.trim() ? 'Это не похоже на ключ GitHub — он начинается с github_pat_' : 'Поле пустое — вставь ключ (долгое нажатие → Вставить)', 'bad'); return; }
  TOKEN = m[1]; $('s-token').value = TOKEN; localStorage.setItem('gh_token', TOKEN);
  msg('s-msg', 'Проверяю…');
  try { const r = await api(''); msg('s-msg', r.permissions && r.permissions.push ? '✓ Ключ работает, можно загружать' : 'Ключ видит сайт, но без права записи — включи Contents: Read and write', r.permissions && r.permissions.push ? 'ok' : 'bad'); }
  catch (e) { msg('s-msg', e.status === 401 ? `GitHub не принял ключ: ${keyInfo(TOKEN)}.\nВозможно, скопировался не целиком.` : 'Ошибка: ' + e.message, 'bad'); }
};

// ---------- move the key to the phone with a QR code ----------
let qrTimer;
$('s-qr').onclick = () => {
  if (!TOKEN) return msg('s-qmsg', 'На этом устройстве ещё нет рабочего ключа', 'bad');
  const box = $('s-qrbox'); box.innerHTML = ''; const c = QR.canvas(TOKEN, 7); c.style.maxWidth = '100%'; c.style.borderRadius = '10px'; box.appendChild(c); box.hidden = false;
  msg('s-qmsg', 'Отсканируй на телефоне. QR исчезнет через 2 минуты.');
  clearTimeout(qrTimer); qrTimer = setTimeout(() => { box.hidden = true; box.innerHTML = ''; msg('s-qmsg', ''); }, 120000);
};
$('s-scan').onclick = async () => {
  const fallback = 'Этот браузер не умеет сканировать. Открой обычную камеру телефона, наведи на QR, нажми на появившийся текст → «Копировать» и вставь в поле выше.';
  if (!('BarcodeDetector' in window)) return msg('s-qmsg', fallback, 'bad');
  let stream;
  try {
    const det = new BarcodeDetector({formats: ['qr_code']});
    stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}});
    const v = $('s-cam'); v.srcObject = stream; v.hidden = false; await v.play();
    msg('s-qmsg', 'Наведи камеру на QR на экране ноутбука…');
    const t0 = Date.now();
    while (Date.now() - t0 < 60000) {
      const codes = await det.detect(v).catch(() => []);
      const hit = codes.map(c => c.rawValue).find(x => /github_pat_|gh[pousr]_/.test(x || ''));
      if (hit) { $('s-token').value = hit; msg('s-qmsg', '✓ Ключ считан', 'ok'); $('s-save').click(); break; }
      await new Promise(r => setTimeout(r, 250));
    }
  } catch (e) { msg('s-qmsg', 'Камера недоступна: ' + e.message + '\n' + fallback, 'bad'); }
  if (stream) stream.getTracks().forEach(t => t.stop());
  $('s-cam').hidden = true;
};

// ---------- portfolio ----------
let DATA = null;
async function loadProjects() {
  if (!TOKEN) return;
  try { DATA = await readJSON('photos.json', {projects: []}); } catch (e) { $('p-list').innerHTML = `<p class="msg bad">${esc(e.message)}</p>`; return; }
  const sel = $('p-sel'), keep = sel.value;
  sel.innerHTML = '<option value="">+ Новый проект</option>' + DATA.projects.map(p => `<option value="${esc(p.id)}">${esc(p.title && (p.title.ru || p.title.de) || p.id)}</option>`).join('');
  if (keep && DATA.projects.some(p => p.id === keep)) sel.value = keep;
  sel.onchange(); renderProjects(); showAbout();
}
$('p-sel').onchange = () => { $('p-new').hidden = !!$('p-sel').value; };
function renderProjects() {
  const L = $('p-list');
  if (!DATA.projects.length) { L.innerHTML = '<p class="msg">Пока нет проектов</p>'; return; }
  L.innerHTML = '';
  DATA.projects.forEach((p, i) => {
    const cover = (p.photos.find(f => f.full === p.cover) || p.photos[0] || {});
    const it = document.createElement('div'); it.className = 'it';
    it.innerHTML = `<img src="${SITE + (cover.thumb || cover.full || '')}" alt=""><div class="t"><b>${esc(p.title && (p.title.ru || p.title.de) || p.id)}</b><span>${p.photos.length} фото${p.hidden ? ' · скрыт' : ''}</span></div>
      <button class="mini up">↑</button><button class="mini hide">${p.hidden ? 'Показать' : 'Скрыть'}</button>`;
    it.querySelector('.up').disabled = i === 0;
    it.querySelector('.up').onclick = () => change(`Порядок: ${p.id} выше`, d => { const k = d.projects.findIndex(x => x.id === p.id); if (k > 0) d.projects.splice(k - 1, 0, d.projects.splice(k, 1)[0]); });
    it.querySelector('.hide').onclick = () => change(`${p.hidden ? 'Показать' : 'Скрыть'} проект ${p.id}`, d => { const x = d.projects.find(x => x.id === p.id); if (x) x.hidden = !x.hidden; });
    L.appendChild(it);
  });
}
async function change(message, fn) {
  if (!need()) return;
  $('p-list').style.opacity = .5;
  try { await commit(message, [], editPhotos(fn)); await loadProjects(); }
  catch (e) { alert(e.message); }
  $('p-list').style.opacity = 1;
}
previews($('p-files'), 'p-th');
$('p-go').onclick = async () => {
  if (!need()) return;
  const files = [...$('p-files').files]; if (!files.length) return msg('p-msg', 'Выбери фото', 'bad');
  let pid = $('p-sel').value, ru = $('p-ru').value.trim(), de = $('p-de').value.trim();
  if (!pid && !ru) return msg('p-msg', 'Напиши название проекта', 'bad');
  if (!pid) { pid = slug(de || ru); if (DATA && DATA.projects.some(p => p.id === pid)) pid += '-' + rid(3); }
  $('p-go').disabled = true; bar('p-bar', 0);
  const added = [], entries = [], stamp = rid(4);
  try {
    for (let i = 0; i < files.length; i++) {
      msg('p-msg', `Готовлю ${i + 1} из ${files.length}…`);
      const src = await decode(files[i]);
      const full = await resize(src, 2400, .86), th = await resize(src, 700, .8);
      if (src.close) src.close();
      const name = `${stamp}_${String(i + 1).padStart(2, '0')}_${slug(files[i].name.replace(/\.[^.]+$/, '')).slice(0, 20)}.jpg`;
      const fp = `photos/${pid}/${name}`, tp = `photos/${pid}/thumb/${name}`;
      entries.push({path: fp, sha: await putBlob(full.blob)}, {path: tp, sha: await putBlob(th.blob)});
      added.push({full: fp, thumb: tp, w: full.w, h: full.h});
      bar('p-bar', (i + 1) / (files.length + 1));
    }
    msg('p-msg', 'Сохраняю на сайт…');
    await commit(`Студия: ${added.length} фото → ${pid}`, entries, editPhotos(d => {
      let p = d.projects.find(x => x.id === pid);
      if (!p) { const t = ru || de; p = {id: pid, title: {de: de || t, en: de || t, ru: ru || t, uk: ru || t}, date: $('p-date').value.trim(), photos: []}; d.projects.unshift(p); }
      p.photos.push(...added);
      if ($('p-cover').checked || !p.cover) p.cover = added[0].full;
    }));
    bar('p-bar', 1);
    msg('p-msg', `✓ Загружено ${added.length} фото. На сайте появится через 1–2 минуты.`, 'ok');
    $('p-files').value = ''; $('p-th').innerHTML = ''; $('p-ru').value = $('p-de').value = '';
    $('p-sel').value = pid; loadProjects();
  } catch (e) { msg('p-msg', 'Ошибка: ' + e.message, 'bad'); }
  $('p-go').disabled = false;
};

// ---------- portrait for «Обо мне» ----------
previews($('a-file'), 'a-th');
async function showAbout() {
  if (!DATA) return;
  const a = DATA.about_photo;
  if (a && a.src && !$('a-file').files.length) $('a-th').innerHTML = `<img src="${SITE + a.src}" alt="">`;
}
$('a-go').onclick = async () => {
  if (!need()) return;
  const f = $('a-file').files[0]; if (!f) return msg('a-msg', 'Выбери фото', 'bad');
  $('a-go').disabled = true; msg('a-msg', 'Загружаю…');
  try {
    const im = await decode(f), r = await resize(im, 1400, .88), src = `photos/about/me_${rid(5)}.jpg`;
    const sha = await putBlob(r.blob);
    let old = null;
    await commit('Студия: фото «Обо мне»', [{path: src, sha}], editPhotos(d => { old = d.about_photo && d.about_photo.src; d.about_photo = {src, w: r.w, h: r.h}; }));
    if (old && old !== src) commit('Студия: убрать старое фото «Обо мне»', [{path: old, del: true}]).catch(() => {});
    msg('a-msg', '✓ Готово. На сайте через 1–2 минуты.', 'ok'); $('a-file').value = ''; loadProjects();
  } catch (e) { msg('a-msg', 'Ошибка: ' + e.message, 'bad'); }
  $('a-go').disabled = false;
};

// ---------- now (stories) ----------
async function loadNow() {
  if (!TOKEN) return;
  let d; try { d = await readJSON('photos.json', {projects: []}); } catch (e) { $('n-list').innerHTML = `<p class="msg bad">${esc(e.message)}</p>`; return; }
  const items = d.now || [], L = $('n-list');
  if (!items.length) { L.innerHTML = '<p class="msg">Пока пусто</p>'; return; }
  L.innerHTML = '';
  items.forEach(v => {
    const it = document.createElement('div'); it.className = 'it';
    it.innerHTML = `${v.type === 'video' ? `<img src="${SITE + (v.poster || '')}" alt="">` : `<img src="${SITE + (v.thumb || v.src)}" alt="">`}<div class="t"><b>${esc(v.text || '(без подписи)')}</b><span>${v.date || ''} · ${v.type === 'video' ? 'видео' : 'фото'}</span></div><button class="mini del">Удалить</button>`;
    it.querySelector('.del').onclick = async () => {
      if (!confirm('Удалить с сайта?')) return;
      it.style.opacity = .4;
      try {
        await commit('Студия: удалить из «Сейчас»', [v.src, v.thumb, v.poster].filter(Boolean).map(p => ({path: p, del: true})),
          editPhotos(dd => { dd.now = (dd.now || []).filter(x => x.src !== v.src); }));
        loadNow();
      } catch (e) { alert(e.message); it.style.opacity = 1; }
    };
    L.appendChild(it);
  });
}
previews($('n-file'), 'n-th');
async function videoPoster(file) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(file);
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; });
  v.currentTime = Math.min(0.5, (v.duration || 1) / 3); await new Promise(ok => v.onseeked = ok);
  const r = await resize(v, 1080, .82); return r.blob;
}
$('n-go').onclick = async () => {
  if (!need()) return;
  const f = $('n-file').files[0]; if (!f) return msg('n-msg', 'Выбери фото или видео', 'bad');
  const isVid = f.type.startsWith('video');
  if (isVid && f.size > 90 * 1024 * 1024) return msg('n-msg', 'Видео больше 90 МБ — сократи или сожми его', 'bad');
  $('n-go').disabled = true; bar('n-bar', .1);
  const id = Date.now().toString(36) + rid(3), entries = []; let item;
  try {
    if (isVid) {
      msg('n-msg', 'Загружаю видео…');
      const ext = (f.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const src = `now/${id}.${ext}`, poster = `now/${id}.jpg`;
      entries.push({path: poster, sha: await putBlob(await videoPoster(f))}); bar('n-bar', .3);
      entries.push({path: src, sha: await putBlob(f)});
      item = {type: 'video', src, poster};
    } else {
      msg('n-msg', 'Готовлю фото…');
      const im = await decode(f), full = await resize(im, 2000, .86), th = await resize(im, 800, .8);
      const src = `now/${id}.jpg`, thumb = `now/${id}_t.jpg`;
      entries.push({path: src, sha: await putBlob(full.blob)}, {path: thumb, sha: await putBlob(th.blob)});
      item = {type: 'photo', src, thumb, w: full.w, h: full.h};
    }
    item.text = $('n-text').value.trim(); item.date = today();
    bar('n-bar', .8); msg('n-msg', 'Публикую…');
    await commit('Студия: «Сейчас»', entries, editPhotos(d => { d.now = [item, ...(d.now || [])]; }));
    bar('n-bar', 1); msg('n-msg', '✓ Опубликовано. На сайте через 1–2 минуты.', 'ok');
    $('n-file').value = ''; $('n-th').innerHTML = ''; $('n-text').value = ''; loadNow();
  } catch (e) { msg('n-msg', 'Ошибка: ' + e.message, 'bad'); }
  $('n-go').disabled = false;
};

// ---------- client galleries ----------
$('g-date').value = today();
previews($('g-files'), 'g-th');
let LINK = '';
async function loadGalleries() {
  if (!TOKEN) return;
  const L = $('g-list');
  let dirs = [];
  try { dirs = (await api(`/contents/g?ref=${BRANCH}&t=${Date.now()}`)).filter(x => x.type === 'dir'); }
  catch (e) { if (e.status !== 404) { L.innerHTML = `<p class="msg bad">${esc(e.message)}</p>`; return; } }
  if (!dirs.length) { L.innerHTML = '<p class="msg">Пока нет галерей</p>'; return; }
  L.innerHTML = '<p class="msg">Загружаю…</p>';
  const rows = await Promise.all(dirs.map(async d => { try { return {id: d.name, ...(await readJSON(`g/${d.name}/index.json`, {}))}; } catch (e) { return {id: d.name}; } }));
  rows.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  L.innerHTML = '';
  rows.forEach(g => {
    const url = `${SITE}g.html?id=${g.id}`, first = g.photos && g.photos[0];
    const it = document.createElement('div'); it.className = 'it';
    it.innerHTML = `<img src="${first ? `${SITE}g/${g.id}/thumb/${first.file}` : ''}" alt=""><div class="t"><b>${esc(g.title || g.id)}</b><span>${g.date || ''} · ${(g.photos || []).length} фото</span></div><button class="mini sh">Ссылка</button><button class="mini del">✕</button>`;
    it.querySelector('.sh').onclick = () => share(url, g.title);
    it.querySelector('.del').onclick = async () => {
      if (!confirm(`Удалить галерею «${g.title || g.id}»? Ссылка перестанет работать.`)) return;
      it.style.opacity = .4;
      try {
        const files = [`g/${g.id}/index.json`, ...(g.photos || []).flatMap(p => [`g/${g.id}/${p.file}`, `g/${g.id}/thumb/${p.file}`])];
        await commit(`Студия: удалить галерею ${g.id}`, files.map(p => ({path: p, del: true})));
        loadGalleries();
      } catch (e) { alert(e.message); it.style.opacity = 1; }
    };
    L.appendChild(it);
  });
}
async function share(url, title) {
  if (navigator.share) { try { await navigator.share({title: title || 'Fotos', text: title ? `Fotos: ${title}` : 'Fotos', url}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await navigator.clipboard.writeText(url); alert('Ссылка скопирована:\n' + url);
}
$('g-copy').onclick = async () => { await navigator.clipboard.writeText(LINK); msg('g-msg', '✓ Ссылка скопирована', 'ok'); };
$('g-share').onclick = () => share(LINK, $('g-title').value.trim());
$('g-go').onclick = async () => {
  if (!need()) return;
  const files = [...$('g-files').files], title = $('g-title').value.trim();
  if (!title) return msg('g-msg', 'Напиши название', 'bad');
  if (!files.length) return msg('g-msg', 'Выбери фото', 'bad');
  const max = +$('g-q').value, id = slug(title).slice(0, 24) + '-' + rid(8);
  $('g-go').disabled = true; $('g-out').hidden = true; bar('g-bar', 0);
  const entries = [], photos = [];
  try {
    for (let i = 0; i < files.length; i++) {
      msg('g-msg', `Готовлю ${i + 1} из ${files.length}…`);
      const src = await decode(files[i]);
      const full = await resize(src, max, .92), th = await resize(src, 800, .8);
      if (src.close) src.close();
      const name = `${String(i + 1).padStart(3, '0')}_${slug(files[i].name.replace(/\.[^.]+$/, '')).slice(0, 24)}.jpg`;
      entries.push({path: `g/${id}/${name}`, sha: await putBlob(full.blob)}, {path: `g/${id}/thumb/${name}`, sha: await putBlob(th.blob)});
      photos.push({file: name, w: full.w, h: full.h});
      bar('g-bar', (i + 1) / (files.length + 1));
    }
    msg('g-msg', 'Создаю ссылку…');
    const index = {title, date: $('g-date').value ? $('g-date').value.split('-').reverse().join('.') : '', created: new Date().toISOString(), photos};
    await commit(`Студия: галерея ${id}`, entries, async () => [{path: `g/${id}/index.json`, text: JSON.stringify(index, null, 1)}]);
    bar('g-bar', 1);
    LINK = `${SITE}g.html?id=${id}`;
    $('g-link').textContent = LINK; $('g-out').hidden = false;
    msg('g-msg', `✓ Готово: ${photos.length} фото. Ссылка заработает через 1–2 минуты.`, 'ok');
    $('g-files').value = ''; $('g-th').innerHTML = ''; loadGalleries();
  } catch (e) { msg('g-msg', 'Ошибка: ' + e.message, 'bad'); }
  $('g-go').disabled = false;
};

// start: check the saved key first; a bad key → settings with a clear hint
const keyInfo = k => k ? `${k.slice(0, 15)}… (${k.length} символов${k.startsWith('github_pat_') && k.length !== 93 ? ' — должно быть 93' : ''})` : 'нет';
(async () => {
  if (!TOKEN) return showTab('set');
  try { await api(''); loadProjects(); }
  catch (e) {
    showTab('set');
    msg('s-msg', e.status === 401 ? `Сохранённый ключ не работает: ${keyInfo(TOKEN)}.\nСкопируй ключ заново целиком и вставь сюда.` : 'Нет связи с GitHub: ' + e.message, 'bad');
  }
})();
