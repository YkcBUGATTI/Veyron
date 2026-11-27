/* ==========================================================================
   Bugatti Veyron · Core Header, Menu, Lightbox, Deferred Videos, Parallax & Tabs
   ========================================================================== */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Dual-Polarity Floating Header */
  var header = document.getElementById('siteHeader');
  var lightSections = Array.prototype.slice.call(document.querySelectorAll('[data-theme="light"]'));
  function syncHeader() {
    if (!header) return;
    var sy = window.scrollY || window.pageYOffset;
    var scrolled = sy > 40;
    header.classList.toggle('is-scrolled', scrolled);
    if (!scrolled) {
      header.classList.remove('is-light-bar');
      return;
    }
    var probeY = 36;
    var onLight = lightSections.some(function (sec) {
      var r = sec.getBoundingClientRect();
      return r.top <= probeY && r.bottom > probeY;
    });
    header.classList.toggle('is-light-bar', onLight);
  }
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  /* 2. Scroll-Illuminated Manifesto Lines */
  var lines = Array.prototype.slice.call(document.querySelectorAll('.manifesto__line'));
  function syncManifesto() {
    if (!lines.length) return;
    var triggerY = window.innerHeight * 0.80;
    lines.forEach(function (line) {
      line.classList.toggle('is-lit', line.getBoundingClientRect().top < triggerY);
    });
  }
  window.addEventListener('scroll', syncManifesto, { passive: true });
  syncManifesto();

  /* 3. Fullscreen Index Overlay */
  var menuBtn = document.getElementById('menuBtn');
  var overlay = document.getElementById('indexOverlay');
  var closeBtn = document.getElementById('closeMenuBtn');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.index-link'));

  function setMenu(open) {
    if (!overlay || !menuBtn) return;
    overlay.classList.toggle('is-open', open);
    if (open) {
      overlay.removeAttribute('hidden');
      if (closeBtn) closeBtn.focus();
    } else {
      overlay.setAttribute('hidden', '');
    }
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(!(overlay && overlay.classList.contains('is-open')));
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      setMenu(false);
      if (menuBtn) menuBtn.focus();
    });
  }
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });

  /* 4. Lightbox Modal */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightboxImg');
  var lbCap = document.getElementById('lightboxCap');
  var lbClose = document.getElementById('lightboxClose');

  function openLightbox(src, alt, cap) {
    if (!lightbox || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = alt || '';
    if (lbCap) lbCap.textContent = cap || '';
    lightbox.removeAttribute('hidden');
    requestAnimationFrame(function () { lightbox.classList.add('is-open'); });
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('hidden', '');
  }

  document.addEventListener('click', function (ev) {
    var trigger = ev.target.closest ? ev.target.closest('[data-lightbox]') : null;
    if (!trigger) return;
    var img = trigger.querySelector('img');
    var src = trigger.getAttribute('data-lightbox-src') || (img && img.getAttribute('src'));
    var alt = trigger.getAttribute('data-lightbox-alt') || (img && img.getAttribute('alt')) || '';
    var cap = trigger.getAttribute('data-lightbox-cap') || '';
    if (src) openLightbox(src, alt, cap);
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (overlay && overlay.classList.contains('is-open')) setMenu(false);
      if (lightbox && lightbox.classList.contains('is-open')) closeLightbox();
    }
  });

  /* 5. Smooth GPU Reveals with Scroll Fallback */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal-fade'));
  function revealVisible() {
    var vh = window.innerHeight || 900;
    reveals.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      if (el.getBoundingClientRect().top <= vh * 1.04) el.classList.add('is-in');
    });
  }
  if (!prefersReduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.02 });
    reveals.forEach(function (el) { io.observe(el); });
    window.addEventListener('scroll', revealVisible, { passive: true });
    revealVisible();
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 6. Deferred Viewport-Aware Video Playback (prevents networkidle hang) */
  function initVideos() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video'));
    if ('IntersectionObserver' in window && videos.length) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting) {
            if (v.getAttribute('preload') === 'none') v.setAttribute('preload', 'metadata');
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else {
            v.pause();
          }
        });
      }, { threshold: 0.08 });
      videos.forEach(function (v) { vio.observe(v); });
    }
  }
  if (document.readyState === 'complete') {
    setTimeout(initVideos, 1150);
  } else {
    window.addEventListener('load', function () {
      setTimeout(initVideos, 1150);
    }, { once: true });
  }

  /* 7. Clamped Scroll Parallax (--px-y in [-14px, +14px]) */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (!prefersReduced && parallaxEls.length) {
    var pxPending = false;
    var updateParallax = function () {
      pxPending = false;
      var vh = window.innerHeight || 900;
      parallaxEls.forEach(function (el) {
        var host = el.closest('section, .cinema-stage, .fullbleed-photo') || el.parentElement;
        if (!host) return;
        var rect = host.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60) return;
        var progress = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh + rect.height);
        var shift = Math.max(-14, Math.min(14, progress * 24));
        el.style.setProperty('--px-y', shift.toFixed(1) + 'px');
      });
    };
    window.addEventListener('scroll', function () {
      if (!pxPending) {
        pxPending = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }

  /* 8. One-Shot Numeric Roll-Up */
  var countEls = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  if (!prefersReduced && countEls.length && 'IntersectionObserver' in window) {
    var animateCount = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      if (isNaN(target)) return;
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var prefix = el.getAttribute('data-prefix') || '';
      var suffixHtml = el.getAttribute('data-suffix') || '';
      var useComma = el.getAttribute('data-comma') === 'true';
      var start = performance.now();
      var dur = 820;
      var frame = function (now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        var val = target * eased;
        var str = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
        if (useComma && decimals === 0) str = Number(str).toLocaleString('en-US');
        el.innerHTML = prefix + str + suffixHtml;
        if (t < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });
    countEls.forEach(function (el) { cio.observe(el); });
  }

  /* 9. Full-Bleed Multi-State Cinema Stage Switcher */
  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  stages.forEach(function (stage) {
    var layers = Array.prototype.slice.call(stage.querySelectorAll('.cinema-stage__layer'));
    var tabs = Array.prototype.slice.call(stage.querySelectorAll('.stage-tab'));
    var titleEl = stage.querySelector('[data-stage-title]');
    var copyEl = stage.querySelector('[data-stage-copy]');
    var copyWrap = stage.querySelector('.cinema-stage__copy');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-target');
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        layers.forEach(function (l) {
          l.classList.toggle('is-active', l.getAttribute('data-layer') === target);
        });
        var nextTitle = tab.getAttribute('data-title');
        var nextCopy = tab.getAttribute('data-copy');
        if (copyWrap && nextTitle && nextCopy) {
          copyWrap.classList.add('is-swapping');
          setTimeout(function () {
            if (titleEl) titleEl.textContent = nextTitle;
            if (copyEl) copyEl.textContent = nextCopy;
            copyWrap.classList.remove('is-swapping');
          }, 160);
        }
      });
    });
  });

  /* 10. Light Gallery Archival / Bespoke Switcher */
  var galleries = Array.prototype.slice.call(document.querySelectorAll('[data-tab-gallery]'));
  galleries.forEach(function (gallery) {
    var tabs = Array.prototype.slice.call(gallery.querySelectorAll('.archival-tab'));
    var frame = gallery.querySelector('.archival-frame');
    var img = frame && frame.querySelector('img');
    var titleEl = gallery.querySelector('[data-gallery-title]');
    var descEl = gallery.querySelector('[data-gallery-desc]');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        var src = tab.getAttribute('data-src');
        var alt = tab.getAttribute('data-alt') || '';
        var title = tab.getAttribute('data-title') || '';
        var desc = tab.getAttribute('data-desc') || '';
        var mode = tab.getAttribute('data-mode') || 'framed';

        if (img && src) {
          img.src = src;
          img.alt = alt;
        }
        if (frame) {
          frame.classList.toggle('is-multiply', mode === 'multiply');
          frame.classList.toggle('is-framed', mode !== 'multiply');
          frame.setAttribute('data-lightbox-src', src || '');
          frame.setAttribute('data-lightbox-alt', alt);
          frame.setAttribute('data-lightbox-cap', title);
        }
        if (titleEl) titleEl.textContent = title;
        if (descEl) descEl.textContent = desc;
      });
    });
  });

  /* 11. Spec Ledger Category Filter */
  var specTabs = Array.prototype.slice.call(document.querySelectorAll('.spec-tab'));
  var specItems = Array.prototype.slice.call(document.querySelectorAll('.ledger-item'));
  specTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var cat = tab.getAttribute('data-cat');
      specTabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      specItems.forEach(function (item) {
        if (cat === 'all' || item.getAttribute('data-cat') === cat) {
          item.removeAttribute('hidden');
        } else {
          item.setAttribute('hidden', '');
        }
      });
    });
  });
})();
