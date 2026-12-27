// Opens an encrypted page with the key from the link (#k=…).
(async () => {
  const $ = i => document.getElementById(i), un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const M = {de: 'Diese Seite öffnet sich nur mit dem persönlichen Link.', en: 'This page opens only with a personal link.', ru: 'Эта страница открывается только по личной ссылке.', uk: 'Ця сторінка відкривається лише за особистим посиланням.'};
  const msg = () => { if ($('msg')) $('msg').textContent = M[document.documentElement.lang] || M.de; };
  try {
    const k = location.hash.match(/k=([\w-]{43})/)[1], b = new Uint8Array(await (await fetch('privat/p.bin', {cache: 'no-cache'})).arrayBuffer());
    const key = await crypto.subtle.importKey('raw', un(k), 'AES-GCM', false, ['decrypt']);
    const d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, key, b.slice(12))));
    window.PIMG = {}; for (const n in d.img) PIMG[n] = URL.createObjectURL(new Blob([un(d.img[n])], {type: 'image/jpeg'}));
    const st = document.createElement('style'); st.textContent = d.css; document.head.appendChild(st);
    $('app').innerHTML = d.html;
    const sc = document.createElement('script'); sc.textContent = d.js; document.body.appendChild(sc);
  } catch (e) { msg(); document.addEventListener('langchange', msg); }
})();
