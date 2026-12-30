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
// White background, pinch / wheel / double tap to zoom, drag to look around, swipe left-right to browse.
window.Viewer = (() => {
  const el = document.createElement('div');
  el.className = 'lb'; el.hidden = true;
  el.innerHTML = `<div class="stage"><img alt="" draggable="false"></div>
    <button class="x" aria-label="close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="prev" aria-label="prev"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="next" aria-label="next"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    <button class="rot" aria-label="rotate"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>
    <div class="count"></div>`;
  document.body.appendChild(el);
  const stage = el.querySelector('.stage'), img = el.querySelector('img'), count = el.querySelector('.count');
  const MAX = 6, TAP = 2.5;
  let list = [], cur = 0, manual = null;
  let s = 1, x = 0, y = 0;              // zoom and position of the photo
  let busy = false;                     // a page-turn animation is running
  const touch = matchMedia('(pointer: coarse)').matches;
  const turned = () => el.classList.contains('turned');

  function apply(anim) {
    stage.style.transition = anim ? 'transform .26s cubic-bezier(.2,.65,.2,1),opacity .2s ease' : 'none';
    stage.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    el.classList.toggle('zoomed', s > 1.01);
  }
  function reset(anim) { s = 1; x = y = 0; apply(anim); }
  function clamp() {
    const w = turned() ? img.offsetHeight : img.offsetWidth, h = turned() ? img.offsetWidth : img.offsetHeight;
    const mx = Math.max(0, (w * s - innerWidth) / 2), my = Math.max(0, (h * s - innerHeight) / 2);
    x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
  }
  // zoom to n while the point (px, py) of the screen stays under the finger / cursor
  function zoomAt(n, px, py, anim) {
    n = Math.min(MAX, Math.max(1, n));
    const cx = px - innerWidth / 2, cy = py - innerHeight / 2, k = n / s;
    x = cx - (cx - x) * k; y = cy - (cy - y) * k; s = n;
    clamp(); apply(anim);
  }
  function layout() {
    const p = list[cur]; if (!p) return;
    const portraitScreen = innerHeight > innerWidth, wideImg = p.w > p.h;
    // photo opens as it is; the ⟳ button turns a horizontal photo sideways to fill an upright phone
    el.classList.toggle('turned', !!manual && portraitScreen);
    el.classList.toggle('can-rot', touch && portraitScreen && wideImg);
    el.classList.toggle('single', list.length < 2);
    reset();
  }
  function show(i) {
    cur = (i + list.length) % list.length; manual = null;
    img.src = list[cur].full;
    count.textContent = `${cur + 1} / ${list.length}`;
    layout();
    [1, -1].forEach(d => { const n = list[(cur + d + list.length) % list.length].full; if (n && !/^blob:/.test(n)) new Image().src = n; });
  }
  // turn the page: the photo leaves to one side, the next one comes from the other
  function turn(d) {
    if (busy || list.length < 2) { reset(true); return; }
    busy = true;
    const v = turned(), far = v ? innerHeight : innerWidth;
    s = 1; x = v ? 0 : -d * far; y = v ? -d * far : 0; apply(true);
    setTimeout(async () => {
      if (el.hidden) { busy = false; return; }
      stage.style.transition = 'none'; stage.style.opacity = 0; show(cur + d);
      try { await Promise.race([img.decode(), new Promise(r => setTimeout(r, 400))]); } catch (e) {}
      x = d * innerWidth * .35; y = 0; apply();
      stage.getBoundingClientRect();
      stage.style.opacity = 1; x = 0; apply(true);
      busy = false;
    }, 200);
  }
  function open(photos, i) {
    list = photos; el.hidden = false; document.body.style.overflow = 'hidden'; busy = false; stage.style.opacity = 1;
    const fs = el.requestFullscreen || el.webkitRequestFullscreen;
    const go = () => show(i);
    if (fs) { try { Promise.resolve(fs.call(el)).then(go, go); } catch (e) { go(); } } else go();
  }
  function close() {
    el.hidden = true; document.body.style.overflow = ''; pts.clear();
    if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  el.querySelector('.x').onclick = close;
  el.querySelector('.prev').onclick = () => turn(-1);
  el.querySelector('.next').onclick = () => turn(1);
  el.querySelector('.rot').onclick = () => { manual = !manual; layout(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !el.hidden) close(); });
  addEventListener('resize', () => { if (!el.hidden) layout(); });
  addEventListener('keydown', e => {
    if (el.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') turn(-1);
    if (e.key === 'ArrowRight') turn(1);
  });

  // fingers and mouse
  const pts = new Map();
  let moved = false, startX = 0, startY = 0, x0 = 0, y0 = 0, s0 = 1, dist0 = 0, mid0 = null, pinched = false, type = '', t0 = 0;
  const two = () => { const [a, b] = [...pts.values()]; return {d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}; };
  function begin() {
    x0 = x; y0 = y; s0 = s;
    if (pts.size === 2) { const m = two(); dist0 = m.d || 1; mid0 = m; pinched = moved = true; }
    else if (pts.size === 1) { const p = [...pts.values()][0]; startX = p.x; startY = p.y; }
  }
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || busy || (e.pointerType === 'mouse' && e.button)) return;
    if (!pts.size) { moved = pinched = false; t0 = e.timeStamp; }
    type = e.pointerType;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); begin();
  });
  addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 2) {
      const m = two(), n = Math.min(MAX, Math.max(.8, s0 * m.d / dist0)), k = n / s0;
      const cx = mid0.x - innerWidth / 2, cy = mid0.y - innerHeight / 2;
      x = cx - (cx - x0) * k + m.x - mid0.x; y = cy - (cy - y0) * k + m.y - mid0.y; s = n;
      if (s > 1) clamp();
      apply();
    } else if (pts.size === 1) {
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (!moved) return;
      if (s > 1.01) { x = x0 + dx; y = y0 + dy; clamp(); }
      else if (!pinched && list.length > 1) { if (turned()) y = dy; else x = dx; }
      apply();
    }
  });
  function end(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size) { begin(); return; }
    if (s <= 1.01) {
      const d = turned() ? y : x, fast = e.timeStamp - t0 < 260;
      if (e.type === 'pointerup' && !pinched && moved && Math.abs(d) > (fast ? 30 : 70)) turn(d < 0 ? 1 : -1);
      else if (moved) reset(true);
    }
  }
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  let lastT = 0, lastX = 0, lastY = 0;
  el.addEventListener('click', e => {
    if (e.target.closest('button') || moved) return;
    const r = img.getBoundingClientRect();
    const on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!on) { close(); return; }
    const dbl = e.timeStamp - lastT < 320 && Math.hypot(e.clientX - lastX, e.clientY - lastY) < 40;
    lastT = e.timeStamp; lastX = e.clientX; lastY = e.clientY;
    // mouse: one click, touch: double tap
    if (type === 'mouse' || dbl) { lastT = 0; if (s > 1.01) reset(true); else zoomAt(TAP, e.clientX, e.clientY, true); }
  });
  el.addEventListener('wheel', e => { e.preventDefault(); if (!busy) zoomAt(s * Math.exp(-e.deltaY * .0022), e.clientX, e.clientY); }, {passive: false});
  // keep the browser from zooming or scrolling the page itself
  el.addEventListener('touchmove', e => e.preventDefault(), {passive: false});
  ['gesturestart', 'gesturechange'].forEach(n => el.addEventListener(n, e => e.preventDefault()));
  return {open};
})();
