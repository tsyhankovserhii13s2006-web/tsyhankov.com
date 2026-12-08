// Project page: every photo of one project, large, framed, one after another. Click → full screen.
(async () => {
  const data = await (await fetch('photos.json', {cache: 'no-cache'})).json();
  const all = (data.projects || []).filter(p => !p.hidden);
  const id = new URLSearchParams(location.search).get('id');
  const p = all.find(x => x.id === id) || all[0];
  if (!p) return;
  const photos = p.photos.filter(f => !f.hidden);
  const title = q => (q.title && (q.title[LANG] || q.title.de)) || q.id;
  const stream = document.getElementById('stream');
  photos.forEach((f, i) => {
    const fig = document.createElement('figure');
    fig.className = 'frame ' + (f.w > f.h ? 'land' : 'port');
    fig.innerHTML = `<img loading="${i < 2 ? 'eager' : 'lazy'}" src="${f.full}" alt="">`;
    fig.onclick = () => Viewer.open(photos, i);
    stream.appendChild(fig);
  });
  function texts() {
    document.getElementById('ptitle').textContent = title(p);
    document.getElementById('pmeta').textContent = (p.date ? p.date + ' · ' : '') + photos.length + ' ' + t('photos_word');
    document.title = title(p) + ' · Serhii Tsyhankov — Fotograf';
    const k = all.indexOf(p), nx = all[(k + 1) % all.length];
    document.getElementById('pnav').innerHTML = `<a href="index.html#portfolio">← ${t('all_projects')}</a>` +
      (all.length > 1 ? `<a href="project.html?id=${encodeURIComponent(nx.id)}">${title(nx)} →</a>` : '');
  }
  texts();
  document.addEventListener('langchange', texts);
})();
