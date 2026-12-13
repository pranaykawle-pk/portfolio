/* =====================================================================
   Pranay Kawle portfolio: behaviour (jQuery)
   1. Preloader        2. Page routing + menu carousel
   3. Scroll reveal    4. Small helpers
   5. Seasonal (Christmas) banner + snow
   ===================================================================== */
(function ($) {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var smooth = reduceMotion ? 'auto' : 'smooth';

    /* ------------------------------------------------------------------
       1. PRELOADER: hides after the page has loaded (min 500 ms, max 3 s)
       ------------------------------------------------------------------ */
    (function preloader() {
        var $pre = $('.preloader');
        var started = Date.now();
        var done = false;

        function hide() {
            if (done) { return; }
            done = true;
            var wait = Math.max(0, 500 - (Date.now() - started));
            setTimeout(function () {
                $pre.addClass('is-hidden');
                $('body').removeClass('is-loading');
                setTimeout(function () { $pre.attr('hidden', true).css('display', 'none'); }, 700);
            }, wait);
        }

        if (document.readyState === 'complete') { hide(); } else { $(window).on('load', hide); }
        setTimeout(hide, 3000); // never trap the visitor behind the loader
    })();

    /* ------------------------------------------------------------------
       2. PAGE ROUTING + MENU
          Pages live in #page-<slug>. The URL hash (#about) drives which one
          is visible, so Back / Forward and shared links work.
          Menu: one row on desktop, single-item carousel on tablet/mobile.
       ------------------------------------------------------------------ */
    var PAGES = [
        { slug: 'work', label: 'UX Work' },
        { slug: 'design', label: 'Design' },
        { slug: 'about', label: 'About' },
        { slug: 'resume', label: 'Resume' },
        { slug: 'more', label: 'More' }
    ];
    var SLUGS = PAGES.map(function (p) { return p.slug; });
    var TITLE_SUFFIX = ' | Pranay Kawle, UX/UI & Graphic Designer';

    var $links = $('.menu__link');
    var $slides = $('.menu__slide');
    var $dots = $('.menu__dot');
    var $track = $('.menu__track');
    var $prev = $('.menu__arrow--prev');
    var $next = $('.menu__arrow--next');
    var compact = window.matchMedia('(max-width: 991.98px)'); // carousel mode
    var current = 0;

    function slugFromHash() {
        var s = window.location.hash.replace('#', '');
        return SLUGS.indexOf(s) > -1 ? s : null;
    }

    function wrap(i) { return (i + PAGES.length) % PAGES.length; }

    function syncMenuA11y() {
        // In carousel mode only the visible slide is reachable by keyboard / screen reader
        $slides.each(function (i) {
            var hidden = compact.matches && i !== current;
            $(this).attr('aria-hidden', hidden ? 'true' : null);
            $(this).find('a').attr('tabindex', hidden ? '-1' : null);
        });
    }

    function updateMenu() {
        $links.each(function (i) {
            if (i === current) { this.setAttribute('aria-current', 'page'); } else { this.removeAttribute('aria-current'); }
        });
        $dots.each(function (i) { this.setAttribute('aria-current', i === current ? 'true' : 'false'); });
        $track.css('transform', 'translateX(' + (-current * 100) + '%)');

        $prev.attr('aria-label', 'Previous section: ' + PAGES[wrap(current - 1)].label);
        $next.attr('aria-label', 'Next section: ' + PAGES[wrap(current + 1)].label);
        syncMenuA11y();
    }

    function show(slug, opts) {
        opts = opts || {};
        var index = SLUGS.indexOf(slug);
        if (index < 0) { return; }
        current = index;

        $('.page').each(function () {
            var on = this.id === 'page-' + slug;
            this.hidden = !on;
            if (on && opts.animate) {
                var el = this;
                $(el).addClass('is-entering');
                setTimeout(function () { $(el).removeClass('is-entering'); }, 650);
            }
        });

        updateMenu();
        document.title = PAGES[index].label + TITLE_SUFFIX;

        if (opts.userNav) {
            window.scrollTo({ top: 0, behavior: smooth });
            // Move focus to the page heading so screen-reader users hear where they are
            var $h = $('#page-' + slug).find('h1').first();
            if ($h.length) { $h.attr('tabindex', '-1')[0].focus({ preventScroll: true }); }
        }
    }

    function goTo(index) {
        var slug = PAGES[wrap(index)].slug;
        if (window.location.hash === '#' + slug) {
            show(slug, { userNav: true });
        } else {
            window.location.hash = slug; // triggers hashchange -> show()
        }
    }

    $(window).on('hashchange', function () {
        var slug = slugFromHash();
        if (slug) { show(slug, { animate: true, userNav: true }); }
    });

    // Chevrons, dots
    $prev.on('click', function () { goTo(current - 1); });
    $next.on('click', function () { goTo(current + 1); });
    $dots.on('click', function () { goTo(SLUGS.indexOf($(this).data('slug'))); });

    // Clicking the link of the page you are already on still scrolls to the top
    $('a[href^="#"]').on('click', function () {
        var s = this.getAttribute('href').replace('#', '');
        if (SLUGS.indexOf(s) > -1 && s === SLUGS[current] && window.location.hash === '#' + s) {
            window.scrollTo({ top: 0, behavior: smooth });
        }
    });

    // Swipe on the carousel (tablet / mobile)
    (function swipe() {
        var startX = 0, startY = 0, tracking = false;
        var $vp = $('.menu__viewport');

        $vp.on('touchstart', function (e) {
            if (!compact.matches) { return; }
            var t = e.originalEvent.touches[0];
            startX = t.clientX; startY = t.clientY; tracking = true;
        });

        $vp.on('touchend', function (e) {
            if (!tracking) { return; }
            tracking = false;
            var t = e.originalEvent.changedTouches[0];
            var dx = t.clientX - startX, dy = t.clientY - startY;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                goTo(dx < 0 ? current + 1 : current - 1);
            }
        });
    })();

    // Re-sync accessibility attributes when crossing the desktop breakpoint
    if (compact.addEventListener) { compact.addEventListener('change', syncMenuA11y); } else { compact.addListener(syncMenuA11y); }

    // Skip link: move focus without touching the hash router
    $('.skip-link').on('click', function (e) {
        e.preventDefault();
        $('#main-content')[0].focus();
    });

    // Initial page
    show(slugFromHash() || 'work', { animate: false, userNav: false });

    /* ------------------------------------------------------------------
       3. SCROLL REVEAL
       ------------------------------------------------------------------ */
    (function reveal() {
        // gentle stagger for siblings inside a Bootstrap row
        $('.row').each(function () {
            $(this).children('.reveal').each(function (i) {
                this.style.setProperty('--d', (i % 3) * 90 + 'ms');
            });
        });

        var $items = $('.reveal');
        if (!('IntersectionObserver' in window)) { $items.addClass('is-visible'); return; }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

        $items.each(function () { io.observe(this); });
    })();

    /* ------------------------------------------------------------------
       4. HELPERS
       ------------------------------------------------------------------ */
    // Distance the sticky header covers when it is "stuck" (accounts for the mobile logo row sliding away)
    function stuckHeaderHeight() {
        var h = document.querySelector('.site-header');
        return h.offsetHeight + (parseFloat(getComputedStyle(h).top) || 0);
    }

    function scrollToEl(el) {
        var y = el.getBoundingClientRect().top + window.pageYOffset - stuckHeaderHeight() - 16;
        window.scrollTo({ top: y, behavior: smooth });
        el.setAttribute('tabindex', '-1');
        el.focus({ preventScroll: true });
    }

    // Hero "See UX work" button
    $('[data-scroll]').on('click', function (e) {
        var el = document.getElementById($(this).data('scroll'));
        if (el) { e.preventDefault(); scrollToEl(el); }
    });

    // Design page: jump chips
    $('.chip-btn').on('click', function () {
        var el = document.getElementById($(this).data('target'));
        if (el) { scrollToEl(el); }
    });

    // Footer: back to top
    $('[data-scroll-top]').on('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: smooth });
    });

    // Footer year
    $('#year').text(new Date().getFullYear());

    // If a cover image is missing, keep the soft gradient tile instead of a broken-image icon
    $('.ux-media img, .d-card__media img').each(function () {
        var img = this;
        function broken() { img.style.visibility = 'hidden'; }
        if (img.complete && img.naturalWidth === 0) { broken(); } else { $(img).on('error', broken); }
    });

    /* ------------------------------------------------------------------
       5. SEASONAL: Christmas banner + snowfall on the navigation bar
          Auto-runs 1 Dec - 5 Jan. Preview any time with ?festive=on,
          turn off with ?festive=off, or set SEASONAL.enabled = false.
       ------------------------------------------------------------------ */
    var SEASONAL = {
        enabled: true,
        showBanner: false,   // set to true to bring the greeting back
        message: '<strong>Merry Christmas!</strong> Wishing you joy, warmth and beautifully designed days.'
    };

    (function seasonal() {
        if (!SEASONAL.enabled) { return; }

        var q = /[?&]festive=(on|off)/.exec(window.location.search);
        var now = new Date();
        var m = now.getMonth(), d = now.getDate();
        var inSeason = m === 11 || (m === 0 && d <= 5);
        var on = q ? q[1] === 'on' : inSeason;
        if (!on) { return; }

        var dismissed = false;
        try { dismissed = sessionStorage.getItem('pks-festive-dismissed') === '1'; } catch (e) { /* storage blocked */ }

        // Banner (dismissible)
        if (SEASONAL.showBanner && !dismissed) {
            var $banner = $(
                '<div class="season-banner" role="region" aria-label="Season greeting">' +
                '<span>' + SEASONAL.message + '</span>' +
                '<button class="season-banner__close" type="button" aria-label="Dismiss greeting">' +
                '<i class="bi bi-x-lg" aria-hidden="true"></i></button></div>'
            );
            $banner.insertBefore('.site-header');
            $banner.find('button').on('click', function () {
                $banner.remove();
                try { sessionStorage.setItem('pks-festive-dismissed', '1'); } catch (e) { /* ignore */ }
            });
        }

        // Snow (skipped for people who prefer reduced motion)
        if (reduceMotion) { return; }

        var layer = document.querySelector('.snow-layer');
        var header = document.querySelector('.site-header');
        var colours = ['#E3C7A5', '#C08A5C', '#FFFFFF', '#E3C7A5'];
        var count = window.innerWidth < 768 ? 16 : 28;

        function setFall() { layer.style.setProperty('--fall', header.offsetHeight + 'px'); }
        setFall();
        $(window).on('resize', setFall);

        for (var i = 0; i < count; i++) {
            var flake = document.createElement('span');
            var size = 3 + Math.random() * 5;
            flake.className = 'snowflake';
            flake.style.setProperty('--x', (Math.random() * 100) + '%');
            flake.style.setProperty('--s', size + 'px');
            flake.style.setProperty('--c', colours[i % colours.length]);
            flake.style.setProperty('--t', (4 + Math.random() * 5) + 's');
            flake.style.setProperty('--delay', (-Math.random() * 9) + 's');
            flake.style.setProperty('--drift', ((Math.random() * 28) - 14) + 'px');
            layer.appendChild(flake);
        }
    })();

})(jQuery);
