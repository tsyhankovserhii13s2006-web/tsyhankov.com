// Client gallery: g.html?id=<random id>. Data in g/<id>/index.json (made in studio.html).
// Every photo can be viewed full screen and downloaded; «download all» builds a ZIP in the browser.
(async () => {
  const id = (new URLSearchParams(location.search).get('id') || '').replace(/[^a-z0-9-]/gi, '');
  const grid = document.getElementById('ggrid'), btn = document.getElementById('gall');
  let g;
  try { g = await (await fetch(`g/${id}/index.json`, {cache: 'no-cache'})).json(); }
  catch (e) { document.getElementById('gtitle').textContent = t('g_missing'); btn.hidden = true; return; }
  const photos = g.photos.map(p => ({...p, full: `g/${id}/${p.file}`, thumbSrc: `g/${id}/thumb/${p.file}`}));
  const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg>';
  function texts() {
    document.getElementById('gtitle').textContent = g.title;
    document.getElementById('gmeta').textContent = (g.date ? g.date + ' · ' : '') + photos.length + ' ' + t('photos_word');
    document.title = g.title + ' · Serhii Tsyhankov';
  }
  texts(); document.addEventListener('langchange', texts);
  async function save(p) {
    const b = await (await fetch(p.full)).blob();
    const f = new File([b], p.file, {type: 'image/jpeg'});
    if (navigator.canShare && navigator.canShare({files: [f]}) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({files: [f]}); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = p.file; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const rows = pairRows(photos), order = rows.flat();
  let i = 0;
  rows.forEach(r => { const row = document.createElement('div'); row.className = 'grow' + (r.length > 1 ? ' pair' : ''); grid.appendChild(row); r.forEach(p => add(p, i++, row)); });
  function add(p, i, row) {
    // Horizontal: alone in a row. Vertical: two side by side. Frames follow the photo (never cropped).
    const fig = document.createElement('figure'); fig.className = p.w < p.h ? 'port' : 'land';
    fig.innerHTML = `<img loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" width="${p.w}" height="${p.h}"
      src="${p.thumbSrc}" srcset="${p.thumbSrc} 800w, ${p.full} ${Math.max(p.w, p.h)}w"
      sizes="${p.w < p.h ? '(max-width: 700px) 48vw, 40vw' : '(max-width: 700px) 94vw, 80vw'}" alt=""><button class="dl" aria-label="download">${DL}</button>`;
    fig.onclick = () => Viewer.open(order, i);
    fig.querySelector('.dl').onclick = e => { e.stopPropagation(); save(p); };
    row.appendChild(fig);
  }
  // --- minimal ZIP writer (stored, no compression: JPEGs are already compressed)
  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  btn.onclick = async () => {
    const label = btn.textContent; btn.disabled = true;
    const parts = [], central = []; let off = 0;
    const enc = new TextEncoder();
    for (let i = 0; i < photos.length; i++) {
      btn.textContent = `${t('g_zip')} ${i + 1}/${photos.length}`;
      const data = new Uint8Array(await (await fetch(photos[i].full)).arrayBuffer());
      const name = enc.encode(photos[i].file), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2], [28, 0, 2]]
        .forEach(([o, v, n]) => n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
      parts.push(h.buffer, name, data);
      const c = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]]
        .forEach(([o, v, n]) => n === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
      central.push(c.buffer, name);
      off += 30 + name.length + data.length;
    }
    const csize = central.reduce((s, b) => s + b.byteLength, 0);
    const e = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [8, photos.length, 2], [10, photos.length, 2], [12, csize, 4], [16, off, 4]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
    const blob = new Blob([...parts, ...central, e.buffer], {type: 'application/zip'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (g.title || 'Fotos').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') + '.zip'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    btn.textContent = label; btn.disabled = false;
  };
})();
