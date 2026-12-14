//CREDIT: AI (Claude) was used to help build this navigation from my own design direction. The workings of the code were reviewed and understood, and every part is commented. Please reach out to lgarciabononad@fordham.edu if this use went beyond accepted expectations.//

/* =========================================================
   TOP BAR (used on every page)
   1. Measure the bar's height, so scrolling stops just below it
   2. Hamburger menu on phones
   3. Highlight the link for the section you're viewing
   4. Arriving from another page (e.g. index.html#work): glide down smoothly
   The smooth scrolling itself is done in CSS (scroll-behavior: smooth).
   ========================================================= */

// Grab everything we need from the page
const topbar = document.querySelector('#topbar');
const menuButton = document.querySelector('#menu-toggle');
const navLinks = document.querySelectorAll('.nav-links a');
const navSections = document.querySelectorAll('[data-nav-section]');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ---------------------------------------------------------
   1. BAR HEIGHT
   style.css uses --bar-height to leave space under the bar
   (scroll-padding-top). The bar can be a different height on
   phones, so we measure the real height and save it.
   --------------------------------------------------------- */
function saveBarHeight() {
  document.documentElement.style.setProperty('--bar-height', topbar.offsetHeight + 'px');
}
saveBarHeight();
window.addEventListener('resize', saveBarHeight);   // measure again if the window changes size


/* ---------------------------------------------------------
   2. HAMBURGER MENU (phones)
   The class "menu-open" on the bar shows the links (see style.css).
   --------------------------------------------------------- */
function openMenu() {
  topbar.classList.add('menu-open');
  menuButton.setAttribute('aria-expanded', 'true');    // screen readers: "expanded"
}

function closeMenu() {
  topbar.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');   // screen readers: "collapsed"
}

// Tap the hamburger: open if closed, close if open
menuButton.addEventListener('click', () => {
  if (topbar.classList.contains('menu-open')) {
    closeMenu();
  } else {
    openMenu();
  }
});

// Tap a link: close the menu (the link still does its normal job)
navLinks.forEach((link) => {
  link.addEventListener('click', closeMenu);
});

// Press Escape: close the menu
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeMenu();
  }
});


/* ---------------------------------------------------------
   3. HIGHLIGHT THE CURRENT SECTION
   Every time you scroll, find which section is at the top of
   the screen (just under the bar), and highlight its link.
   --------------------------------------------------------- */
function updateActiveLink() {
  let current = null;   // stays null if no section is in view (e.g. the landing story)

  // A section counts as "current" once its top has scrolled up past
  // a line drawn 1/3 of the way down the screen.
  const line = window.innerHeight / 3;

  navSections.forEach((section) => {
    const top = section.getBoundingClientRect().top;   // distance from the top of the screen
    if (top <= line) {
      current = section;   // later sections overwrite earlier ones, so we keep the lowest one passed
    }
  });

  // Short sections at the very bottom (like Contact) may never reach the line,
  // so if we've scrolled all the way down, the last section wins.
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  if (atBottom && navSections.length > 0) {
    current = navSections[navSections.length - 1];
  }

  // Turn the highlight on for the matching link, off for the others
  navLinks.forEach((link) => {
    const isCurrent = current !== null && link.dataset.section === current.dataset.navSection;
    link.classList.toggle('active', isCurrent);

    // aria-current tells screen readers "you are here"
    if (isCurrent) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

updateActiveLink();                                   // once on load
window.addEventListener('scroll', updateActiveLink);  // and every time you scroll
window.addEventListener('resize', updateActiveLink);


/* ---------------------------------------------------------
   4. ARRIVING FROM ANOTHER PAGE WITH A #
   When you open "index.html#work" or "about.html#contact",
   the browser JUMPS straight to that section. To make it feel
   like the smooth in-page scroll, we start at the top and glide down.
   --------------------------------------------------------- */
window.addEventListener('load', () => {
  if (!location.hash) return;   // no # in the address: nothing to do

  const target = document.querySelector(location.hash);
  if (!target) return;          // the # doesn't match any id on this page

  // Back to the top instantly...
  window.scrollTo({ top: 0, behavior: 'instant' });

  // ...then, a moment later, glide down to the section.
  // (scrollIntoView respects the bar offset from scroll-padding-top in style.css)
  setTimeout(() => {
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, 150);
});


/* ---------------------------------------------------------
   5. REDUCED MOTION: people who turned on "reduce motion" in their
   computer's settings don't get looping videos. The videos stop on
   their first frame (they can still be watched on purpose).
   --------------------------------------------------------- */
const videoMotionSetting = window.matchMedia('(prefers-reduced-motion: reduce)');

function applyMotionSetting() {
  document.querySelectorAll('video[autoplay]').forEach((video) => {
    if (videoMotionSetting.matches) {
      video.pause();
    } else {
      video.play().catch(() => {});   // the browser may refuse; that's fine
    }
  });
}

applyMotionSetting();
videoMotionSetting.addEventListener('change', applyMotionSetting);   // if the setting changes while the page is open
