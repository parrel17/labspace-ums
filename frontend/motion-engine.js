/* ==========================================================================
   LabSpace TI UMS v70 - Motion & Tactile Interaction Engine
   Purposeful GSAP choreography, GPU sliding indicators, tactile buttons,
   controlled spatial depth (2 focal cards max), zero scroll-jacking.
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const isFinePointer = () =>
    Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  let landingCtx = null;
  let heroEnteredOnce = false;
  let indicatorResizeTimer = null;

  /* ------------------------------------------------------------------------
     1. Floating Header Scroll State (Passive listener, zero layout thrash)
     ------------------------------------------------------------------------ */
  function initHeaderScrollState() {
    const header = document.querySelector('.app-header');
    if (!header) return;
    let ticking = false;
    const update = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      ticking = false;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     2. GPU Sliding Active Pill Indicator
     Tracks active button inside nav, segmented controls, lang switcher, tabs.
     ------------------------------------------------------------------------ */
  const SLIDE_CONTAINERS = [
    { container: '.desktop-nav', active: '.nav-tab.is-active', cls: 'ls-slide-pill is-nav-pill' },
    { container: '.lang-switcher', active: '.lang-btn.is-active', cls: 'ls-slide-pill' },
    { container: '.segmented-ctrl', active: '.seg-btn.is-active', cls: 'ls-slide-pill' },
    { container: '.subtabs', active: '.subtab-btn.is-active', cls: 'ls-slide-pill' },
    { container: '.room-subtabs', active: '.room-subtab-btn.is-active', cls: 'ls-slide-pill' },
    { container: '.profile-tabs', active: '.profile-tab-btn.is-active', cls: 'ls-slide-pill' },
    { container: '.auth-route-switch', active: '.auth-route-pill.is-active', cls: 'ls-slide-pill' },
    { container: '.support-mode-bar', active: '.support-mode-btn.is-active', cls: 'ls-slide-pill' }
  ];

  function updateSingleIndicator(wrap, activeSelector, pillClass, immediate = false) {
    if (!wrap || wrap.offsetParent === null) return;
    const activeEl = wrap.querySelector(activeSelector);
    let pill = wrap.querySelector(':scope > .ls-slide-pill');
    if (!activeEl || activeEl.hidden) {
      if (pill) pill.style.opacity = '0';
      return;
    }

    if (!pill) {
      pill = document.createElement('span');
      pill.className = pillClass;
      pill.setAttribute('aria-hidden', 'true');
      wrap.prepend(pill);
      immediate = true;
    }

    const wrapRect = wrap.getBoundingClientRect();
    const actRect = activeEl.getBoundingClientRect();
    if (!actRect.width || !actRect.height) return;

    // A press can still be easing back from scale(.975) on the first frame.
    const scale = parseFloat(getComputedStyle(activeEl).scale) || 1;
    const width = actRect.width / scale;
    const height = actRect.height / scale;
    const x = Math.round(actRect.left - wrapRect.left + wrap.scrollLeft + (actRect.width - width) / 2);
    const y = Math.round(actRect.top - wrapRect.top + wrap.scrollTop + (actRect.height - height) / 2);
    const w = Math.round(width);
    const h = Math.round(height);

    if (immediate || prefersReducedMotion()) {
      pill.style.transition = 'none';
      pill.style.width = `${w}px`;
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      pill.style.opacity = '1';
      void pill.offsetWidth;
      pill.style.transition = '';
    } else {
      pill.style.width = `${w}px`;
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      pill.style.opacity = '1';
    }
  }

  // Sidebar rows are rebuilt when counts change. Remember the selection rather
  // than retaining a node, and move just the accent bar, never the hit area.
  let lastSidebarItem;
  function syncSidebar(immediate) {
    const items = [...document.querySelectorAll('#cf-sidebar-nav [data-cf-view]')];
    const active = items.find(item => item.classList.contains('is-active'));
    const key = item => item.dataset.cfLtab || item.dataset.cfView;
    const previous = items.find(item => key(item) === lastSidebarItem);
    lastSidebarItem = active && key(active);
    if (immediate || !previous || !active || previous === active || !active.offsetWidth ||
        prefersReducedMotion() || !window.KeyframeEffect || !('pseudoElement' in KeyframeEffect.prototype)) return;
    const distance = previous.offsetTop - active.offsetTop;
    active.animate([
      { translate: '0 ' + distance + 'px' }, { translate: '0 0' }
    ], { pseudoElement: '::before', duration: 310, easing: 'cubic-bezier(.22,.72,.2,1)' });
  }

  let indicatorPending = false;
  let skipIndicatorTransition = false;
  function syncSlidingIndicators(immediate = false) {
    skipIndicatorTransition ||= immediate;
    if (indicatorPending) return;
    indicatorPending = true;
    window.requestAnimationFrame(() => {
      indicatorPending = false;
      const instant = skipIndicatorTransition;
      skipIndicatorTransition = false;
      syncSidebar(instant);
      SLIDE_CONTAINERS.forEach(({ container, active, cls }) => {
        document.querySelectorAll(container).forEach((wrap) => {
          updateSingleIndicator(wrap, active, cls, instant);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Tactile Button Specular Highlight & Physical Press Feedback
     ------------------------------------------------------------------------ */
  function initTactileControls() {
    document.addEventListener(
      'pointermove',
      (e) => {
        if (!isFinePointer() || prefersReducedMotion()) return;
        const btn = e.target.closest('.btn-primary');
        if (!btn || btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        btn.style.setProperty('--btn-mx', `${x.toFixed(1)}%`);
        btn.style.setProperty('--btn-my', `${y.toFixed(1)}%`);
      },
      { passive: true }
    );

    // Only .btn clips the ripple. Native :active handles press and cancellation.
    function ripple(event) {
      const btn = event.target.closest('.btn');
      if (!btn || btn.matches(':disabled, [aria-disabled="true"]') || prefersReducedMotion()) return;
      const rect = btn.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const keyboard = event.type === 'click';
      const x = keyboard ? rect.width / 2 : event.clientX - rect.left;
      const y = keyboard ? rect.height / 2 : event.clientY - rect.top;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      const wave = document.createElement('span');
      wave.className = 'btn-ripple';
      wave.setAttribute('aria-hidden', 'true');
      wave.style.width = `${radius * 2}px`;
      wave.style.left = `${x - radius}px`;
      wave.style.top = `${y - radius}px`;
      btn.querySelector('.btn-ripple')?.remove();
      btn.append(wave);
      const clear = () => wave.remove();
      wave.addEventListener('animationend', clear, { once: true });
      wave.addEventListener('animationcancel', clear, { once: true });
    }

    document.addEventListener('pointerdown', (event) => {
      if (event.isPrimary && event.button === 0) ripple(event);
    }, { passive: true });
    document.addEventListener('click', (event) => {
      if (event.detail === 0 && event.isTrusted) ripple(event);
      syncSlidingIndicators(false);
    });

    window.addEventListener(
      'resize',
      () => {
        window.clearTimeout(indicatorResizeTimer);
        indicatorResizeTimer = window.setTimeout(() => syncSlidingIndicators(true), 80);
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     4. Controlled Spatial Depth on 2 Focal Surfaces Only
        (Hero Live Snapshot Card & E-Ticket Wallet Pass)
     ------------------------------------------------------------------------ */
  function attachSpatialSurface(el) {
    if (!el || el.dataset.spatialBound === '1') return;
    el.dataset.spatialBound = '1';

    if (!isFinePointer() || prefersReducedMotion() || !window.gsap) return;

    const xTo = window.gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = window.gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });

    el.addEventListener('pointermove', (e) => {
      if (prefersReducedMotion()) return;
      const r = el.getBoundingClientRect();
      const relX = (e.clientX - r.left) / r.width;
      const relY = (e.clientY - r.top) / r.height;
      el.style.setProperty('--sx', `${(relX * 100).toFixed(1)}%`);
      el.style.setProperty('--sy', `${(relY * 100).toFixed(1)}%`);
      xTo((relX - 0.5) * 4);
      yTo((relY - 0.5) * 4);
    });

    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  }

  function refreshSpatialSurfaces() {
    document.querySelectorAll('.hero-preview-card, .ticket-wallet-card').forEach(attachSpatialSurface);
  }

  /* ------------------------------------------------------------------------
     5. Landing Page Choreography (Hero Entrance 1x + Sticky 4-Step Workflow)
        Zero scroll-fade spam on regular cards.
     ------------------------------------------------------------------------ */
  function setupLandingChoreography({ activeView, onStepJump, getStepTitle }) {
    const returning = heroEnteredOnce && !landingCtx;
    if (landingCtx) {
      landingCtx.revert();
      landingCtx = null;
    }

    const reduced = prefersReducedMotion();
    if (reduced || activeView !== 'landing' || !window.gsap) {
      document.querySelectorAll('#hero-title .word-inner').forEach((w) => {
        w.style.transform = 'none';
        w.style.opacity = '1';
      });
      bindWorkflowInteractions(onStepJump, getStepTitle, false);
      syncSlidingIndicators(true);
      return;
    }

    landingCtx = window.gsap.context(() => {
      /* Keep the longer introduction for the first visit. */
      if (!heroEnteredOnce) {
        heroEnteredOnce = true;
        enter(document.querySelector('.lab-model'), { y: 20, delay: 105, duration: 580 });
        const heroWords = document.querySelectorAll('#hero-title .word-inner');
        if (heroWords.length) {
          window.gsap.fromTo(
            heroWords,
            { yPercent: 108, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.68,
              stagger: 0.032,
              ease: 'power3.out',
              clearProps: 'transform,opacity,willChange'
            }
          );
        }

        const heroLead = document.querySelectorAll('.landing-hero :is(.hero-desc, .hero-cta-row, .hero-live-item)');
        if (heroLead.length) {
          window.gsap.fromTo(
            heroLead,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.52,
              stagger: 0.055,
              delay: 0.14,
              ease: 'power3.out',
              clearProps: 'transform,opacity,willChange'
            }
          );
        }

        const heroPanel = document.querySelector('.hero-preview-card');
        if (heroPanel) {
          window.gsap.fromTo(
            heroPanel,
            { y: 18, opacity: 0, scale: 0.975 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.62,
              delay: 0.12,
              ease: 'power3.out',
              clearProps: 'transform,opacity,willChange'
            }
          );
        }

        const snapRows = document.querySelectorAll('#hero-snapshot-list .snapshot-row');
        if (snapRows.length) {
          window.gsap.fromTo(
            snapRows,
            { x: 12, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.42,
              stagger: 0.048,
              delay: 0.24,
              ease: 'power3.out',
              clearProps: 'transform,opacity,willChange'
            }
          );
        }
      } else if (returning) {
        const hero = document.querySelector('.landing-hero');
        enter(hero.querySelector('.hero-edition'), { y: 8 });
        hero.querySelectorAll('#hero-title .word-inner').forEach((word, i) => {
          enter(word, { y: '82%', delay: Math.min(18 * i, 126), duration: 440 });
        });
        cascade(hero, '.hero-desc, .hero-cta-row, .hero-live-strip', 82);
        enter(hero.querySelector('.lab-model'), { y: 18, delay: 65, duration: 490 });
        enter(hero.querySelector('.hero-preview-card'), { y: 14, delay: 132 });
      }

      const stopWorkflow = bindWorkflowInteractions(onStepJump, getStepTitle, true);
      const stopSections = observeLandingSections();
      return () => {
        stopWorkflow?.();
        stopSections?.();
      };
    });

    refreshSpatialSurfaces();
    syncSlidingIndicators(false);
  }

  // Watch actual intersections so FAQ resizing, translation and late font loads
  // cannot leave a section waiting for a stale scroll position.
  function observeLandingSections() {
    if (!window.IntersectionObserver) return;
    const landing = document.getElementById('view-landing');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Set();
    const signature = document.querySelector('.footer-signature');
    const wordmark = signature.querySelector('.footer-wordmark');
    let lastY = window.scrollY;
    let scrollingDown = false;
    let signatureVisible = false;

    function trackDirection() {
      const y = window.scrollY;
      if (y === lastY) return;
      const nextDown = y > lastY;
      lastY = y;
      if (nextDown === scrollingDown) return;
      scrollingDown = nextDown;
      if (scrollingDown) return;

      // Cancel staggered words, including those still waiting for their delay.
      for (const animation of animations) {
        if (animation.effect.target.closest('.word-reveal, summary')) animation.cancel();
      }
      if (signatureVisible) wordmark.style.animationName = 'none';
    }
    window.addEventListener('scroll', trackDirection, { passive: true });
    // Arm text only after it has completely left the visible reading area.
    // This also avoids replaying the GSAP introduction on first paint.
    const outside = new WeakSet();
    const playing = new WeakMap();
    const textEase = 'cubic-bezier(.26,.6,.26,1)';
    function play(el, frames, duration, delay = 0, easing = 'cubic-bezier(.2,.8,.2,1)') {
      playing.get(el)?.cancel();
      const animation = el.animate(frames, {
        duration, delay, easing, fill: 'backwards'
      });
      playing.set(el, animation);
      animations.add(animation);
      animation.onfinish = animation.oncancel = () => animations.delete(animation);
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (target === signature) {
          // Keep the wordmark still on the way up. Re-arm its CSS timeline
          // only once it has left the viewport, so a small reversal can't rewind it.
          signatureVisible = isIntersecting;
          if (!isIntersecting) wordmark.style.removeProperty('animation-name');
          else if (!scrollingDown) wordmark.style.animationName = 'none';
          continue;
        }
        if (!isIntersecting) {
          outside.add(target);
          continue;
        }
        if (!outside.delete(target) || motion.matches) continue;
        if (!scrollingDown && target.matches('.word-reveal, summary')) continue;
        if (target.classList.contains('word-reveal')) {
          target.querySelectorAll('.word-inner').forEach((word, i) => play(word, [
            { transform: 'translateY(90%)', opacity: 0.25 },
            { transform: 'translateY(0)', opacity: 1 }
          ], 600, Math.min(i * 36, 250), textEase));
        } else if (target.matches('summary')) {
          play(target.querySelector('span'), [
            { translate: '0 12px', opacity: 0.4 },
            { translate: '0 0', opacity: 1 }
          ], 430, 0, textEase);
        } else {
          observer.unobserve(target);
          const delay = target.matches('.landing-feature-card:nth-child(odd):not(:first-child)') && innerWidth > 960 ? 75 : 0;
          play(target, [
            { translate: '0 28px', opacity: 0.25 },
            { translate: '0 0', opacity: 1 }
          ], 520, delay);
        }
      }
    }, { rootMargin: `-${document.querySelector('.app-header').offsetHeight}px 0px 0px` });
    landing.querySelectorAll('.word-reveal, .faq-item summary, .landing-feature-card, .landing-info-card')
      .forEach(el => observer.observe(el));
    observer.observe(document.getElementById('landing-cta-title'));
    observer.observe(signature);
    function stop() {
      animations.forEach(animation => animation.cancel());
      animations.clear();
    }
    motion.addEventListener('change', stop);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', trackDirection);
      wordmark.style.removeProperty('animation-name');
      motion.removeEventListener('change', stop);
      stop();
    };
  }

  function bindWorkflowInteractions(onStepJump, getStepTitle, trackScroll) {
    const stepCards = Array.from(document.querySelectorAll('.workflow-step-card'));
    if (!stepCards.length) return;

    const progressBar = document.getElementById('pinned-progress-bar');
    const stepNumEl = document.getElementById('pinned-step-num');
    const stepCapEl = document.getElementById('pinned-step-caption');

    let lastIdx = -1;

    const activateStep = (idx) => {
      const clamped = Math.max(0, Math.min(stepCards.length - 1, idx));
      if (clamped === lastIdx) return;
      lastIdx = clamped;
      stepCards.forEach((c, i) => {
        const active = i === clamped;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-current', active ? 'step' : 'false');
      });
      if (progressBar) {
        progressBar.style.transform = `scaleX(${(clamped + 1) / stepCards.length})`;
      }
      if (stepNumEl) stepNumEl.textContent = `0${clamped + 1} / 0${stepCards.length}`;
      if (stepCapEl && typeof getStepTitle === 'function') {
        stepCapEl.textContent = getStepTitle(clamped);
      }
    };

    stepCards.forEach((card, i) => {
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.onmouseenter = () => activateStep(i);
      card.onfocus = () => activateStep(i);
      card.onclick = () => {
        activateStep(i);
        if (typeof onStepJump === 'function') onStepJump(i, card);
      };
      card.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateStep(i);
          if (typeof onStepJump === 'function') onStepJump(i, card);
        }
      };
    });

    activateStep(0);

    if (!trackScroll) return;

    // Measure only this section after layout. Scrolling needs no DOM geometry reads.
    const wrap = document.getElementById('landing-pinned-wrap');
    let start, end, ranges, previousY;
    function updateStep() {
      if (start === undefined) return;
      const y = window.scrollY;
      if (!ranges) {
        if (previousY === undefined || (y >= start && y <= end) ||
            (y < start && previousY >= start) || (y > end && previousY <= end)) {
          activateStep(Math.floor((y - start) / (end - start) * stepCards.length));
        }
      } else if (previousY === undefined || y >= previousY) {
        ranges.forEach(({ enter }, i) => {
          if (y >= enter && (previousY === undefined || previousY < enter)) activateStep(i);
        });
      } else {
        for (let i = ranges.length - 1; i >= 0; i--) {
          if (y <= ranges[i].back && previousY > ranges[i].back) activateStep(i);
        }
      }
      previousY = y;
    }
    function measure() {
      const y = window.scrollY;
      const bounds = wrap.getBoundingClientRect();
      start = y + bounds.top - innerHeight * .52;
      end = Math.max(start + 1, y + bounds.bottom - innerHeight * .58);
      ranges = innerWidth > 960 ? null : stepCards.map(card => {
        const rect = card.getBoundingClientRect();
        return { enter: y + rect.top - innerHeight * .66, back: y + rect.bottom - innerHeight * .36 };
      });
      previousY = undefined;
      updateStep();
    }
    const sizes = new ResizeObserver(measure);
    sizes.observe(wrap);
    sizes.observe(document.querySelector('.landing-hero'));
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', updateStep, { passive: true });
    return () => {
      sizes.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', updateStep);
    };
  }

  /* Entrance effects never own visibility, focus or navigation state. */
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Map();

  function finishEntrances() {
    running.forEach(animation => animation.cancel());
    running.clear();
  }

  motionPreference.addEventListener('change', finishEntrances);
  window.addEventListener('beforeprint', finishEntrances);

  function enter(el, { x = 0, y = 0, delay = 0, duration = 390, title = false } = {}) {
    if (!el?.animate || motionPreference.matches || el.hidden) return;
    running.get(el)?.cancel();
    const start = { opacity: 0, translate: x + 'px ' + (typeof y === 'number' ? y + 'px' : y) };
    const end = { opacity: 1, translate: '0 0' };
    if (title) {
      start.clipPath = 'inset(-10% -4% 90% -4%)';
      end.clipPath = 'inset(-10% -4% -10% -4%)';
    }
    const animation = el.animate([start, end], {
      duration, delay, easing: 'cubic-bezier(.22,.72,.2,1)', fill: 'backwards'
    });
    running.set(el, animation);
    animation.onfinish = animation.oncancel = () => {
      if (running.get(el) === animation) running.delete(el);
    };
  }

  // Bound the stagger even for long directories and booking histories.
  function cascade(root, selector, delay = 0) {
    const items = [...root.querySelectorAll(selector)].filter(item => !item.hidden);
    for (let i = 0; i < Math.min(items.length, 8); i++) {
      enter(items[i], { y: 16, delay: delay + Math.min(i * 32, 120) });
    }
  }

  function animateViewEnter(viewEl, previous) {
    syncSlidingIndicators(false);
    refreshSpatialSurfaces();
    if (!viewEl || motionPreference.matches) return;
    if (viewEl.matches('.auth-page-view')) {
      const switching = previous === 'login' || previous === 'register';
      const direction = viewEl.id === 'view-login' ? -1 : 1;
      if (!switching) enter(viewEl.querySelector('.auth-page-topbar'), { y: 10 });
      enter(viewEl.querySelector('.auth-aside'), { y: switching ? 0 : 18, duration: 420 });
      enter(viewEl.querySelector('.auth-main'), {
        x: switching ? direction * 16 : 0, y: switching ? 0 : 20, delay: 45, duration: 430
      });
      return;
    }

    enter(document.getElementById('workspace-title'), { y: 20, title: true, duration: 450 });
    enter(document.getElementById('workspace-subtitle'), { y: 12, delay: 45 });
    enter(document.querySelector('.page-head-actions'), { y: 10, delay: 65 });

    // Animate independent blocks, keeping their layout and the app shell in place.
    const groups = {
      'view-monitoring': '.summary-strip, .toolbar-card, .legend-bar, #monitoring-room-tabs, #lab-monitoring-list, #monitoring-empty',
      'view-reservasi': '.form-layout > *',
      'view-laboran': '#laboran-role-guard, .summary-strip, .subtabs, .laboran-subpanel.is-active',
      'view-finder': '.toolbar-card, .finder-lab-card, #finder-empty',
      'view-labs': '.student-lab-card, :scope > .section-card',
      'view-tickets': '.ticket-wallet-card, #tickets-empty'
    };
    cascade(viewEl, groups[viewEl.id] || ':scope > *', 80);
  }

  function animateTab(panel, direction = 0) {
    enter(panel, { x: Math.sign(direction) * 12, y: direction ? 0 : 8, duration: 285 });
    syncSlidingIndicators(false);
  }

  // Use the order of the actual controls, including filtered room lists.
  function tabDirection(button) {
    const tabs = [...button.parentElement.querySelectorAll(':scope > button')];
    const old = tabs.findIndex(tab => tab.classList.contains('is-active'));
    return old < 0 ? 0 : Math.sign(tabs.indexOf(button) - old);
  }

  function revertLanding() {
    if (landingCtx) {
      landingCtx.revert();
      landingCtx = null;
    }
  }

  // View-specific measurements run on entry, after the app populates the DOM.
  initHeaderScrollState();
  initTactileControls();

  window.LabSpaceMotion = {
    setupLandingChoreography,
    revertLanding,
    animateViewEnter,
    animateTab,
    tabDirection,
    finishEntrances,
    syncSlidingIndicators,
    refreshSpatialSurfaces
  };
})();
