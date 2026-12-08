// Home page: one large framed photo per project (its cover), one after another.
// Click the photo → full screen. Small arrow under it → the whole project (project.html?id=…).
// Order, covers, titles and hidden photos come from photos.json — edit with «Редактор сайта.bat».
(async () => {
  const data = await (await fetch('photos.json', {cache: 'no-cache'})).json();
  const projects = (data.projects || []).filter(p => !p.hidden && p.photos.some(f => !f.hidden));
  const box = document.getElementById('portfolio');
  const title = p => (p.title && (p.title[LANG] || p.title.de)) || p.id;

  function render() {
    box.innerHTML = '';
    projects.forEach((p, n) => {
      const photos = p.photos.filter(f => !f.hidden);
      const cover = photos.find(f => f.full === p.cover) || photos[0];
      const art = document.createElement('article');
      art.className = 'proj';
      art.innerHTML = `
        <figure class="frame ${cover.w > cover.h ? 'land' : 'port'}"><img loading="${n ? 'lazy' : 'eager'}" src="${cover.full}" alt="${title(p)}"></figure>
        <div class="cap">
          <span class="no">${String(n + 1).padStart(2, '0')}</span>
          <h2>${title(p)}</h2>
          <span class="meta">${p.date ? p.date + ' · ' : ''}${photos.length} ${t('photos_word')}</span>
        </div>
        <a class="more" href="project.html?id=${encodeURIComponent(p.id)}"><span>${t('view_project')}</span><b class="ico"><svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg></b></a>`;
      art.querySelector('figure').onclick = () => Viewer.open([cover], 0);
      box.appendChild(art);
    });
  }
  render();
  document.addEventListener('langchange', render);
})();
