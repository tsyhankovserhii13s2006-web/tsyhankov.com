// Full-screen photo viewer. Photos are never cropped.
// On a phone held upright, a horizontal photo is turned sideways (screen.orientation.lock where the
// browser allows it, otherwise the picture itself is rotated 90°). The ⟳ button toggles this by hand.
// Rows for galleries: horizontal photos alone, vertical photos side by side in pairs.
// A vertical photo takes the next vertical one within 3 places as its partner (order kept otherwise).
window.pairRows = list => {
  const rest = [...list], rows = [];
  while (rest.length) {
    const a = rest.shift();
    if (a.w < a.h) {
      const k = rest.slice(0, 3).findIndex(b => b.w < b.h);
      if (k >= 0) { rows.push([a, rest.splice(k, 1)[0]]); continue; }
    }
    rows.push([a]);
  }
  return rows;
};
window.Viewer = (() => {
  const el = document.createElement('div');
  el.className = 'lb'; el.hidden = true;
  el.innerHTML = `<img alt="">
    <button class="x" aria-label="close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="prev" aria-label="prev"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="next" aria-label="next"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    <button class="rot" aria-label="rotate"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>
    <div class="count"></div>`;
  document.body.appendChild(el);
  const img = el.querySelector('img'), count = el.querySelector('.count');
  let list = [], cur = 0, manual = null;
  const touch = matchMedia('(pointer: coarse)').matches;

  function layout() {
    const p = list[cur]; if (!p) return;
    const portraitScreen = innerHeight > innerWidth, wideImg = p.w > p.h;
    // photo opens as it is; the ⟳ button turns a horizontal photo sideways to fill an upright phone
    el.classList.toggle('turned', !!manual && portraitScreen);
    el.classList.toggle('can-rot', touch && portraitScreen && wideImg);
  }
  function show(i) {
    cur = (i + list.length) % list.length; manual = null;
    img.src = list[cur].full;
    count.textContent = `${cur + 1} / ${list.length}`;
    layout();
    const p = list[cur];
  }
  function open(photos, i) {
    list = photos; el.hidden = false; document.body.style.overflow = 'hidden';
    const fs = el.requestFullscreen || el.webkitRequestFullscreen;
    const go = () => show(i);
    if (fs) { try { Promise.resolve(fs.call(el)).then(go, go); } catch (e) { go(); } } else go();
  }
  function close() {
    el.hidden = true; document.body.style.overflow = '';
    if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  el.querySelector('.x').onclick = close;
  el.querySelector('.prev').onclick = e => { e.stopPropagation(); show(cur - 1); };
  el.querySelector('.next').onclick = e => { e.stopPropagation(); show(cur + 1); };
  el.querySelector('.rot').onclick = e => { e.stopPropagation(); manual = !manual; layout(); };
  el.onclick = e => { if (e.target === el) close(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !el.hidden) close(); });
  addEventListener('resize', layout);
  addEventListener('keydown', e => {
    if (el.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  // swipe (direction follows the photo when it is turned sideways)
  let sx = 0, sy = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive: true});
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    const turned = el.classList.contains('turned');
    const d = turned ? dy : dx, other = turned ? dx : dy;
    if (Math.abs(d) > 50 && Math.abs(d) > Math.abs(other)) show(cur + (d < 0 ? 1 : -1));
  });
  return {open};
})();
