(function () {
  var storageKey = 'serk_active_theme';
  var inPreview = window.parent !== window && new URLSearchParams(location.search).get('theme-preview') === '1';
  var variables = {
    surfaceColor: 'bg',
    surfaceAltColor: 'card-bg',
    primaryColor: 'primary',
    secondaryColor: 'secondary',
    accentColor: 'accent',
    shellColor: 'shell',
    heroColor: 'hero',
    onShellColor: 'on-shell',
    shellActionColor: 'shell-action',
    textColor: 'text',
    textMutedColor: 'text-muted',
    borderColor: 'border'
  };

  function contrastInk(color) {
    var channels = [1, 3, 5].map(function (index) {
      var channel = parseInt(color.slice(index, index + 2), 16) / 255;
      return channel <= .04045 ? channel / 12.92 : Math.pow((channel + .055) / 1.055, 2.4);
    });
    return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2] > .179 ? '#111111' : '#FFFFFF';
  }

  function applyTheme(theme) {
    if (!theme || typeof theme !== 'object') return;

    var style = document.documentElement.style;
    function set(name, value) {
      style.setProperty('--serk-theme-' + name, value);
    }
    Object.keys(variables).forEach(function (key) {
      var color = theme[key];
      if (/^#[\da-f]{6}$/i.test(color)) set(variables[key], color);
    });
    ['primary', 'secondary', 'shell-action'].forEach(function (name) {
      var color = style.getPropertyValue('--serk-theme-' + name);
      if (color) set('on-' + name, contrastInk(color));
    });
    if (/^(?:[0-9]|1[0-9]|2[0-4])px$/.test(theme.borderRadius)) set('radius', theme.borderRadius);
    if (/^[A-Za-z ]{1,32}$/.test(theme.fontHeading)) set('font-heading', "'" + theme.fontHeading + "'");
    if (/^[A-Za-z ]{1,32}$/.test(theme.fontBody)) set('font-body', "'" + theme.fontBody + "'");
    set('utility-display', theme.headerLayout === 'ONE_ROW' ? 'none' : 'block');
  }

  if (inPreview) {
    window.addEventListener('message', function (event) {
      if (event.origin === location.origin && event.source === window.parent && event.data?.type === 'serk:theme-preview') {
        applyTheme(event.data.theme);
      }
    });
    document.addEventListener('click', function (event) {
      if (event.target instanceof Element && event.target.closest('a')) event.preventDefault();
    });
    return;
  }

  var revision = 0;
  fetch('/api/admin/theme', { cache: 'no-store' })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (theme) { if (revision === 0) applyTheme(theme); })
    .catch(function () {});

  window.addEventListener('storage', function (event) {
    if (event.key !== storageKey || !event.newValue) return;
    try {
      applyTheme(JSON.parse(event.newValue));
      revision++;
    } catch {}
  });
})();
