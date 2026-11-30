(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  if (!('IntersectionObserver' in window) || !motion.matches) return;

  const sections = document.querySelectorAll('.bm-section-heading, .bm-service-card, .bm-about-copy, .bm-step, .bm-guide-copy, .bm-resource-card');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);

      if (!entry.target.contains(document.activeElement)) {
        entry.target.classList.add('bm-entered');
      }
    }
  }, { threshold: 0.12 });

  sections.forEach(section => {
    if (section.getBoundingClientRect().top < window.innerHeight) return;
    const cardIndex = [...section.parentElement.children].indexOf(section);
    section.style.setProperty('--bm-reveal-delay', `${Math.min(cardIndex, 3) * 65}ms`);
    observer.observe(section);
  });

  motion.addEventListener('change', () => {
    if (!motion.matches) observer.disconnect();
  });
})();
