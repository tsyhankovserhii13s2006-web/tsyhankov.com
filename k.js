// Encrypted client gallery: k.html?id=<id>#k=<key>. Files in g/<id>/ are AES-256-GCM encrypted (public repo).
(async () => {
  const $ = i => document.getElementById(i), S = crypto.subtle, btn = $('gall');
  const id = (new URLSearchParams(location.search).get('id') || '').replace(/[^a-z0-9-]/gi, '');
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  let g, key;
  const get = async f => { const r = await fetch(`g/${id}/${f}`); if (!r.ok) throw Error(f); const b = new Uint8Array(await r.arrayBuffer()); return new Uint8Array(await S.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, key, b.slice(12))); };
  try {
    key = await S.importKey('raw', un64(location.hash.match(/k=([\w-]{43})/)[1]), 'AES-GCM', false, ['decrypt']);
    g = JSON.parse(new TextDecoder().decode(await get('index.bin')));
  } catch (e) { $('gtitle').textContent = t('g_missing'); btn.hidden = true; return; }
  const photos = g.photos, url = async f => URL.createObjectURL(new Blob([await get(f)], {type: 'image/jpeg'}));
  const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg>';
  const texts = () => { $('gtitle').textContent = g.title; $('gmeta').textContent = `${g.date} · ${photos.length} ${t('photos_word')}`; document.title = g.title + ' · Serhii Tsyhankov'; };
  texts(); document.addEventListener('langchange', texts);
  const drop = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
  async function save(p) {
    const f = new File([await get(p.b)], p.file, {type: 'image/jpeg'});
    if (navigator.canShare && navigator.canShare({files: [f]}) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({files: [f]}); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    drop(f, p.file);
  }
  photos.forEach(p => Object.defineProperty(p, 'full', {get() {
    if (p.big) return p.big;
    url(p.b).then(u => { p.big = u; const i = document.querySelector('.lb img'); if (i && i.src === p.small) i.src = u; }).catch(() => {});
    return p.small || '';
  }}));
  const small = p => p.small ? Promise.resolve(p.small) : url(p.s).then(u => p.small = u);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); small(e.target._p).then(u => e.target.src = u).catch(() => {}); } }), {rootMargin: '1200px'});
  const rows = pairRows(photos), order = rows.flat(); let i = 0;
  for (const r of rows) {
    const row = document.createElement('div'); row.className = 'grow' + (r.length > 1 ? ' pair' : ''); $('ggrid').appendChild(row);
    for (const p of r) {
      const n = i++, fig = document.createElement('figure'), im = new Image(p.w, p.h), dl = document.createElement('button');
      fig.className = p.w < p.h ? 'port' : 'land'; im.alt = ''; im._p = p;
      im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}"/>`);
      dl.className = 'dl'; dl.setAttribute('aria-label', 'download'); dl.innerHTML = DL; dl.onclick = e => { e.stopPropagation(); save(p); };
      fig.append(im, dl); row.appendChild(fig); io.observe(im);
      fig.onclick = async () => { await Promise.all([order[n], order[(n + 1) % order.length], order[(n - 1 + order.length) % order.length]].map(small)); Viewer.open(order, n); };
    }
  }
  // the viewer needs every preview while flipping: load the rest quietly in the background
  (async () => { for (const p of order) await small(p).catch(() => {}); })();
  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  btn.onclick = async () => {
    const label = btn.textContent, enc = new TextEncoder(), parts = [], central = []; let off = 0; btn.disabled = true;
    const head = (len, f) => { const d = new DataView(new ArrayBuffer(len)); f.forEach(([o, v, n]) => n === 4 ? d.setUint32(o, v, true) : d.setUint16(o, v, true)); return d.buffer; };
    try {
      for (let i = 0; i < photos.length; i++) {
        btn.textContent = `${t('g_zip')} ${i + 1}/${photos.length}`;
        const data = await get(photos[i].b), name = enc.encode(photos[i].file), crc = crc32(data);
        parts.push(head(30, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2]]), name, new Blob([data]));
        central.push(head(46, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [42, off, 4]]), name);
        off += 30 + name.length + data.length;
      }
      const size = central.reduce((s, b) => s + b.byteLength, 0);
      drop(new Blob([...parts, ...central, head(22, [[0, 0x06054b50, 4], [8, photos.length, 2], [10, photos.length, 2], [12, size, 4], [16, off, 4]])], {type: 'application/zip'}), g.zip + '.zip');
    } catch (e) { alert(t('g_missing')); }
    btn.textContent = label; btn.disabled = false;
  };
})();
