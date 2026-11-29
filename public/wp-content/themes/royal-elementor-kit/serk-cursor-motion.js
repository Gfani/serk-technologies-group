/* Pointer feedback for the Figma site shell. */
(function () {
  function init() {
    var menu = document.querySelector('.serk-mobile-menu');
    if (menu) {
      menu.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !menu.open) return;
        menu.open = false;
        menu.querySelector('summary').focus();
      });
      menu.addEventListener('click', function (event) {
        if (event.target.closest('nav a')) menu.open = false;
      });
    }

    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;

    var halo = document.createElement('div');
    halo.className = 'serk-cursor-halo';
    halo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(halo);

    var hero = document.querySelector('.serk-figma-hero');
    var pointer;
    var frame = 0;

    function draw() {
      frame = 0;
      var x = pointer.clientX;
      var y = pointer.clientY;
      halo.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
      halo.style.opacity = '1';
      halo.classList.toggle('halo-active', Boolean(pointer.target.closest('a, button, summary')));
      if (hero) {
        hero.style.setProperty('--global-rx', ((0.5 - y / innerHeight) * 8) + 'deg');
        hero.style.setProperty('--global-ry', ((x / innerWidth - 0.5) * 10) + 'deg');
      }
    }

    document.addEventListener('pointermove', function (event) {
      if (event.pointerType !== 'mouse') return;
      pointer = event;
      if (!frame) frame = requestAnimationFrame(draw);
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', function () {
      cancelAnimationFrame(frame);
      frame = 0;
      halo.style.opacity = '0';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
