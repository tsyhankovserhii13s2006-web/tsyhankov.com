// Soft "reveal" on scroll: blocks and photos rise a little and come out of a light haze.
(() => {
  const SEL = '.intro > *, .proj, .stream .frame, section.block .head, .split > *, .gear > *, .ptop > *, .pnav';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), {rootMargin: '0px 0px -8% 0px', threshold: 0.08}) : null;
  function scan() {
    document.querySelectorAll(SEL).forEach((el, i) => {
      if (el.classList.contains('rv')) return;
      el.classList.add('rv');
      if (el.parentElement && el.parentElement.matches('.intro, .ptop')) el.style.transitionDelay = (i % 4) * 0.12 + 's';
      if (!io || el.getBoundingClientRect().top < innerHeight) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
      else io.observe(el);
    });
  }
  document.addEventListener('DOMContentLoaded', scan);
  new MutationObserver(scan).observe(document.documentElement, {childList: true, subtree: true});
  // header gets a hairline shadow once the page scrolls
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 10), {passive: true});
})();
