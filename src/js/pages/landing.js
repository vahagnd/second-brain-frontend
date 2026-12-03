// / — the landing page for signed-out visitors (signed-in people are sent to /notes by the inline
// script in <head>). The indigo site behaviours: frosted header, scroll reveal, theme button, mobile menu.

import { themeButton } from '../theme.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header turns frosted once the page scrolls.
const header = document.querySelector('.ui-header');
const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Scroll reveal: .ui-reveal fades up once, when it comes into view. Never hidden without the observer.
const reveal = document.querySelectorAll('.ui-reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  reveal.forEach((node) => node.classList.add('is-in'));
} else {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  reveal.forEach((node) => io.observe(node));
}

// Light / dark switch in the header.
document.querySelector('[data-theme-slot]').replaceWith(themeButton());

// Mobile menu: the burger opens the full-height sheet below 1000px.
const burger = document.querySelector('[data-menu-toggle]');
const sheet = document.getElementById(burger.getAttribute('aria-controls'));
const setMenu = (open) => {
  sheet.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('ui-lock', open);
};
burger.addEventListener('click', () => setMenu(!sheet.classList.contains('is-open')));
sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
matchMedia('(min-width: 1001px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
