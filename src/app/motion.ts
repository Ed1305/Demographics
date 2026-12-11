const NAV_LINK_SELECTOR = '.nav-item[data-nav], .quick-menu-item[data-nav]';
const REVEAL_SELECTOR = '.page-head, .section-block, .empty-state-panel, .filter-bar';
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

interface QuickMenuControls {
  close: (restoreFocus?: boolean) => void;
}

export function initMotion(): void {
  setPageDate();
  const quickMenu = initQuickMenu();
  initSidebarNavigation();
  initSectionNavigation(quickMenu);
  initStickyHeader();
  initScrollReveal();
  initPointerEffects();
  initBackToTop();
}

function setPageDate(): void {
  const dateElement = document.getElementById('pageDate');
  if (!dateElement) return;

  try {
    dateElement.textContent = new Date().toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    // The date is a decorative label; leave it blank if the locale is unsupported.
  }
}

function initSidebarNavigation(): void {
  const shell = document.getElementById('dashboardContainer');
  const toggle = document.getElementById('navToggle');
  const scrim = document.getElementById('sidebarScrim');
  if (!shell || !toggle) return;

  const closeNav = (restoreFocus = false): void => {
    shell.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    if (restoreFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    const open = !shell.classList.contains('nav-open');
    shell.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });

  scrim?.addEventListener('click', () => closeNav());
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape' && shell.classList.contains('nav-open')) closeNav(true);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) closeNav();
  }, { passive: true });
}

function initQuickMenu(): QuickMenuControls {
  const root = document.getElementById('quickMenu');
  const trigger = document.getElementById('quickMenuTrigger');
  const panel = document.getElementById('quickMenuPanel');
  if (!root || !trigger || !panel) return { close: () => undefined };

  const close = (restoreFocus = false): void => {
    root.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    panel.setAttribute('hidden', '');
    if (restoreFocus) trigger.focus();
  };

  const open = (focusFirstItem = false): void => {
    panel.removeAttribute('hidden');
    root.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    if (focusFirstItem) panel.querySelector<HTMLAnchorElement>('.quick-menu-item')?.focus();
  };

  trigger.addEventListener('click', () => {
    if (root.classList.contains('is-open')) close();
    else open();
  });

  trigger.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      open(true);
    }
  });

  panel.addEventListener('keydown', (event: KeyboardEvent) => {
    const items = Array.from(panel.querySelectorAll<HTMLAnchorElement>('.quick-menu-item'));
    if (!items.length) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
    if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = items.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  });

  root.addEventListener('focusout', (event: FocusEvent) => {
    if (!event.relatedTarget || !root.contains(event.relatedTarget as Node)) close();
  });
  document.addEventListener('pointerdown', (event: PointerEvent) => {
    if (!root.contains(event.target as Node)) close();
  });
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape' && root.classList.contains('is-open')) close(true);
  });

  return { close };
}

function initSectionNavigation(quickMenu: QuickMenuControls): void {
  const shell = document.getElementById('dashboardContainer');
  const toggle = document.getElementById('navToggle');
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(NAV_LINK_SELECTOR));

  const closeNav = (): void => {
    shell?.classList.remove('nav-open');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Open navigation');
  };

  const setActive = (id: string): void => {
    links.forEach((link) => link.classList.toggle('is-active', link.dataset.nav === id));
  };

  links.forEach((link) => {
    link.addEventListener('click', () => {
      const id = link.dataset.nav;
      if (id) setActive(id);
      closeNav();
      quickMenu.close();
    });
  });

  if (!('IntersectionObserver' in window)) return;

  const targets = new Map<string, HTMLElement>();
  links.forEach((link) => {
    const id = link.dataset.nav;
    const target = id ? document.getElementById(id) : null;
    if (id && target) targets.set(id, target);
  });

  const visibility = new Map<string, number>();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const id = (entry.target as HTMLElement).id;
      visibility.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
    });

    let activeId = '';
    let bestRatio = 0;
    visibility.forEach((ratio, id) => {
      if (ratio > bestRatio) {
        bestRatio = ratio;
        activeId = id;
      }
    });
    if (activeId) setActive(activeId);
  }, {
    rootMargin: '-92px 0px -55% 0px',
    threshold: [0, 0.08, 0.2, 0.5, 1],
  });

  targets.forEach((target) => observer.observe(target));
}

function initStickyHeader(): void {
  const topbar = document.querySelector<HTMLElement>('.topbar');
  if (!topbar) return;

  let frame = 0;
  const update = (): void => {
    frame = 0;
    topbar.classList.toggle('is-scrolled', window.scrollY > 12);
  };

  window.addEventListener('scroll', () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  }, { passive: true });
  update();
}

