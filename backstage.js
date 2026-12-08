// Backstage: vertical videos in a horizontal strip, one by one (swipe / arrows).
// Videos play muted while visible; tap a video to switch its sound on/off.
// List comes from photos.json → "backstage" (add videos with «Добавить видео.bat»).
(async () => {
  const sec = document.getElementById('backstage'); if (!sec) return;
  const data = await (await fetch('photos.json', {cache: 'no-cache'})).json();
  const vids = (data.backstage || []).filter(v => !v.hidden);
  if (!vids.length) return;
  sec.hidden = false;
  const track = document.getElementById('bstrack');
  const OFF = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/></svg>';
  const ON = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
  vids.forEach(v => {
    const c = document.createElement('div'); c.className = 'bs-card';
    c.innerHTML = `<video muted loop playsinline preload="metadata" poster="${v.poster || ''}" src="${v.src}"></video><button class="ico snd" aria-label="sound">${OFF}</button>`;
    const vid = c.querySelector('video'), b = c.querySelector('.snd');
    c.onclick = () => {
      const turnOn = vid.muted;
      track.querySelectorAll('.bs-card').forEach(o => { o.querySelector('video').muted = true; o.classList.remove('on'); o.querySelector('.snd').innerHTML = OFF; });
      if (turnOn) { vid.muted = false; vid.play().catch(() => {}); c.classList.add('on'); b.innerHTML = ON; }
    };
    track.appendChild(c);
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target.querySelector('video');
    if (e.isIntersecting && e.intersectionRatio > .6) v.play().catch(() => {}); else v.pause();
  }), {threshold: [0, .6, 1]});
  track.querySelectorAll('.bs-card').forEach(c => io.observe(c));
  const step = () => { const c = track.querySelector('.bs-card'); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 20) : 300; };
  const prev = sec.querySelector('.prev'), next = sec.querySelector('.next');
  prev.onclick = () => track.scrollBy({left: -step(), behavior: 'smooth'});
  next.onclick = () => track.scrollBy({left: step(), behavior: 'smooth'});
  const upd = () => { prev.disabled = track.scrollLeft < 5; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 5; };
  track.addEventListener('scroll', upd, {passive: true}); addEventListener('resize', upd); upd();
})();
