// «Über mich»: portrait on the left. Set from the phone studio (photos.json → "about_photo").
// Until a photo is uploaded, a quiet framed placeholder with the monogram keeps the space.
(async () => {
  const box = document.getElementById('me'); if (!box) return;
  try {
    const d = await (await fetch('photos.json', {cache: 'no-cache'})).json();
    if (d.about_photo && d.about_photo.src) {
      box.innerHTML = `<img src="${d.about_photo.src}" alt="Serhii Tsyhankov">`;
      box.classList.add('has');
    }
  } catch (e) {}
})();
