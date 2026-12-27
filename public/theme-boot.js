// Synchrones Farbwelt-Boot vor dem ersten Paint (kein Aufblitzen, CSP-sicher).
(function () {
  try {
    var q = new URLSearchParams(location.search).get('theme');
    var stored = localStorage.getItem('sf_farbwelt_v1');
    var world =
      q === 'pastel' || q === 'night'
        ? q
        : stored === 'pastel' || stored === 'night'
          ? stored
          : 'pastel';
    document.documentElement.dataset.theme = world;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', world === 'night' ? '#081326' : '#f8f7ff');
  } catch (_e) {
    document.documentElement.dataset.theme = 'pastel';
  }
})();