function initScrollReveal(): void {
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  const revealElements = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));

  if (!('IntersectionObserver' in window) || reducedMotion.matches) {
    revealElements.forEach((element) => element.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      currentObserver.unobserve(entry.target);
    });
  }, {
    rootMargin: '0px 0px -8% 0px',
    threshold: 0.04,
  });

  revealElements.forEach((element) => {
    element.classList.add('reveal-on-scroll');
    observer.observe(element);
  });

  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    revealElements.forEach((element) => element.classList.add('is-revealed'));
    observer.disconnect();
  });
}

function initPointerEffects(): void {
  const finePointer = window.matchMedia(FINE_POINTER_QUERY);
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  if (!finePointer.matches || reducedMotion.matches) return;

  document.querySelectorAll<HTMLElement>('.controls-panel, .empty-state, .filter-bar, .chart-card, .panel-card')
    .forEach((element) => element.classList.add('spotlight-surface'));
  document.querySelectorAll<HTMLElement>('.primary-btn, .modal-btn, .nav-toggle, .reset-btn')
    .forEach((element) => element.classList.add('magnetic'));

  let activeTilt: HTMLElement | null = null;
  let activeMagnetic: HTMLElement | null = null;
  let latestEvent: PointerEvent | null = null;
  let frame = 0;

  const resetTilt = (element: HTMLElement | null): void => {
    if (!element) return;
    element.classList.remove('is-tilting');
    element.style.removeProperty('--tilt-x');
    element.style.removeProperty('--tilt-y');
  };

  const resetMagnetic = (element: HTMLElement | null): void => {
    if (!element) return;
    element.style.setProperty('--magnetic-x', '0px');
    element.style.setProperty('--magnetic-y', '0px');
  };

  const clearPointerEffects = (): void => {
    latestEvent = null;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    resetTilt(activeTilt);
    resetMagnetic(activeMagnetic);
    activeTilt = null;
    activeMagnetic = null;
  };

  const update = (): void => {
    frame = 0;
    if (!latestEvent || !finePointer.matches || reducedMotion.matches) return;

    const target = latestEvent.target instanceof Element ? latestEvent.target : null;
    const spotlight = target?.closest<HTMLElement>('.spotlight-surface') ?? null;
    const tilt = target?.closest<HTMLElement>('.tilt-surface') ?? null;
    const magnetic = target?.closest<HTMLElement>('.magnetic') ?? null;

    if (activeTilt !== tilt) resetTilt(activeTilt);
    if (activeMagnetic !== magnetic) resetMagnetic(activeMagnetic);
    activeTilt = tilt;
    activeMagnetic = magnetic;

    const clientX = latestEvent.clientX;
    const clientY = latestEvent.clientY;

    if (spotlight) {
      const rect = spotlight.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      spotlight.style.setProperty('--spotlight-x', `${x}%`);
      spotlight.style.setProperty('--spotlight-y', `${y}%`);
    }

    if (tilt) {
      const rect = tilt.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      tilt.classList.add('is-tilting');
      tilt.style.setProperty('--tilt-x', `${(x - 0.5) * 6}deg`);
      tilt.style.setProperty('--tilt-y', `${(0.5 - y) * 5}deg`);
    }

    if (magnetic) {
      const rect = magnetic.getBoundingClientRect();
      const x = ((clientX - rect.left - rect.width / 2) / rect.width) * 8;
      const y = ((clientY - rect.top - rect.height / 2) / rect.height) * 6;
      magnetic.style.setProperty('--magnetic-x', `${x}px`);
      magnetic.style.setProperty('--magnetic-y', `${y}px`);
    }
  };

  document.addEventListener('pointermove', (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    latestEvent = event;
    if (!frame) frame = window.requestAnimationFrame(update);
  }, { passive: true });

  document.addEventListener('pointerout', (event: PointerEvent) => {
    if (!event.relatedTarget) clearPointerEffects();
  }, { passive: true });
  window.addEventListener('blur', clearPointerEffects);
  finePointer.addEventListener('change', (event) => {
    if (!event.matches) clearPointerEffects();
  });
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) clearPointerEffects();
  });
}

function initBackToTop(): void {
  const button = document.getElementById('backToTop');
  if (!button) return;

  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  let frame = 0;
  const update = (): void => {
    frame = 0;
    const visible = window.scrollY > Math.max(420, window.innerHeight * 0.55);
    button.classList.toggle('is-visible', visible);
    button.setAttribute('aria-hidden', String(!visible));
    button.setAttribute('tabindex', visible ? '0' : '-1');
  };

  window.addEventListener('scroll', () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  }, { passive: true });

  button.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  });
  update();
}
