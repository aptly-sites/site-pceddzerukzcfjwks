(() => {
  const resources = document.querySelector('.resources-menu');
  const trigger = resources.querySelector('summary');
  const login = document.querySelector('.login');

  document.addEventListener('click', event => {
    if (!resources.contains(event.target) || event.target.closest('a')) {
      resources.open = false;
    }
  });
  login.addEventListener('toggle', () => {
    if (!login.open && login.contains(resources)) resources.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && resources.open && resources.contains(document.activeElement)) {
      event.stopImmediatePropagation();
      resources.open = false;
      trigger.focus();
    }
  }, true);

  if (!document.body.hasAttribute('data-shared-navigation')) return;

  const nav = resources.closest('nav');
  const compact = matchMedia('(max-width:760px)');
  const loginTrigger = login.querySelector('summary');
  function arrangeNavigation() {
    login.open = false;
    resources.open = false;
    loginTrigger.textContent = compact.matches ? 'More' : 'Login';
    if (compact.matches) login.querySelector('div').prepend(nav);
    else login.before(nav);
  }
  arrangeNavigation();
  compact.addEventListener('change', arrangeNavigation);
  document.addEventListener('click', event => {
    if (!login.contains(event.target) || event.target.closest('a')) login.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && login.open) {
      login.open = false;
      loginTrigger.focus();
    }
  });

  const footer = document.querySelector('.hh-footer');
  footer.addEventListener('click', event => {
    const button = event.target.closest('[data-planned]');
    if (button) {
      footer.querySelector('#planned-title').textContent = button.textContent;
      footer.querySelector('dialog').showModal();
    }
  });
})();
