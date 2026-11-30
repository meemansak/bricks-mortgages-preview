(() => {
  const header = document.querySelector('.bm-header-inner');
  const navigation = header?.querySelector('.bm-navigation');
  if (!navigation) return;

  const mobile = window.matchMedia('(max-width: 53rem)');
  const toggle = document.createElement('button');

  navigation.id ||= 'bm-main-navigation';
  toggle.type = 'button';
  toggle.className = 'bm-nav-toggle';
  toggle.textContent = 'Menu';
  toggle.setAttribute('aria-controls', navigation.id);

  function setOpen(open, returnFocus = false) {
    header.classList.toggle('bm-nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (returnFocus) toggle.focus();
  }

  setOpen(false);
  navigation.before(toggle);
  header.classList.add('bm-nav-ready');

  if (CSS.supports('background-clip', 'text')) {
    for (const button of document.querySelectorAll('.bm-site-header .wp-element-button, .bm-home .wp-element-button, .bm-nav-toggle')) {
      const label = document.createElement('span');
      label.className = 'bm-sweep-label';
      label.append(...button.childNodes);
      button.append(label);
      button.classList.add('bm-sweep-button');
    }
  }

  toggle.addEventListener('click', () => {
    setOpen(!header.classList.contains('bm-nav-open'));
  });

  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches && header.classList.contains('bm-nav-open')) {
      event.preventDefault();
      setOpen(false, true);
    }
  });

  navigation.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!mobile.matches || !link || !link.hash) return;
    if (link.origin !== location.origin || link.pathname !== location.pathname) return;

    const destination = document.getElementById(link.hash.slice(1));
    if (destination) {
      destination.tabIndex = -1;
      setOpen(false);
      destination.focus({ preventScroll: true });
    }
  });

  mobile.addEventListener('change', () => {
    setOpen(false, mobile.matches && navigation.contains(document.activeElement));
  });
})();
