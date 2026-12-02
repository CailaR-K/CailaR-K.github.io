/* =====================================================================
   Caila Robson-Kullman — Portfolio scripts (no dependencies)
   - Mobile menu
   - Image galleries in case studies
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
