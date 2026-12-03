(() => {
  const guide = document.querySelector('main.guide');
  if (!guide) return;

  const menu = document.createElement('details');
  menu.className = 'city-cactus';
  menu.setAttribute('data-section-menu', '');
  const trigger = document.createElement('summary');
  trigger.setAttribute('aria-label', 'Jump to a page section');
  trigger.title = 'Jump to a section';
  const cactus = new Image();
  cactus.src = new URL('../public/preview/jump-cactus.webp', document.currentScript.src).href;
  cactus.alt = '';
  const caption = document.createElement('span');
  caption.className = 'section-menu-label';
  caption.textContent = 'Jump to a section';
  trigger.append(cactus, caption);

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'City page sections');
  function addLink(target, label) {
    const link = document.createElement('a');
    link.href = '#' + target.id;
    link.textContent = label;
    nav.append(link);
  }

  document.body.id ||= 'page-top';
  addLink(document.body, 'Back to top');
  for (const section of guide.querySelectorAll(':scope > section')) {
    const heading = section.querySelector('h2');
    if (!heading) continue;
    const label = heading.textContent.trim().replace(/\s+/g, ' ');
    section.id ||= label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    addLink(section, label);
  }

  menu.append(trigger, nav);
  document.body.append(menu);
  function updateVisibility() {
    menu.hidden = !menu.closest('.login') && window.scrollY < 80;
    if (menu.hidden) menu.open = false;
  }
  updateVisibility();
  window.addEventListener('scroll', updateVisibility, {passive: true});
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('.city-cactus a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      trigger.focus();
    }
  });
})();
