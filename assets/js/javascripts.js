/* =====================================================================
   Caila Robson-Kullman — Portfolio scripts
   - Mobile menu
   - Image galleries in case studies
   - PDF slideshows (loads PDF.js only on pages that have one)
   - "Contents" highlight on case study pages
   - Back to top
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    // Close the overlay if the window grows past the mobile breakpoint.
    window.matchMedia('(min-width: 880px)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Galleries ---------- */
  document.querySelectorAll('[data-gallery]').forEach(function (gallery) {
    var slides = gallery.querySelectorAll('[data-slide]');
    var caption = gallery.querySelector('[data-caption]');
    var index = 0;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (slide, n) { slide.hidden = n !== index; });
      var img = slides[index].querySelector('img');
      if (caption) caption.textContent = (img ? img.alt : '') + ' · ' + (index + 1) + ' of ' + slides.length;
    }

    gallery.querySelector('[data-prev]').addEventListener('click', function () { show(index - 1); });
    gallery.querySelector('[data-next]').addEventListener('click', function () { show(index + 1); });
    show(0);
  });

  /* ---------- PDF slideshows ----------
     Markup: <figure data-pdf-gallery data-src="file.pdf"> with a <canvas>,
     an <ol data-pdf-captions> (one <li> per page), a [data-caption],
     and [data-prev]/[data-next] buttons. Pages are drawn with PDF.js.
     Current browsers get the modern PDF.js build; older ones (or any where
     the modern build fails) get the legacy build, which adds what they lack.
     If neither works, the "Open PDF" link is shown instead. */
  var PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
  var pdfGalleries = document.querySelectorAll('[data-pdf-gallery]');

  function loadPdfJs(legacy) {
    var base = PDFJS_BASE + (legacy ? 'legacy/' : '') + 'build/';
    // import() is wrapped so very old browsers that can't parse it don't
    // lose the rest of this file; they go straight to the fallback link.
    var load;
    try { load = new Function('u', 'return import(u)'); }
    catch (err) { return Promise.reject(err); }
    return load(base + 'pdf.min.mjs').then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      return lib;
    });
  }

  function setupPdfGallery(gallery) {
    var canvas = gallery.querySelector('canvas');
    var caption = gallery.querySelector('[data-caption]');
    var captions = Array.prototype.map.call(gallery.querySelectorAll('[data-pdf-captions] li'), function (li) {
      return li.textContent.trim();
    });
    var prev = gallery.querySelector('[data-prev]');
    var next = gallery.querySelector('[data-next]');
    var doc = null, page = 1, cache = {}, kept = [];
    var KEEP = 6; // drawn pages held in memory at once

    // Draw a page to its own off-screen canvas, and keep the most recent few.
    function renderPage(n) {
      if (cache[n]) return cache[n];
      kept.push(n);
      while (kept.length > KEEP) {
        var drop = kept.shift();
        if (drop === page) { kept.push(drop); continue; }
        delete cache[drop];
      }
      cache[n] = doc.getPage(n).then(function (p) {
        var base = p.getViewport({ scale: 1 });
        var scale = (canvas.parentNode.clientWidth / base.width) * (window.devicePixelRatio || 1);
        var viewport = p.getViewport({ scale: scale });
        var off = document.createElement('canvas');
        off.width = Math.floor(viewport.width);
        off.height = Math.floor(viewport.height);
        off.ratio = base.width + ' / ' + base.height;
        return p.render({ canvasContext: off.getContext('2d'), viewport: viewport }).promise.then(function () { return off; });
      });
      cache[n].catch(function () { delete cache[n]; });
      return cache[n];
    }

    // Get the pages either side of the current one ready, so the next
    // click is instant.
    function prepareNeighbours(n) {
      var total = doc.numPages;
      [n % total + 1, (n - 2 + total) % total + 1].forEach(function (m) {
        if (m !== n) renderPage(m).catch(function () {});
      });
    }

    function render() {
      var n = page;
      gallery.classList.add('is-busy'); // fades the slide until the page is drawn
      return renderPage(n).then(function (off) {
        if (n !== page) return; // the visitor has already moved on
        gallery.classList.remove('is-busy');
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.style.aspectRatio = off.ratio;
        canvas.getContext('2d').drawImage(off, 0, 0);
        var label = captions[n - 1] || ('Page ' + n);
        canvas.setAttribute('aria-label', label);
        caption.textContent = label + ' · ' + n + ' of ' + doc.numPages;
        gallery.classList.add('is-ready');
        prepareNeighbours(n);
      });
    }

    function go(n) {
      if (!doc) return;
      page = ((n - 1 + doc.numPages) % doc.numPages) + 1;
      render();
    }

    prev.addEventListener('click', function () { go(page - 1); });
    next.addEventListener('click', function () { go(page + 1); });

    // Redraw sharper or smaller only when the width changes (not when a
    // phone's address bar shows or hides).
    var resizeTimer, lastWidth = canvas.parentNode.clientWidth;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var w = canvas.parentNode.clientWidth;
        if (!doc || w === lastWidth) return;
        lastWidth = w;
        cache = {}; kept = [];
        render();
      }, 200);
    });

    // Size the slide area to the tallest page, so the caption and arrows
    // stay put when pages have different shapes.
    function fitStage() {
      var jobs = [];
      for (var i = 1; i <= doc.numPages; i++) jobs.push(doc.getPage(i));
      return Promise.all(jobs).then(function (pages) {
        var tallest = 0;
        pages.forEach(function (p) {
          var v = p.getViewport({ scale: 1 });
          tallest = Math.max(tallest, v.height / v.width);
        });
        canvas.parentNode.style.aspectRatio = '1000 / ' + Math.round(tallest * 1000);
      });
    }

    // Open the PDF with one build and show page 1; resolves once it's drawn.
    function open(lib, legacy) {
      return lib.getDocument(gallery.getAttribute('data-src')).promise.then(function (d) {
        doc = d; page = 1; cache = {}; kept = [];
        return fitStage().then(render);
      }).then(function () {
        prev.disabled = next.disabled = false;
        gallery.setAttribute('data-pdfjs', legacy ? 'legacy' : 'modern');
      }, function (err) {
        doc = null;
        throw err;
      });
    }

    function attempt(legacy) {
      return loadPdfJs(legacy).then(function (lib) { return open(lib, legacy); });
    }

    function start() {
      lastWidth = canvas.parentNode.clientWidth;
      var modernOk = typeof Promise.withResolvers === 'function';
      (modernOk ? attempt(false) : Promise.reject())
        .catch(function () { return attempt(true); })
        .catch(function () { gallery.classList.add('is-failed'); });
    }

    // Wait until the slideshow is on screen with a width (for example, after
    // the password gate is unlocked) before drawing pages to fit it.
    var stage = canvas.parentNode;
    if (stage.clientWidth > 0 || typeof ResizeObserver === 'undefined') {
      start();
    } else {
      var watcher = new ResizeObserver(function () {
        if (stage.clientWidth > 0) { watcher.disconnect(); start(); }
      });
      watcher.observe(stage);
    }
  }

  pdfGalleries.forEach(setupPdfGallery);

  /* ---------- Contents highlight ---------- */
  var tocLinks = document.querySelectorAll('.toc a');
  var sections = document.querySelectorAll('.cs-section');

  if (tocLinks.length && sections.length) {
    var active = -1;
    var ticking = false;

    function update() {
      ticking = false;
      var current = 0;
      sections.forEach(function (s, i) {
        if (s.getBoundingClientRect().top < 160) current = i;
      });
      if (current === active) return;
      active = current;
      tocLinks.forEach(function (a, i) {
        a.classList.toggle('is-active', i === current);
        if (i === current) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Password-protected case study ----------
     Runs only on pages that include a [data-gate] form (MetricLy & MaraSpace).
     Note: this is a simple visitor gate, not real security — a static site's
     HTML can always be read directly. */
  var GATE_PASSWORD = '10';
  var gate = document.querySelector('[data-gate]');

  if (gate) {
    var input = gate.querySelector('input');
    var error = gate.querySelector('.gate__error');
    var storageKey = 'crk-unlocked-' + gate.getAttribute('data-gate-key');

    gate.addEventListener('submit', function (e) {
      e.preventDefault();
      if (input.value.trim() === GATE_PASSWORD) {
        try { sessionStorage.setItem(storageKey, 'yes'); } catch (err) {}
        document.documentElement.classList.remove('is-locked');
        window.scrollTo(0, 0);
        var title = document.querySelector('#case-study h1');
        if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
        // The contents list measures sections that were hidden until now.
        window.dispatchEvent(new Event('scroll'));
      } else {
        error.textContent = input.value ? 'Incorrect password. Please try again.' : 'Please enter the password.';
        input.setAttribute('aria-invalid', 'true');
        input.select();
      }
    });

    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid')) {
        input.removeAttribute('aria-invalid');
        error.textContent = '';
      }
    });
  }

  /* ---------- Back to top ---------- */
  document.querySelectorAll('[data-top]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      var main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    });
  });
})();
