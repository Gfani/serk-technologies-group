/* SERK Cursor Motion — Pointer Physics, 3D Tilt, Hero Cube & Universal Scroll Reveal */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function autoWireInnerPages() {
    var body = document.body;
    if (!body || body.classList.contains('home')) return;

    // 1. Auto-attach scroll reveal to inner-page sections & cards
    var targets = document.querySelectorAll(
      'main .serk-ov-card, main .wpr-grid-item, main > section:not(:first-child), div[data-elementor-type="wp-page"] > .elementor-section:not(:first-child)'
    );
    targets.forEach(function (el) {
      if (!el.classList.contains('serk-motion-reveal') && !el.closest('.serk-anim-header')) {
        el.classList.add('serk-motion-reveal');
      }
    });

    // 2. Auto-attach cursor depth & 3D tilt to inner-page cards & images
    document.querySelectorAll('.serk-ov-card, .wpr-grid-item-inner').forEach(function (card) {
      if (!card.hasAttribute('data-tilt')) {
        card.setAttribute('data-tilt', '');
      }
    });

    document.querySelectorAll('.serk-ov-media, .wpr-grid-media-wrap, .elementor-image').forEach(function (media) {
      if (!media.classList.contains('serk-depth-media')) {
        media.classList.add('serk-depth-media');
      }
      if (!media.hasAttribute('data-depth')) {
        media.setAttribute('data-depth', '10');
      }
    });
  }

  function initSerkCursorMotion() {
    var root = document.documentElement;
    var body = document.body;
    if (!body) return;

    autoWireInnerPages();

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

    // 1. Scroll Reveal Observer
    var reveals = document.querySelectorAll('.serk-motion-reveal');
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) {
        el.classList.add('is-visible');
      });
    } else if (reveals.length > 0) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
      );
      reveals.forEach(function (el) {
        observer.observe(el);
      });
    }

    if (reduced || coarse) return;

    // 2. Cursor Halo Element
    var halo = document.getElementById('serk-cursor-halo');
    if (!halo) {
      halo = document.createElement('div');
      halo.id = 'serk-cursor-halo';
      halo.className = 'serk-cursor-halo';
      halo.setAttribute('aria-hidden', 'true');
      body.appendChild(halo);
    }

    var target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var current = { x: target.x, y: target.y };
    var tiltTarget = { x: 0, y: 0 };
    var tiltCurrent = { x: 0, y: 0 };
    var activeTilt = null;
    var smoothScroll = window.scrollY || 0;
    var visible = 0;

    var interactiveSelector = 'a, button, [role="button"], .serk-ov-card, .serk-cm-dir-row, .serk-client-box, .wpr-grid-item-inner';

    document.addEventListener(
      'pointermove',
      function (event) {
        target.x = event.clientX;
        target.y = event.clientY;
        root.style.setProperty('--pointer-x', String(event.clientX / window.innerWidth - 0.5));
        root.style.setProperty('--pointer-y', String(event.clientY / window.innerHeight - 0.5));
        visible = 1;
        halo.style.opacity = '1';

        var targetEl = event.target && event.target.closest ? event.target : null;
        var isInteractive = targetEl ? Boolean(targetEl.closest(interactiveSelector)) : false;
        halo.classList.toggle('halo-active', isInteractive);

        var card = targetEl ? targetEl.closest('[data-depth]') : null;
        var tilt = targetEl ? targetEl.closest('[data-tilt]') : null;

        if (activeTilt && activeTilt !== tilt) {
          activeTilt.style.setProperty('--rx', '0deg');
          activeTilt.style.setProperty('--ry', '0deg');
        }

        document.querySelectorAll('[data-depth]').forEach(function (item) {
          if (item !== card) {
            item.style.setProperty('--px', '0px');
            item.style.setProperty('--py', '0px');
          }
        });

        if (card) {
          var rect = card.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            var depth = Number(card.getAttribute('data-depth') || 8);
            card.style.setProperty('--px', (((event.clientX - rect.left) / rect.width - 0.5) * depth) + 'px');
            card.style.setProperty('--py', (((event.clientY - rect.top) / rect.height - 0.5) * depth) + 'px');
          }
        }

        if (tilt) {
          var tRect = tilt.getBoundingClientRect();
          if (tRect.width > 0 && tRect.height > 0) {
            activeTilt = tilt;
            tiltTarget.x = ((event.clientY - tRect.top) / tRect.height - 0.5) * -6;
            tiltTarget.y = ((event.clientX - tRect.left) / tRect.width - 0.5) * 6;
          }
        } else {
          activeTilt = null;
          tiltTarget.x = 0;
          tiltTarget.y = 0;
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', function () {
      visible = 0;
      halo.style.opacity = '0';
      halo.classList.remove('halo-active');
      document.querySelectorAll('[data-depth]').forEach(function (item) {
        item.style.setProperty('--px', '0px');
        item.style.setProperty('--py', '0px');
      });
      if (activeTilt) {
        activeTilt.style.setProperty('--rx', '0deg');
        activeTilt.style.setProperty('--ry', '0deg');
      }
      activeTilt = null;
      tiltTarget.x = 0;
      tiltTarget.y = 0;
    });

    function tick() {
      current.x += (target.x - current.x) * 0.16;
      current.y += (target.y - current.y) * 0.16;
      tiltCurrent.x += (tiltTarget.x - tiltCurrent.x) * 0.12;
      tiltCurrent.y += (tiltTarget.y - tiltCurrent.y) * 0.12;
      smoothScroll += ((window.scrollY || 0) - smoothScroll) * 0.08;

      halo.style.transform =
        'translate3d(' +
        current.x +
        'px, ' +
        current.y +
        'px, 0) translate3d(-50%, -50%, 0) scale(' +
        (visible ? 1 : 0.72) +
        ')';

      root.style.setProperty('--global-rx', ((current.y / window.innerHeight - 0.5) * -8) + 'deg');
      root.style.setProperty('--global-ry', ((current.x / window.innerWidth - 0.5) * 10) + 'deg');

      if (activeTilt) {
        activeTilt.style.setProperty('--rx', tiltCurrent.x + 'deg');
        activeTilt.style.setProperty('--ry', tiltCurrent.y + 'deg');
      }

      document.querySelectorAll('[data-float]').forEach(function (item) {
        var speed = Number(item.getAttribute('data-float') || 0.05);
        item.style.setProperty('--scroll-depth', (smoothScroll * speed) + 'px');
      });

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSerkCursorMotion);
  } else {
    initSerkCursorMotion();
  }
})();
