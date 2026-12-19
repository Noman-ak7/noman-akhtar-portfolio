(function () {
  'use strict';

  var VALID_ROUTES = ['/', '/work', '/about', '/blog', '/contact'];
  var EMAIL_ADDRESS = 'ak.noman721@gmail.com';
  var THEME_KEY = 'noman-portfolio-theme';

  var header = document.getElementById('site-header');
  var burger = document.getElementById('burger');
  var mobilePanel = document.getElementById('mobile-panel');
  var drawerBackdrop = document.getElementById('drawer-backdrop');
  var drawerClose = document.getElementById('drawer-close');
  var themeToggle = document.getElementById('theme-toggle');
  var themeToggleText = document.getElementById('theme-toggle-text');
  var backToTopBtn = document.getElementById('back-to-top');
  var downloadCvBtn = document.getElementById('download-cv-btn');
  var contactForm = document.getElementById('contact-form');
  var formFeedback = document.getElementById('form-feedback');
  var copyEmailBtn = document.getElementById('copy-email-btn');
  var footerYear = document.getElementById('footer-year');

  var pages = Array.prototype.slice.call(document.querySelectorAll('.page-view'));
  var routeLinks = Array.prototype.slice.call(document.querySelectorAll('[data-route]'));
  var backButtons = Array.prototype.slice.call(document.querySelectorAll('[data-back]'));

  var currentRoute = '/';
  var routeHistoryStack = [];
  var isPoppingBack = false;

  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  /* --------------------------------------------------------------------------
     Theme Toggle (Dark / Light)
     -------------------------------------------------------------------------- */
  function applyTheme(theme) {
    var safeTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', safeTheme);
    if (themeToggle) {
      var isLight = safeTheme === 'light';
      themeToggle.setAttribute('aria-pressed', String(isLight));
      themeToggle.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark theme' : 'Switch to light theme'
      );
    }
    if (themeToggleText) {
      themeToggleText.textContent = safeTheme === 'light' ? 'Dark' : 'Light';
    }
    try {
      localStorage.setItem(THEME_KEY, safeTheme);
    } catch (_err) {
      // Ignore storage errors in restricted contexts
    }
  }

  function initTheme() {
    var saved = 'dark';
    try {
      var stored = localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') {
        saved = stored;
      }
    } catch (_err) {
      saved = 'dark';
    }
    applyTheme(saved);

    if (themeToggle) {
      themeToggle.addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'light' ? 'dark' : 'light');
      });
    }
  }

  /* --------------------------------------------------------------------------
     Mobile Drawer Menu
     -------------------------------------------------------------------------- */
  function setDrawerOpen(open) {
    if (!burger || !mobilePanel || !drawerBackdrop) return;
    burger.classList.toggle('open', open);
    mobilePanel.classList.toggle('on', open);
    drawerBackdrop.classList.toggle('on', open);
    burger.setAttribute('aria-expanded', String(open));
    mobilePanel.setAttribute('aria-hidden', String(!open));
    drawerBackdrop.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (burger) {
    burger.addEventListener('click', function () {
      var isOpen = mobilePanel && mobilePanel.classList.contains('on');
      setDrawerOpen(!isOpen);
    });
  }

  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', function () {
      setDrawerOpen(false);
    });
  }

  if (drawerClose) {
    drawerClose.addEventListener('click', function () {
      setDrawerOpen(false);
    });
  }

  window.addEventListener('resize', function () {
    if (window.innerWidth >= 768) {
      setDrawerOpen(false);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && mobilePanel && mobilePanel.classList.contains('on')) {
      setDrawerOpen(false);
      if (burger) burger.focus();
    }
  });

  /* --------------------------------------------------------------------------
     Header Scroll State
     -------------------------------------------------------------------------- */
  function updateHeaderSurface() {
    if (!header) return;
    var isHome = currentRoute === '/';
    var shouldBeSolid = !isHome || window.scrollY > 40;
    header.classList.toggle('is-solid', shouldBeSolid);
  }

  window.addEventListener('scroll', updateHeaderSurface, { passive: true });

  /* --------------------------------------------------------------------------
     Hash Router (#/, #/work, #/about, #/blog, #/contact) + Back Button
     -------------------------------------------------------------------------- */
  function parseHash() {
    var raw = window.location.hash || '#/';
    var cleaned = raw.replace(/^#/, '');
    if (!cleaned || cleaned === '') cleaned = '/';
    if (cleaned.charAt(0) !== '/') cleaned = '/' + cleaned;
    return VALID_ROUTES.indexOf(cleaned) !== -1 ? cleaned : '/';
  }

  function renderRoute(route) {
    currentRoute = route;

    if (!isPoppingBack) {
      if (routeHistoryStack.length === 0 || routeHistoryStack[routeHistoryStack.length - 1] !== route) {
        routeHistoryStack.push(route);
      }
    }
    isPoppingBack = false;

    pages.forEach(function (section) {
      var matches = section.getAttribute('data-page') === route;
      section.hidden = !matches;
      section.classList.toggle('is-active', matches);
    });

    routeLinks.forEach(function (link) {
      var linkRoute = link.getAttribute('data-route');
      var active = linkRoute === route;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    setDrawerOpen(false);
    updateHeaderSurface();
    window.scrollTo({ top: 0, behavior: 'auto' });

    // Re-trigger reveal check for elements in newly opened route
    observeReveals();
    // Recalculate glass carousel offset when entering /work
    if (route === '/work' && typeof window.__refreshGlassCarousel === 'function') {
      window.requestAnimationFrame(window.__refreshGlassCarousel);
    }
  }

  window.addEventListener('hashchange', function () {
    renderRoute(parseHash());
  });

  backButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (routeHistoryStack.length > 1) {
        routeHistoryStack.pop();
        isPoppingBack = true;
        window.history.back();
      } else {
        window.location.hash = '#/';
      }
    });
  });

  /* --------------------------------------------------------------------------
     Scroll Reveal Animations
     -------------------------------------------------------------------------- */
  var revealObserver = null;

  function observeReveals() {
    var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach(function (item) {
        item.classList.add('is-visible');
      });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
      );
    }

    revealItems.forEach(function (item) {
      if (!item.classList.contains('is-visible')) {
        revealObserver.observe(item);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Back To Top Button
     -------------------------------------------------------------------------- */
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', function () {
      var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* --------------------------------------------------------------------------
     Work Page: 1. Cascading Card Split Slider (Mouse, Touch, Keyboard)
     -------------------------------------------------------------------------- */
  function initSplitSlider() {
    var container = document.getElementById('split-slider');
    var stage = document.getElementById('split-slider-stage');
    var prevBtn = document.getElementById('split-prev');
    var nextBtn = document.getElementById('split-next');
    var counter = document.getElementById('split-counter');
    var dotsWrap = document.getElementById('split-dots');

    if (!container || !stage) return;

    var cards = Array.prototype.slice.call(stage.querySelectorAll('.split-card'));
    var dots = dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.slider-dot')) : [];
    var total = cards.length;
    var activeIndex = 0;

    function formatIndex(num) {
      return (num < 9 ? '0' : '') + (num + 1);
    }

    function updateSplitSlider(nextIdx) {
      activeIndex = (nextIdx + total) % total;

      cards.forEach(function (card, idx) {
        card.classList.remove('is-active', 'is-next', 'is-prev');
        if (idx === activeIndex) {
          card.classList.add('is-active');
          card.setAttribute('aria-hidden', 'false');
        } else if (idx === (activeIndex + 1) % total) {
          card.classList.add('is-next');
          card.setAttribute('aria-hidden', 'true');
        } else {
          card.classList.add('is-prev');
          card.setAttribute('aria-hidden', 'true');
        }
      });

      dots.forEach(function (dot, idx) {
        var isCurr = idx === activeIndex;
        dot.classList.toggle('is-active', isCurr);
        dot.setAttribute('aria-selected', String(isCurr));
      });

      if (counter) {
        counter.textContent = formatIndex(activeIndex) + ' / ' + formatIndex(total - 1);
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        updateSplitSlider(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        updateSplitSlider(activeIndex + 1);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var target = parseInt(dot.getAttribute('data-slide') || '0', 10);
        updateSplitSlider(target);
      });
    });

    // Keyboard navigation
    container.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        updateSplitSlider(activeIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        updateSplitSlider(activeIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        updateSplitSlider(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        updateSplitSlider(total - 1);
      }
    });

    // Pointer / Touch / Mouse drag swipe
    var startX = 0;
    var isDragging = false;

    container.addEventListener('pointerdown', function (event) {
      if (event.target.closest('a, button')) return;
      startX = event.clientX;
      isDragging = true;
    });

    container.addEventListener('pointerup', function (event) {
      if (!isDragging) return;
      isDragging = false;
      var diff = event.clientX - startX;
      if (Math.abs(diff) > 40) {
        updateSplitSlider(diff < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    });

    container.addEventListener('pointercancel', function () {
      isDragging = false;
    });

    updateSplitSlider(0);
  }

  /* --------------------------------------------------------------------------
     Work Page: 2. Liquid Glass Carousel (Mouse, Touch, Keyboard)
     -------------------------------------------------------------------------- */
  function initGlassCarousel() {
    var carousel = document.getElementById('glass-carousel');
    var track = document.getElementById('glass-track');
    var prevBtn = document.getElementById('glass-prev');
    var nextBtn = document.getElementById('glass-next');
    var counter = document.getElementById('glass-counter');
    var dotsWrap = document.getElementById('glass-dots');

    if (!carousel || !track) return;

    var cards = Array.prototype.slice.call(track.querySelectorAll('.glass-card'));
    var dots = dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.slider-dot')) : [];
    var total = cards.length;
    var activeIndex = 0;

    function formatIndex(num) {
      return (num < 9 ? '0' : '') + (num + 1);
    }

    function positionTrack() {
      if (!cards[activeIndex]) return;
      var cardWidth = cards[activeIndex].getBoundingClientRect().width;
      var gap = 24;
      var offset = activeIndex * (cardWidth + gap);
      track.style.transform = 'translate3d(' + (-offset) + 'px, 0, 0)';
    }

    function updateGlassCarousel(nextIdx) {
      activeIndex = (nextIdx + total) % total;

      cards.forEach(function (card, idx) {
        card.classList.toggle('is-active', idx === activeIndex);
      });

      dots.forEach(function (dot, idx) {
        var isCurr = idx === activeIndex;
        dot.classList.toggle('is-active', isCurr);
        dot.setAttribute('aria-selected', String(isCurr));
      });

      if (counter) {
        counter.textContent = formatIndex(activeIndex) + ' / ' + formatIndex(total - 1);
      }

      positionTrack();
    }

    window.__refreshGlassCarousel = positionTrack;

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        updateGlassCarousel(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        updateGlassCarousel(activeIndex + 1);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var target = parseInt(dot.getAttribute('data-slide') || '0', 10);
        updateGlassCarousel(target);
      });
    });

    cards.forEach(function (card, idx) {
      card.addEventListener('click', function (event) {
        if (idx !== activeIndex && !event.target.closest('a')) {
          updateGlassCarousel(idx);
        }
      });
    });

    carousel.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        updateGlassCarousel(activeIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        updateGlassCarousel(activeIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        updateGlassCarousel(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        updateGlassCarousel(total - 1);
      }
    });

    var dragStartX = 0;
    var dragging = false;

    carousel.addEventListener('pointerdown', function (event) {
      if (event.target.closest('a, button')) return;
      dragStartX = event.clientX;
      dragging = true;
    });

    carousel.addEventListener('pointerup', function (event) {
      if (!dragging) return;
      dragging = false;
      var delta = event.clientX - dragStartX;
      if (Math.abs(delta) > 40) {
        updateGlassCarousel(delta < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    });

    carousel.addEventListener('pointercancel', function () {
      dragging = false;
    });

    window.addEventListener('resize', positionTrack);
    updateGlassCarousel(0);
  }

  /* --------------------------------------------------------------------------
     About Page: CV Download (Generated Client-Side Document)
     -------------------------------------------------------------------------- */
  if (downloadCvBtn) {
    downloadCvBtn.addEventListener('click', function () {
      var cvContent = [
        'NOMAN AKHTAR',
        'Web Developer and UI/UX Designer',
        '========================================',
        '',
        'SUMMARY',
        'I am a front-end developer and UI/UX designer.',
        '',
        'EDUCATION',
        '- Advanced Diploma in Software Engineering (ADSE) — Currently studying (focus on web development)',
        '- Intermediate — Completed',
        '',
        'SKILLS',
        '- Front-end development: HTML, CSS, JavaScript',
        '- UI/UX design',
        '',
        'PROJECTS',
        '1. Sky Elite — https://sky-elite-jps4.vercel.app/',
        '2. Pulse Watch — https://pulse-watch-six.vercel.app/',
        '',
        'CERTIFICATES',
        '- [Certificate details to be added]',
        '',
        'CONTACT',
        'Email: ak.noman721@gmail.com',
        'GitHub: https://github.com/Noman-ak7?tab=repositories',
        'LinkedIn: [LinkedIn link to be added]'
      ].join('\n');

      var blob = new Blob([cvContent], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var tempLink = document.createElement('a');
      tempLink.href = url;
      tempLink.download = 'Noman-Akhtar-CV.txt';
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    });
  }

  /* --------------------------------------------------------------------------
     Contact Page: Mailto Form & Copy Email
     -------------------------------------------------------------------------- */
  if (contactForm) {
    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();

      var nameInput = document.getElementById('contact-name');
      var emailInput = document.getElementById('contact-email');
      var subjectInput = document.getElementById('contact-subject');
      var messageInput = document.getElementById('contact-message');

      var senderName = nameInput ? nameInput.value.trim() : '';
      var senderEmail = emailInput ? emailInput.value.trim() : '';
      var subject = subjectInput ? subjectInput.value.trim() : '';
      var message = messageInput ? messageInput.value.trim() : '';

      if (!senderName || !senderEmail || !subject || !message) {
        if (formFeedback) {
          formFeedback.textContent = 'Please complete all fields before opening your mail app.';
          formFeedback.classList.add('is-error');
        }
        return;
      }

      if (formFeedback) {
        formFeedback.textContent = 'Opening your default mail application...';
        formFeedback.classList.remove('is-error');
      }

      var bodyText =
        'Name: ' + senderName + '\n' +
        'Email: ' + senderEmail + '\n\n' +
        message;

      var mailtoHref =
        'mailto:' +
        EMAIL_ADDRESS +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(bodyText);

      window.location.href = mailtoHref;
    });
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(EMAIL_ADDRESS).then(function () {
          copyEmailBtn.textContent = 'Copied';
          window.setTimeout(function () {
            copyEmailBtn.textContent = 'Copy';
          }, 1800);
        });
      } else {
        copyEmailBtn.textContent = EMAIL_ADDRESS;
      }
    });
  }

  /* --------------------------------------------------------------------------
     Initialize Portfolio
     -------------------------------------------------------------------------- */
  initTheme();
  initSplitSlider();
  initGlassCarousel();
  renderRoute(parseHash());
})();
