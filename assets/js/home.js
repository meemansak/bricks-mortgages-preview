(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = window.matchMedia('(min-width: 65rem) and (min-height: 43rem) and (hover: hover) and (pointer: fine)');
  const touchBook = window.matchMedia('(max-width: 39rem) and (min-height: 36rem)');
  const stage = document.querySelector('.bm-card-reveal');
  const track = stage?.querySelector('.bm-service-grid');
  const cards = [...(track?.querySelectorAll('.bm-service-card') ?? [])];
  const guide = document.querySelector('.bm-guide-scroll');
  const runway = guide?.querySelector('.bm-book-runway');
  const book = runway?.querySelector('.bm-book-stage');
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
  let lastFrame = 0;
  let measure = false;
  const cardTarget = cards.map(() => 0);
  const cardPosition = cards.map(() => 0);
  let bookTarget = 0;
  let bookPosition = 0;

  function pinnedProgress(wrapper, panel) {
    const top = parseFloat(getComputedStyle(panel).top);
    return clamp((top - wrapper.getBoundingClientRect().top) / Math.max(1, wrapper.offsetHeight - panel.offsetHeight));
  }

  function viewportProgress(element, start, end) {
    const top = element.getBoundingClientRect().top;
    return sectionProgress(window.innerHeight * start - top, 0, window.innerHeight * (start - end));
  }

  function measureCards() {
    const pinned = desktop.matches;
    const progress = pinned ? pinnedProgress(stage, track) : 0;
    const trackTop = pinned ? 0 : track.getBoundingClientRect().top;
    const positions = pinned ? [] : cards.map(card => card.offsetTop);
    const range = window.innerHeight * .15;

    cards.forEach((card, index) => {
      if (pinned) {
        cardTarget[index] = sectionProgress(progress, index / cards.length, (index + .94) / cards.length);
      } else {
        const column = index - positions.indexOf(positions[index]);
        cardTarget[index] = sectionProgress(window.innerHeight * 1.02 - trackTop - positions[index] - column * range, 0, range);
      }
    });
  }

  function paintCards() {
    const angle = desktop.matches ? -86 : -69;
    const drift = desktop.matches ? -12 : -8;
    cards.forEach((card, index) => {
      const step = ease(cardPosition[index]);
      card.style.setProperty('--bm-card-angle', `${(angle * (1 - step)).toFixed(2)}deg`);
      card.style.setProperty('--bm-card-drift', `${(drift * (1 - step)).toFixed(2)}px`);
      card.style.setProperty('--bm-card-opacity', clamp(step * 1.8).toFixed(3));
    });
  }

  function measureBook() {
    if (desktop.matches) return pinnedProgress(guide, guidePanel);
    if (touchBook.matches) return pinnedProgress(runway, book);
    return viewportProgress(book, .91, .20);
  }

  function paintBook() {
    const progress = bookPosition;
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

  function advance(current, target, blend) {
    return Math.abs(target - current) < .002 ? target : current + (target - current) * blend;
  }

  function render(now) {
    frame = 0;
    const blend = 1 - Math.exp(-(lastFrame ? Math.min(now - lastFrame, 40) : 16) / 46);
    lastFrame = now;

    if (measure) {
      if (near.has(stage)) measureCards();
      if (near.has(guide)) bookTarget = measureBook();
      measure = false;
    }

    let moving = false;
    if (near.has(stage)) {
      cardTarget.forEach((target, index) => {
        cardPosition[index] = advance(cardPosition[index], target, blend);
        moving ||= cardPosition[index] !== target;
      });
      paintCards();
    }
    if (near.has(guide)) {
      bookPosition = advance(bookPosition, bookTarget, blend);
      moving ||= bookPosition !== bookTarget;
      paintBook();
    }

    if (moving) frame = requestAnimationFrame(render);
    else lastFrame = 0;
  }

  function schedule() {
    if (!near.size) return;
    measure = true;
    if (!frame) frame = requestAnimationFrame(render);
  }

  function settle(target) {
    if (target === stage) {
      measureCards();
      cardPosition.splice(0, cardPosition.length, ...cardTarget);
      paintCards();
    } else {
      bookPosition = bookTarget = measureBook();
      paintBook();
    }
  }

  const tracks = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) near.add(target);
      else {
        settle(target);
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
    lastFrame = 0;
    measure = false;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);

    const active = motion.matches;
    stage?.classList.toggle('bm-flip-ready', active);
    stage?.classList.toggle('bm-scroll-active', active && desktop.matches);
    guide?.classList.toggle('bm-book-pinned', active && desktop.matches);
    runway?.classList.toggle('bm-touch-book-pinned', active && touchBook.matches);
    book?.classList.toggle('bm-book-scroll-ready', active);
    if (!active) return;

    if (stage) {
      settle(stage);
      tracks.observe(stage);
    }
    if (guide && book) {
      settle(guide);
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
  touchBook.addEventListener('change', configureMotion);
  configureMotion();
})();
