// Gallery: reads photos.json (made by add_photos.py) and wraps every photo in a white mat.
(async () => {
  document.getElementById('y').textContent = new Date().getFullYear();
  const data = await (await fetch('photos.json', {cache: 'no-cache'})).json();
  const photos = data.photos;
  const hero = photos.find(p => p.hero) || photos[0];
  if (hero) document.getElementById('hero').src = hero.full;

  const cats = ['Alle', ...new Set(photos.map(p => p.category))];
  const filters = document.getElementById('filters');
  const grid = document.getElementById('grid');
  let shown = photos;

  cats.forEach((c, i) => {
    const b = document.createElement('button');
    b.textContent = c; if (!i) b.className = 'on';
    b.onclick = () => { filters.querySelectorAll('button').forEach(x => x.className = ''); b.className = 'on'; render(c); };
    filters.appendChild(b);
  });
  if (cats.length < 3) filters.style.display = 'none';

  function render(c) {
    shown = c === 'Alle' ? photos : photos.filter(p => p.category === c);
    grid.innerHTML = '';
    shown.forEach((p, i) => {
      const f = document.createElement('figure');
      f.className = 'mat'; f.style.animationDelay = (i % 12) * 60 + 'ms';
      f.innerHTML = `<img loading="lazy" src="${p.thumb}" width="${p.w}" height="${p.h}" alt="${p.alt || 'Foto von Serhii Tsyhankov'}">`;
      f.onclick = () => open(i);
      grid.appendChild(f);
    });
  }
  render('Alle');

  const lb = document.getElementById('lb'), img = document.getElementById('lbimg');
  let cur = 0;
  function open(i) { cur = (i + shown.length) % shown.length; img.src = shown[cur].full; lb.hidden = false; }
  lb.querySelector('.x').onclick = () => lb.hidden = true;
  lb.querySelector('.prev').onclick = e => { e.stopPropagation(); open(cur - 1); };
  lb.querySelector('.next').onclick = e => { e.stopPropagation(); open(cur + 1); };
  lb.onclick = e => { if (e.target === lb) lb.hidden = true; };
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lb.hidden = true;
    if (e.key === 'ArrowLeft') open(cur - 1);
    if (e.key === 'ArrowRight') open(cur + 1);
  });
})();
