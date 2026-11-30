(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = window.matchMedia('(min-width: 65rem) and (min-height: 43rem) and (hover: hover) and (pointer: fine)');
  const stage = document.querySelector('.bm-card-reveal');
  const track = stage?.querySelector('.bm-service-grid');
  const cards = [...(track?.querySelectorAll('.bm-service-card') ?? [])];
  const more = document.querySelector('#all-services details');
  document.querySelector('a[href="#all-services"]')?.addEventListener('click', () => {
    if (more) more.open = true;
  });
  if (!('IntersectionObserver' in window)) return;

  const clamp = value => Math.min(1, Math.max(0, value));
  let frame = 0;
  let nearStage = false;

  function updateCards() {
    frame = 0;
    const stickyTop = parseFloat(getComputedStyle(track).top);
    const distance = Math.max(1, stage.offsetHeight - track.offsetHeight);
    const progress = clamp((stickyTop - stage.getBoundingClientRect().top) / distance);
    cards.forEach((card, index) => {
      const step = clamp((progress - index * .14) / .52);
      card.style.setProperty('--bm-card-x', `${(-42 * (1 - step)).toFixed(1)}px`);
      card.style.setProperty('--bm-card-opacity', (.38 + .62 * step).toFixed(3));
    });
  }

  function scheduleCards() {
    if (nearStage && !frame) frame = requestAnimationFrame(updateCards);
  }

  const stageObserver = new IntersectionObserver(([entry]) => {
    nearStage = entry.isIntersecting;
    scheduleCards();
  }, { rootMargin: '20% 0px' });

  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target;
      reveal.unobserve(target);
      if (target.classList.contains('bm-book-stage')) {
        target.classList.add('bm-book-play');
      } else if (!target.contains(document.activeElement)) {
        target.classList.add('bm-entered');
      }
    }
  }, { threshold: .2 });

  function configureMotion() {
    reveal.disconnect();
    stageObserver.disconnect();
    window.removeEventListener('scroll', scheduleCards);
    window.removeEventListener('resize', scheduleCards);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    nearStage = false;

    const pinned = !!stage && motion.matches && desktop.matches;
    stage?.classList.toggle('bm-scroll-active', pinned);
    if (!motion.matches) return;

    if (pinned) {
      cards.forEach(card => card.classList.remove('bm-entered'));
      updateCards();
      stageObserver.observe(stage);
      window.addEventListener('scroll', scheduleCards, { passive: true });
      window.addEventListener('resize', scheduleCards);
    }

    document.querySelectorAll('.bm-section-heading, .bm-service-card, .bm-about-copy, .bm-step, .bm-guide-copy, .bm-resource-card, .bm-book-stage').forEach(target => {
      if (pinned && cards.includes(target)) return;
      if (target.classList.contains('bm-book-stage')) {
        if (!target.classList.contains('bm-book-play')) reveal.observe(target);
        return;
      }
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      const index = [...target.parentElement.children].indexOf(target);
      target.style.setProperty('--bm-reveal-delay', `${Math.min(index, 3) * 65}ms`);
      reveal.observe(target);
    });
  }

  motion.addEventListener('change', configureMotion);
  desktop.addEventListener('change', configureMotion);
  configureMotion();
})();
