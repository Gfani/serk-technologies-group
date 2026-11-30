(function () {
  var gallery = document.querySelector('.serk-photo-gallery');
  if (!gallery) return;

  var track = gallery.querySelector('[data-gallery-track]');
  if (!track) return;

  var categoryNav = gallery.querySelector('[data-gallery-categories]');
  var categoryLinks = Array.from(categoryNav.querySelectorAll('[data-gallery-category]'));
  var panels = Array.from(track.querySelectorAll('[data-photo-category]'));
  var scrollButtons = gallery.querySelectorAll('[data-gallery-scroll]');
  var status = gallery.querySelector('[data-gallery-status]');
  var viewer = gallery.querySelector('dialog');
  var viewerImage = viewer.querySelector('img');
  var viewerTitle = viewer.querySelector('h2');
  var viewerCaption = viewer.querySelector('[data-gallery-caption]');
  var viewerNotes = viewer.querySelector('[data-gallery-notes]');
  var viewerButtons = viewer.querySelectorAll('[data-gallery-step]');
  var focusedPhoto;
  var viewerIndex = 0;
  var visiblePanels = panels;
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function syncScrollControls() {
    scrollButtons[0].disabled = track.scrollLeft < 2;
    scrollButtons[1].disabled = track.scrollWidth - track.clientWidth - track.scrollLeft < 2;
  }

  function updateCategory() {
    var requested = (new URLSearchParams(location.search).get('category') || '').trim().toLowerCase();
    var active = categoryLinks.find(function (link) { return link.dataset.galleryCategory === requested; }) || categoryLinks[0];
    var key = active.dataset.galleryCategory;
    categoryLinks.forEach(function (link) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    visiblePanels = panels.filter(function (panel) {
      var match = !key || panel.dataset.photoCategory === key;
      panel.hidden = !match;
      return match;
    });
    track.scrollLeft = 0;
    var count = visiblePanels.length;
    status.textContent = count + (count === 1 ? ' photograph' : ' photographs') + (key ? ' in ' + active.textContent : '');
    syncScrollControls();
  }

  categoryNav.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-gallery-category]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hasAttribute('aria-current')) return;
    var url = new URL(location.href);
    if (link.dataset.galleryCategory) url.searchParams.set('category', link.dataset.galleryCategory);
    else url.searchParams.delete('category');
    history.pushState(null, '', url);
    updateCategory();
  });
  window.addEventListener('popstate', updateCategory);
  track.addEventListener('scroll', syncScrollControls, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(syncScrollControls).observe(track);
  else window.addEventListener('resize', syncScrollControls);

  track.addEventListener('load', syncScrollControls, true);

  gallery.addEventListener('wheel', function (event) {
    if (viewer.open || event.defaultPrevented || event.ctrlKey || event.metaKey) return;
    var horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (horizontal && categoryNav.contains(event.target)) return;

    var delta = horizontal ? event.deltaX : event.deltaY;
    var scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    var remaining = track.scrollWidth - track.clientWidth - track.scrollLeft;
    if (!delta || (delta < 0 ? track.scrollLeft < 1 : remaining < 1)) return;

    if (event.cancelable) event.preventDefault();
    track.scrollBy({ left: delta * scale, behavior: 'instant' });
  }, { passive: false });

  scrollButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var padding = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
      var direction = Number(button.dataset.galleryScroll);
      var positions = visiblePanels.map(function (panel) { return panel.offsetLeft - padding; });
      var left = track.scrollLeft;
      var position = direction > 0
        ? positions.find(function (value) { return value > left + 1; })
        : positions.reverse().find(function (value) { return value < left - 1; });
      track.scrollTo({ left: position ?? (direction > 0 ? track.scrollWidth : 0), behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    });
  });

  function showPhoto(index) {
    if (index < 0 || index >= visiblePanels.length) return;
    viewerIndex = index;
    var trigger = visiblePanels[index].querySelector('.serk-photo-trigger');
    var photo = trigger.querySelector('img');
    viewerImage.src = photo.getAttribute('src');
    viewerImage.alt = photo.alt;
    viewerTitle.textContent = trigger.dataset.photoTitle;
    viewerCaption.textContent = trigger.dataset.photoCaption;
    viewerTitle.hidden = !viewerTitle.textContent;
    viewerCaption.hidden = !viewerCaption.textContent;
    viewerNotes.hidden = viewerTitle.hidden && viewerCaption.hidden;
    var focusedControl = document.activeElement;
    viewerButtons[0].disabled = index === 0;
    viewerButtons[1].disabled = index === visiblePanels.length - 1;
    if (focusedControl === viewerButtons[0] && viewerButtons[0].disabled) viewerButtons[1].focus();
    if (focusedControl === viewerButtons[1] && viewerButtons[1].disabled) viewerButtons[0].focus();
  }

  track.addEventListener('click', function (event) {
    var trigger = event.target.closest('.serk-photo-trigger');
    if (!trigger) return;
    focusedPhoto = trigger;
    showPhoto(visiblePanels.indexOf(trigger.closest('.serk-photo-panel')));
    viewer.showModal();
  });

  viewer.querySelector('[data-gallery-close]').addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('click', function (event) {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', function () {
    viewerImage.removeAttribute('src');
    if (focusedPhoto) focusedPhoto.focus({ preventScroll: true });
  });
  viewerButtons.forEach(function (button) {
    button.addEventListener('click', function () { showPhoto(viewerIndex + Number(button.dataset.galleryStep)); });
  });
  document.addEventListener('keydown', function (event) {
    if (!viewer.open || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    showPhoto(viewerIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  updateCategory();
})();
