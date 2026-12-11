// «Aktuell / Сейчас»: vertical stories on the home page — a photo or a short video with a caption.
// Items come from photos.json → "now" (newest first), added from the phone page studio.html.
// Old "backstage" videos are shown after them. Videos play muted while visible; tap = sound on/off.
(async () => {
  const sec = document.getElementById('now'); if (!sec) return;
  const data = await (await fetch('photos.json', {cache: 'no-cache'})).json();
  const items = [...(data.now || []), ...(data.backstage || []).map(v => ({...v, type: 'video'}))].filter(v => !v.hidden);
  if (!items.length) return;
  sec.hidden = false;
  const track = document.getElementById('nowtrack');
  const OFF = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/></svg>';
  const ON = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const fmt = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? d : x.toLocaleDateString(LANG, {day: 'numeric', month: 'long', year: 'numeric'}); };
  const cards = [];
  function render() {
    track.innerHTML = ''; cards.length = 0;
    items.forEach(v => {
      const c = document.createElement('div'); c.className = 'now-card';
      const txt = typeof v.text === 'object' ? (v.text[LANG] || v.text.ru || v.text.de || '') : (v.text || '');
      const media = v.type === 'video'
        ? `<video muted loop playsinline preload="metadata" poster="${esc(v.poster)}" src="${esc(v.src)}"></video><button class="ico snd" aria-label="sound">${OFF}</button>`
        : `<img loading="lazy" src="${esc(v.thumb || v.src)}" alt="">`;
      c.innerHTML = `<div class="media">${media}</div>${txt ? `<p class="txt">${esc(txt)}</p>` : ''}${v.date ? `<span class="when">${fmt(v.date)}</span>` : ''}`;
      const m = c.querySelector('.media');
      if (v.type === 'video') {
        const vid = c.querySelector('video'), b = c.querySelector('.snd');
        m.onclick = () => {
          const turnOn = vid.muted;
          track.querySelectorAll('.now-card video').forEach(o => { o.muted = true; o.closest('.now-card').classList.remove('on'); const s = o.closest('.now-card').querySelector('.snd'); if (s) s.innerHTML = OFF; });
          if (turnOn) { vid.muted = false; vid.play().catch(() => {}); c.classList.add('on'); b.innerHTML = ON; }
        };
      } else {
        m.onclick = () => Viewer.open([{full: v.src, w: v.w || 1080, h: v.h || 1920}], 0);
      }
      track.appendChild(c); cards.push(c);
    });
    cards.forEach(c => { const v = c.querySelector('video'); if (v) io.observe(c); });
    upd();
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target.querySelector('video'); if (!v) return;
    if (e.isIntersecting && e.intersectionRatio > .6) v.play().catch(() => {}); else v.pause();
  }), {threshold: [0, .6, 1]});
  const step = () => { const c = track.querySelector('.now-card'); return c ? c.getBoundingClientRect().width + 20 : 300; };
  const prev = sec.querySelector('.prev'), next = sec.querySelector('.next');
  prev.onclick = () => track.scrollBy({left: -step(), behavior: 'smooth'});
  next.onclick = () => track.scrollBy({left: step(), behavior: 'smooth'});
  function upd() { prev.disabled = track.scrollLeft < 5; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 5; }
  track.addEventListener('scroll', upd, {passive: true}); addEventListener('resize', upd);
  render();
  document.addEventListener('langchange', render);
})();
