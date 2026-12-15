// Small behaviour for the pages around the lesson: the narrow-screen menu and the library "Labels" toggles
// (each toggle swaps the picture, its alt text and the PNG its download link points at).
(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  if (btn && nav) {
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('open', open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        btn.setAttribute('aria-expanded', 'false');
        nav.classList.remove('open');
        btn.focus();
      }
    });
  }

  var toggles = document.querySelectorAll('.label-toggle');
  Array.prototype.forEach.call(toggles, function (b) {
    b.addEventListener('click', function () {
      var fig = b.closest('figure');
      var im = fig && fig.querySelector('img');
      if (!im) return;
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      im.src = on ? b.dataset.on : b.dataset.off;
      im.alt = on ? b.dataset.onAlt : b.dataset.offAlt;
      // the download link follows the picture on show
      var dl = fig.querySelector('a.dl');
      if (dl && b.dataset.onPng) {
        dl.href = on ? b.dataset.onPng : b.dataset.offPng;
        var vh = dl.querySelector('.vh');
        if (vh) vh.textContent = ', ' + im.alt;
        var size = dl.querySelector('.dl-size');
        if (size) size.textContent = '(' + (on ? b.dataset.onSize : b.dataset.offSize) + ')';
      }
    });
  });
})();

/* Opened straight from a folder: the browser blocks the 3D model, so say how to open it properly. */
(function () {
  if (location.protocol !== 'file:') return;
  var p = document.createElement('p');
  p.setAttribute('role', 'status');
  p.style.cssText = 'margin:0;padding:14px 20px;background:#1E2A2C;color:#fff;font:600 17px/1.5 system-ui,sans-serif;position:sticky;top:0;z-index:50';
  p.textContent = 'You opened this page straight from a folder, so the browser can\u2019t load the 3D model and the lesson would show recordings instead. Close this tab and double-click \u201cPlay the sample.bat\u201d in the same folder.';
  document.body.insertBefore(p, document.body.firstChild);
})();
