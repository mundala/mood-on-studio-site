/* ==========================================
   MOOD ON STUDIO — behaviour
   Every block is independently guarded: if one
   feature's markup is missing (or the Swiper CDN
   fails its integrity check), the rest still runs.
   ========================================== */
document.addEventListener('DOMContentLoaded', () => {

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ==========================================
    // HEADER STATE ON SCROLL
    // ==========================================
    // Only pages with a full-bleed hero get the transparent-to-solid
    // header. Inner pages have a light background, so going transparent
    // there would put white nav text on white paper.
    const header = document.getElementById('header');
    if (header && document.querySelector('.hero-section')) {
        const syncHeader = () => {
            const scrolled = window.scrollY > 60;
            header.classList.toggle('header-scrolled', scrolled);
            header.classList.toggle('header-transparent', !scrolled);
        };
        syncHeader();
        window.addEventListener('scroll', syncHeader, { passive: true });
    }

    // ==========================================
    // HERO SLIDER
    // Swiper is a CDN dependency — if it failed to
    // load, the first slide simply stays put.
    // ==========================================
    const heroEl = document.querySelector('.swiper-hero');
    if (heroEl && typeof Swiper !== 'undefined') {
        const current = document.querySelector('.hero-counter .count-current');
        const total = document.querySelector('.hero-counter .count-total');
        const slideCount = heroEl.querySelectorAll('.swiper-slide').length;
        if (total) total.textContent = String(slideCount).padStart(2, '0');

        new Swiper(heroEl, {
            loop: true,
            effect: 'fade',
            fadeEffect: { crossFade: true },
            speed: prefersReducedMotion ? 0 : 1200,
            // Auto-advancing carousels are a WCAG 2.2.2 problem.
            // Off entirely when the visitor asked for less motion.
            autoplay: prefersReducedMotion ? false : {
                delay: 6000,
                disableOnInteraction: true,
                pauseOnMouseEnter: true
            },
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev'
            },
            keyboard: { enabled: true, onlyInViewport: true },
            a11y: {
                prevSlideMessage: 'Previous project',
                nextSlideMessage: 'Next project'
            },
            on: {
                slideChange (sw) {
                    if (current) {
                        current.textContent = String(sw.realIndex + 1).padStart(2, '0');
                    }
                }
            }
        });
    }

    // ==========================================
    // MOBILE DRAWER
    // aria-expanded, Escape, backdrop, focus return,
    // and a minimal tab trap while it's open.
    // ==========================================
    const hamburger = document.querySelector('.hamburger');
    const mobileNav = document.querySelector('.mobile-nav');
    const backdrop = document.querySelector('.mobile-nav-backdrop');

    if (hamburger && mobileNav) {
        const focusables = () => mobileNav.querySelectorAll('a[href], button:not([disabled])');

        const setDrawer = (open) => {
            hamburger.setAttribute('aria-expanded', String(open));
            hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            mobileNav.classList.toggle('active', open);
            if (backdrop) backdrop.classList.toggle('active', open);
            document.body.style.overflow = open ? 'hidden' : '';

            if (open) {
                const first = focusables()[0];
                if (first) first.focus();
            } else {
                hamburger.focus();
            }
        };

        hamburger.addEventListener('click', () => {
            setDrawer(hamburger.getAttribute('aria-expanded') !== 'true');
        });

        if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));

        mobileNav.querySelectorAll('.mobile-item').forEach((link) => {
            link.addEventListener('click', () => setDrawer(false));
        });

        document.addEventListener('keydown', (e) => {
            if (hamburger.getAttribute('aria-expanded') !== 'true') return;

            if (e.key === 'Escape') {
                setDrawer(false);
                return;
            }

            // Keep Tab inside the drawer while it covers the page
            if (e.key === 'Tab') {
                const items = focusables();
                if (!items.length) return;
                const first = items[0];
                const last = items[items.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });
    }

    // ==========================================
    // SCROLLSPY — mark the section you're in
    // ==========================================
    const navLinks = Array.from(document.querySelectorAll('.nav-item'));
    const sections = navLinks
        .map((link) => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    if (sections.length && 'IntersectionObserver' in window) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((link) => {
                    const active = link.getAttribute('href') === `#${entry.target.id}`;
                    if (active) {
                        link.setAttribute('aria-current', 'true');
                    } else {
                        link.removeAttribute('aria-current');
                    }
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        sections.forEach((section) => spy.observe(section));
    }

    // ==========================================
    // SCROLL REVEAL — staggered, one-shot
    // ==========================================
    const revealables = document.querySelectorAll('.reveal');
    if (revealables.length) {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            revealables.forEach((el) => el.classList.add('is-visible'));
        } else {
            const revealer = new IntersectionObserver((entries, obs) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target); // reveal once, then stop watching
                });
            }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

            revealables.forEach((el) => revealer.observe(el));
        }
    }

    // ==========================================
    // PARALLAX
    // transform-based: `background-attachment: fixed`
    // is ignored or stutters badly on iOS Safari.
    // ==========================================
    const parallaxSection = document.querySelector('.section-parallax');
    const parallaxMedia = document.querySelector('.parallax-media');

    if (parallaxSection && parallaxMedia && !prefersReducedMotion) {
        let ticking = false;
        let inView = false;

        const paint = () => {
            const rect = parallaxSection.getBoundingClientRect();
            // -1 (section below viewport) .. 1 (above)
            const progress = (rect.top + rect.height / 2 - window.innerHeight / 2) /
                             (window.innerHeight / 2 + rect.height / 2);
            parallaxMedia.style.transform =
                `translate3d(0, ${(progress * 11).toFixed(2)}%, 0)`;
            ticking = false;
        };

        const onScroll = () => {
            if (!inView || ticking) return;
            ticking = true;
            requestAnimationFrame(paint);
        };

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                inView = entry.isIntersecting;
                if (inView) paint();
            }).observe(parallaxSection);
        } else {
            inView = true;
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        paint();
    }

    // ==========================================
    // CONTACT FORM
    // Inline validation, no window.alert(). There is
    // no backend yet, so a valid brief is handed back
    // as a prefilled email rather than faking a send.
    // ==========================================
    const form = document.getElementById('contact-form');
    if (form) {
        const status = document.getElementById('form-status');

        // Upper bounds mirror the maxlength attributes. The brief ends up
        // in a mailto: URL, and an oversized one gets truncated or refused
        // by mail clients — better to say so than to lose the enquiry.
        const LIMITS = { name: 100, email: 254, message: 4000 };

        const rules = {
            name: (v) => {
                const t = v.trim();
                if (t.length < 2) return 'Please enter your name.';
                if (t.length > LIMITS.name) return `Please keep your name under ${LIMITS.name} characters.`;
                return true;
            },
            email: (v) => {
                const t = v.trim();
                if (t.length > LIMITS.email) return 'That email address is too long.';
                return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) || 'Please enter a valid email address.';
            },
            message: (v) => {
                const t = v.trim();
                if (t.length < 20) return 'Please add a little more detail — 20 characters or more.';
                if (t.length > LIMITS.message) {
                    return `Please keep the description under ${LIMITS.message} characters, or email us the full brief.`;
                }
                return true;
            }
        };

        const showError = (field, message) => {
            const box = document.getElementById(`${field.id}-error`);
            if (box) box.textContent = message || '';
            if (message) {
                field.setAttribute('aria-invalid', 'true');
            } else {
                field.removeAttribute('aria-invalid');
            }
        };

        const validateField = (field) => {
            const rule = rules[field.id];
            if (!rule) return true;
            const result = rule(field.value);
            showError(field, result === true ? '' : result);
            return result === true;
        };

        // Validate on blur; once a field is marked bad, correct it live
        Object.keys(rules).forEach((id) => {
            const field = document.getElementById(id);
            if (!field) return;
            field.addEventListener('blur', () => validateField(field));
            field.addEventListener('input', () => {
                if (field.hasAttribute('aria-invalid')) validateField(field);
            });
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Resolve every control up front. Validation used to skip
            // missing fields silently and then dereference them anyway,
            // so a renamed input threw and killed the whole enquiry.
            const controls = {};
            const required = ['name', 'email', 'project-type', 'message'];
            const absent = required.filter((id) => {
                controls[id] = document.getElementById(id);
                return !controls[id];
            });

            if (absent.length) {
                if (status) {
                    status.textContent =
                        'This form is not working right now. Please email contact@mood-onstudio.com instead.';
                }
                console.error('contact form: missing control(s):', absent.join(', '));
                return;
            }

            const firstInvalid = Object.keys(rules)
                .map((id) => controls[id])
                .find((field) => !validateField(field));

            if (firstInvalid) {
                if (status) status.textContent = '';
                firstInvalid.focus();
                return;
            }

            const name = controls.name.value.trim();
            const email = controls.email.value.trim();
            const type = controls['project-type'].value;
            const message = controls.message.value.trim();

            const body = `Name: ${name}\nEmail: ${email}\nCategory: ${type}\n\n${message}`;
            const mailto = `mailto:contact@mood-onstudio.com` +
                `?subject=${encodeURIComponent(`Project brief — ${type}`)}` +
                `&body=${encodeURIComponent(body)}`;

            if (status) {
                // Built as DOM nodes, not an HTML string: visitor input
                // reaches the page only ever as text.
                const mailLink = document.createElement('a');
                mailLink.href = mailto;
                mailLink.textContent = 'open it in your email app';

                const lineLink = document.createElement('a');
                lineLink.href = 'https://line.me/R/ti/p/@moodonstudio';
                lineLink.rel = 'noopener';
                lineLink.textContent = '@moodonstudio';

                status.replaceChildren(
                    document.createTextNode(`Thanks, ${name}. Your brief is ready to send — `),
                    mailLink,
                    document.createTextNode(', or reach us on LINE at '),
                    lineLink,
                    document.createTextNode('. We reply within two working days.')
                );
            }
        });
    }
});
