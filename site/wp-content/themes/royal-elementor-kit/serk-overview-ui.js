/**
 * SERK Technologies Group - Editorial Overview UI (Grid / List Toggle + Filtering + Lightbox)
 * Inspired by gregorcollienne.com minimalist overview architecture, adapted to SERK brand tokens.
 */
(function () {
  function initOverviewControls() {
    var toggles = document.querySelectorAll('[data-serk-view-toggle]');
    toggles.forEach(function (toggleGroup) {
      var targetSelector = toggleGroup.getAttribute('data-serk-view-toggle');
      var container = document.querySelector(targetSelector);
      if (!container) return;

      var buttons = toggleGroup.querySelectorAll('[data-view-mode]');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-view-mode');
          buttons.forEach(function (b) {
            var isActive = b === btn;
            b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            b.classList.toggle('is-active', isActive);
          });

          if (mode === 'list') {
            container.classList.add('serk-view-list');
            container.classList.remove('serk-view-grid');
          } else {
            container.classList.add('serk-view-grid');
            container.classList.remove('serk-view-list');
          }
        });
      });
    });

    // Gallery category filter pills
    var filterBar = document.querySelector('[data-serk-filter-bar]');
    if (filterBar) {
      var targetSel = filterBar.getAttribute('data-serk-filter-bar');
      var grid = document.querySelector(targetSel);
      if (grid) {
        var pills = filterBar.querySelectorAll('[data-filter-cat]');
        pills.forEach(function (pill) {
          pill.addEventListener('click', function () {
            var cat = pill.getAttribute('data-filter-cat');
            pills.forEach(function (p) {
              var active = p === pill;
              p.classList.toggle('active', active);
              p.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            var items = grid.querySelectorAll('[data-item-cat]');
            items.forEach(function (item) {
              var itemCat = (item.getAttribute('data-item-cat') || '').toLowerCase();
              if (cat === 'all' || itemCat.indexOf(cat.toLowerCase()) !== -1) {
                item.style.display = '';
              } else {
                item.style.display = 'none';
              }
            });
          });
        });
      }
    }

    // Minimalist Lightbox for Gallery images
    var galleryImgs = document.querySelectorAll('[data-serk-lightbox]');
    if (galleryImgs.length > 0) {
      var overlay = document.createElement('div');
      overlay.className = 'serk-lightbox-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Media preview');
      overlay.innerHTML =
        '<div class="serk-lightbox-inner">' +
          '<button type="button" class="serk-lightbox-close" aria-label="Close preview">&times;</button>' +
          '<img class="serk-lightbox-img" src="" alt="" />' +
          '<div class="serk-lightbox-caption"></div>' +
        '</div>';
      document.body.appendChild(overlay);

      var lbImg = overlay.querySelector('.serk-lightbox-img');
      var lbCap = overlay.querySelector('.serk-lightbox-caption');
      var lbClose = overlay.querySelector('.serk-lightbox-close');

      var activeTrigger;
      var previousOverflow;

      function closeLb() {
        overlay.classList.remove('open');
        document.body.style.overflow = previousOverflow;
        if (activeTrigger) activeTrigger.focus();
      }

      overlay.addEventListener('keydown', function (event) {
        if (event.key === 'Tab') {
          event.preventDefault();
          lbClose.focus();
        }
      });

      lbClose.addEventListener('click', closeLb);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeLb();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeLb();
      });

      galleryImgs.forEach(function (trigger) {
        trigger.addEventListener('click', function () {
          var src = trigger.getAttribute('data-serk-lightbox');
          var title = trigger.getAttribute('data-serk-title') || '';
          var cap = trigger.getAttribute('data-serk-caption') || '';
          lbImg.src = src;
          lbImg.alt = title;
          var label = document.createElement('strong');
          label.textContent = title;
          lbCap.replaceChildren(label, cap ? ' — ' + cap : '');
          activeTrigger = trigger;
          previousOverflow = document.body.style.overflow;
          overlay.classList.add('open');
          document.body.style.overflow = 'hidden';
          lbClose.focus();
        });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOverviewControls);
  } else {
    initOverviewControls();
  }
})();
