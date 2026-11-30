(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = window.matchMedia('(min-width: 65rem) and (min-height: 43rem) and (hover: hover) and (pointer: fine)');
  const stage = document.querySelector('.bm-card-reveal');
  const track = stage?.querySelector('.bm-service-grid');
  const cards = [...(track?.querySelectorAll('.bm-service-card') ?? [])];
  const guide = document.querySelector('.bm-guide-scroll');
  const book = guide?.querySelector('.bm-book-stage');
  const guidePanel = guide?.querySelector('.bm-guide');
  const more = document.querySelector('#all-services details');

  document.querySelector('a[href="#all-services"]')?.addEventListener('click', () => {
    if (more) more.open = true;
  });
  if (!('IntersectionObserver' in window)) return;

  const clamp = value => Math.min(1, Math.max(0, value));
  const sectionProgress = (value, start, end) => clamp((value - start) / (end - start));
  const ease = value => value * value * (3 - 2 * value);
  const near = new Set();
  let frame = 0;

  function pinnedProgress(wrapper, panel) {
    const top = parseFloat(getComputedStyle(panel).top);
    return clamp((top - wrapper.getBoundingClientRect().top) / Math.max(1, wrapper.offsetHeight - panel.offsetHeight));
  }

  function viewportProgress(element, start, end) {
    const top = element.getBoundingClientRect().top;
    return sectionProgress(window.innerHeight * start - top, 0, window.innerHeight * (start - end));
  }

  function renderCards() {
    const pinned = desktop.matches;
    const progress = pinned ? pinnedProgress(stage, track) : 0;
    const mobileTop = pinned ? 0 : track.getBoundingClientRect().top;
    const positions = pinned ? [] : cards.map(card => card.offsetTop);
    const range = window.innerHeight * .11;
    const steps = cards.map((card, index) => {
      if (pinned) return sectionProgress(progress, index / cards.length, (index + .86) / cards.length);
      const column = index - positions.indexOf(positions[index]);
      return sectionProgress(window.innerHeight * .99 - mobileTop - positions[index] - column * range, 0, range);
    });

    cards.forEach((card, index) => {
      const step = ease(steps[index]);
      card.style.setProperty('--bm-card-angle', `${(-87 * (1 - step)).toFixed(2)}deg`);
      card.style.setProperty('--bm-card-opacity', clamp(step * 2.1).toFixed(3));
    });
  }

  function renderBook() {
    const progress = desktop.matches ? pinnedProgress(guide, guidePanel) : viewportProgress(book, .91, .20);
    const closing = ease(sectionProgress(progress, .72, .91));
    const turning = ease(sectionProgress(progress, .81, 1));
    const hinge = (start, end, angle) => angle * ease(sectionProgress(progress, start, end)) * (1 - closing);
    const wide = desktop.matches;

    book.style.setProperty('--bm-book-shift', `${wide ? hinge(.03, .32, 100) : 0}px`);
    book.style.setProperty('--bm-book-angle', `${-9 + 187 * turning}deg`);
    book.style.setProperty('--bm-cover-angle', `${hinge(.03, .32, wide ? -155 : -112)}deg`);
    book.style.setProperty('--bm-leaf-two-angle', `${hinge(.29, .47, wide ? -137 : -100)}deg`);
    book.style.setProperty('--bm-leaf-one-angle', `${hinge(.46, .65, wide ? -117 : -88)}deg`);
  }

  function render() {
    frame = 0;
    if (near.has(stage)) renderCards();
    if (near.has(guide)) renderBook();
  }

  function schedule() {
    if (near.size && !frame) frame = requestAnimationFrame(render);
  }

  const tracks = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        near.add(target);
      } else {
        // Catch up if a jump scroll skips the final frame.
        if (target === stage) renderCards();
        if (target === guide) renderBook();
        near.delete(target);
      }
    }
    schedule();
  }, { rootMargin: '25% 0px' });

  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (!target.contains(document.activeElement)) target.classList.add('bm-entered');
    }
  }, { threshold: .2 });

  function configureMotion() {
    reveal.disconnect();
    tracks.disconnect();
    near.clear();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);

    const active = motion.matches;
    stage?.classList.toggle('bm-flip-ready', active);
    stage?.classList.toggle('bm-scroll-active', active && desktop.matches);
    guide?.classList.toggle('bm-book-pinned', active && desktop.matches);
    book?.classList.toggle('bm-book-scroll-ready', active);
    if (!active) return;

    if (stage) {
      renderCards();
      tracks.observe(stage);
    }
    if (guide && book) {
      renderBook();
      tracks.observe(guide);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.querySelectorAll('.bm-section-heading, .bm-about-copy, .bm-step, .bm-guide-copy, .bm-resource-card').forEach(target => {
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
