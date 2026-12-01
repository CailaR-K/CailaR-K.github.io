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
