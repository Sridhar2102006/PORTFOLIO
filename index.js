/**
 * Portfolio Interactive Controller
 * Handles mobile menu, active section tracking, scroll reveals,
 * back-to-top visibility, project filtering, copy actions, and card spotlights.
 */
document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================================
     1. DYNAMIC COPYRIGHT YEAR
     ======================================================================== */
  const copyrightYearEl = document.getElementById('copyright-year');
  if (copyrightYearEl) {
    copyrightYearEl.textContent = new Date().getFullYear();
  }

  /* ========================================================================
     2. COPY ACTIONS
     ======================================================================== */
  const copyTextToClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to the legacy copy method when clipboard permission is unavailable.
      }
    }

    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();

    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      if (textArea.parentNode) {
        textArea.parentNode.removeChild(textArea);
      }
    }
  };

  const profileJson = document.getElementById('profile-json');
  const codeLineNumbers = document.getElementById('code-line-numbers');
  const copyJsonButton = document.getElementById('copy-json-btn');

  if (profileJson && codeLineNumbers) {
    const lineCount = profileJson.textContent.split('\n').length;
    codeLineNumbers.textContent = Array.from({ length: lineCount }, (_, index) => index + 1).join('\n');
  }

  if (profileJson && copyJsonButton) {
    let copyJsonResetTimer;

    copyJsonButton.addEventListener('click', async () => {
      const copied = await copyTextToClipboard(profileJson.textContent.trim());
      copyJsonButton.textContent = copied ? 'Copied' : 'Copy failed';
      copyJsonButton.classList.toggle('is-copied', copied);
      copyJsonButton.setAttribute('aria-label', copied ? 'Profile JSON copied' : 'Could not copy profile JSON');
      window.clearTimeout(copyJsonResetTimer);
      copyJsonResetTimer = window.setTimeout(() => {
        copyJsonButton.textContent = 'Copy JSON';
        copyJsonButton.classList.remove('is-copied');
        copyJsonButton.setAttribute('aria-label', 'Copy profile JSON');
      }, 1800);
    });
  }

  const copyEmailButton = document.getElementById('copy-email-btn');
  const contactCopyStatus = document.getElementById('contact-copy-status');
  const emailLink = document.querySelector('[data-contact="email"]');

  if (copyEmailButton && contactCopyStatus && emailLink) {
    let emailToastTimer;

    copyEmailButton.addEventListener('click', async () => {
      const emailAddress = emailLink.getAttribute('href').replace(/^mailto:/i, '');
      let copied = false;

      try {
        copied = await copyTextToClipboard(emailAddress);
      } catch (error) {
        copied = false;
      }

      contactCopyStatus.textContent = copied
        ? 'Email address copied to clipboard.'
        : 'Could not copy the email address. Use the Send an Email link instead.';
      contactCopyStatus.classList.add('is-visible');
      window.clearTimeout(emailToastTimer);
      emailToastTimer = window.setTimeout(() => {
        contactCopyStatus.classList.remove('is-visible');
        contactCopyStatus.textContent = '';
      }, 2800);
    });
  }

  /* ========================================================================
     3. MOBILE HAMBURGER MENU
     ======================================================================== */
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const primaryNav = document.getElementById('primary-nav');
  const navLinks = document.querySelectorAll('.nav-link');

  const closeMobileMenu = () => {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    primaryNav.classList.remove('open');
  };

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener('click', () => {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isExpanded));
      primaryNav.classList.toggle('open', !isExpanded);
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (
        primaryNav.classList.contains('open') &&
        !primaryNav.contains(target) &&
        !menuToggle.contains(target)
      ) {
        closeMobileMenu();
      }
    });

    // Close mobile menu on Escape key
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && primaryNav.classList.contains('open')) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });
  }

  // Close mobile menu after selecting any navigation link
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMobileMenu();
    });
  });

  /* ========================================================================
     4. ACTIVE NAVIGATION SECTION TRACKING
     ======================================================================== */
  const sections = document.querySelectorAll('main section[id]');

  const setActiveNavLink = (sectionId) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('data-section') === sectionId;
      link.classList.toggle('active', isMatch);
    });
  };

  if ('IntersectionObserver' in window && sections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNavLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-35% 0px -55% 0px',
        threshold: 0
      }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ========================================================================
     5. SCROLL-TRIGGERED REVEAL ANIMATIONS
     ======================================================================== */
  const revealElements = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  /* ========================================================================
     6. PROJECT CATEGORY FILTERS
     ======================================================================== */
  const projectFilterButtons = document.querySelectorAll('.project-filter');
  const projectCards = document.querySelectorAll('.project-card[data-category]');
  const projectsGrid = document.querySelector('.projects-grid');
  const projectFilterStatus = document.getElementById('project-filter-status');
  const filterTimers = new WeakMap();

  projectFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selectedFilter = button.getAttribute('data-filter');
      let visibleCount = 0;
      if (projectsGrid) {
        projectsGrid.classList.toggle('is-filtered', selectedFilter !== 'all');
      }

      projectFilterButtons.forEach((filterButton) => {
        const isSelected = filterButton === button;
        filterButton.setAttribute('aria-pressed', String(isSelected));
        filterButton.classList.toggle('is-active', isSelected);
      });

      projectCards.forEach((card) => {
        const shouldShow = selectedFilter === 'all' || card.getAttribute('data-category') === selectedFilter;
        const pendingTimer = filterTimers.get(card);
        if (pendingTimer) {
          window.clearTimeout(pendingTimer);
          filterTimers.delete(card);
        }

        if (shouldShow) {
          visibleCount += 1;
          card.hidden = false;
          card.inert = false;
          card.classList.remove('is-filtering-out');
          card.classList.add('is-visible');
          return;
        }

        if (!card.hidden) {
          card.inert = true;
          card.classList.add('is-filtering-out');
          const hideTimer = window.setTimeout(() => {
            if (card.classList.contains('is-filtering-out')) {
              card.hidden = true;
              card.classList.remove('is-filtering-out');
            }
            filterTimers.delete(card);
          }, prefersReducedMotion ? 0 : 350);
          filterTimers.set(card, hideTimer);
        }
      });

      if (projectFilterStatus) {
        const categoryLabel = button.textContent.trim();
        projectFilterStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'}${selectedFilter === 'all' ? '' : ` in ${categoryLabel}`}.`;
      }
    });
  });

  /* ========================================================================
     7. CURSOR SPOTLIGHTS
     ======================================================================== */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.project-card, .skill-card, .achievement-card').forEach((card) => {
      let pointerFrame = 0;
      let pointerX = 0;
      let pointerY = 0;

      card.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;

        pointerX = event.clientX;
        pointerY = event.clientY;
        if (pointerFrame) return;

        pointerFrame = window.requestAnimationFrame(() => {
          const bounds = card.getBoundingClientRect();
          card.style.setProperty('--mouse-x', `${pointerX - bounds.left}px`);
          card.style.setProperty('--mouse-y', `${pointerY - bounds.top}px`);
          pointerFrame = 0;
        });
      });

      card.addEventListener('pointerleave', () => {
        if (pointerFrame) {
          window.cancelAnimationFrame(pointerFrame);
          pointerFrame = 0;
        }
        card.style.removeProperty('--mouse-x');
        card.style.removeProperty('--mouse-y');
      });
    });
  }

  /* ========================================================================
     8. BACK-TO-TOP & SCROLL PROGRESS
     ======================================================================== */
  const backToTopBtn = document.getElementById('back-to-top');
  const scrollProgress = document.getElementById('scroll-progress');

  if (backToTopBtn || scrollProgress) {
    let scrollFrame = 0;

    const updateScrollUI = () => {
      if (scrollFrame) return;

      scrollFrame = window.requestAnimationFrame(() => {
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollRatio = scrollableHeight > 0 ? Math.min(window.scrollY / scrollableHeight, 1) : 0;

        if (scrollProgress) {
          scrollProgress.style.transform = `scaleX(${scrollRatio})`;
        }
        if (backToTopBtn) {
          backToTopBtn.classList.toggle('visible', window.scrollY > 450);
        }
        scrollFrame = 0;
      });
    };

    window.addEventListener('scroll', updateScrollUI, { passive: true });
    window.addEventListener('resize', updateScrollUI);
    updateScrollUI();

    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      });
    }
  }
});