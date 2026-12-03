(() => {
  const root = document.documentElement;
  const storageKey = 'hh-accessibility-preferences';
  const defaults = { size: 0, display: '', underline: false, readable: false, motion: false };
  const displayModes = ['grayscale', 'high', 'negative', 'light'];
  const minimumSize = -1;
  const maximumSize = 3;
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let preferences = { ...defaults };

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) {
      if (Number.isInteger(saved.size) && saved.size >= minimumSize && saved.size <= maximumSize) {
        preferences.size = saved.size;
      }
      if (displayModes.includes(saved.display)) preferences.display = saved.display;
      for (const key of ['underline', 'readable', 'motion']) preferences[key] = saved[key] === true;
    }
  } catch {
    // Display settings still work for this page when storage is unavailable.
  }

  const motion = new EventTarget();
  Object.defineProperty(motion, 'matches', { get: () => preferences.motion || systemMotion.matches });
  window.hhMotionPreference = motion;
  systemMotion.addEventListener('change', () => motion.dispatchEvent(new Event('change')));

  function applyDisplay() {
    root.dataset.hhDisplay = preferences.display;
    root.toggleAttribute('data-hh-underline', preferences.underline);
    root.toggleAttribute('data-hh-readable', preferences.readable);
    root.toggleAttribute('data-hh-reduce-motion', preferences.motion);
    root.toggleAttribute('data-hh-resized-text', preferences.size !== 0);
  }
  applyDisplay();

  document.addEventListener('DOMContentLoaded', () => {
    const tools = document.createElement('div');
    tools.className = 'hh-accessibility';
    tools.innerHTML = `
      <button type="button" class="hh-accessibility-launch" aria-label="Accessibility tools"
        aria-haspopup="dialog" aria-controls="hh-accessibility-panel" title="Accessibility tools">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
          stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4.5" r="1.6" fill="currentColor" stroke="none"/>
          <path d="M4 8.5 12 10l8-1.5M12 10v5m0 0-4 5.5m4-5.5 4 5.5"/>
        </svg>
      </button>
      <dialog class="hh-accessibility-panel" id="hh-accessibility-panel" aria-labelledby="hh-accessibility-title">
        <div class="hh-accessibility-heading">
          <h2 id="hh-accessibility-title">Accessibility tools</h2>
          <form method="dialog"><button type="submit" aria-label="Close accessibility tools" autofocus>×</button></form>
        </div>
        <div class="hh-accessibility-size" role="group" aria-label="Text size">
          <span>Text size</span>
          <div>
            <button type="button" data-text-step="-1" aria-label="Decrease text size">−</button>
            <output aria-live="polite">100%</output>
            <button type="button" data-text-step="1" aria-label="Increase text size">+</button>
          </div>
        </div>
        <div class="hh-accessibility-options" role="group" aria-label="Display modes">
          <button type="button" data-display="grayscale" aria-pressed="false">Grayscale</button>
          <button type="button" data-display="high" aria-pressed="false">High contrast</button>
          <button type="button" data-display="negative" aria-pressed="false">Negative contrast</button>
          <button type="button" data-display="light" aria-pressed="false">Light background</button>
        </div>
        <div class="hh-accessibility-options" role="group" aria-label="Reading preferences">
          <button type="button" data-preference="underline" aria-pressed="false">Underline links</button>
          <button type="button" data-preference="readable" aria-pressed="false">Readable font</button>
          <button type="button" data-preference="motion" aria-pressed="false">Reduce motion</button>
        </div>
        <button type="button" data-reset>Reset settings</button>
      </dialog>`;
    document.body.append(tools);

    const launcher = tools.querySelector('.hh-accessibility-launch');
    const panel = tools.querySelector('dialog');
    const output = tools.querySelector('output');
    const decrease = tools.querySelector('[data-text-step="-1"]');
    const increase = tools.querySelector('[data-text-step="1"]');
    const displayButtons = tools.querySelectorAll('[data-display]');
    const preferenceButtons = tools.querySelectorAll('[data-preference]');
    const textSelector = 'h1,h2,h3,h4,h5,h6,p,a,button,label,legend,input,select,textarea,li,dt,dd,span,strong,em,small,summary,td,th,blockquote,figcaption,output';
    const excluded = '.hh-accessibility, .leaflet-container, .fifty h2, svg';
    let sizedText = [];
    let resizeFrame = 0;

    function updateTextSize() {
      for (const node of sizedText) node.style.removeProperty('--hh-accessibility-font-size');
      sizedText = [];
      if (!preferences.size) return;

      const scale = 1 + preferences.size * .15;
      const measured = [...document.querySelectorAll(textSelector)]
        .filter(node => !node.closest(excluded))
        .map(node => [node, parseFloat(getComputedStyle(node).fontSize) * scale]);
      for (const [node, pixels] of measured) {
        node.style.setProperty('--hh-accessibility-font-size', `${pixels}px`);
        sizedText.push(node);
      }
    }

    function scheduleTextSize() {
      if (!preferences.size || resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        updateTextSize();
        window.dispatchEvent(new Event('hh:textsizechange'));
      });
    }

    new MutationObserver(records => {
      const textChanged = records.some(({target, addedNodes, removedNodes}) =>
        !target.closest?.(excluded) && [...addedNodes, ...removedNodes].some(node =>
          node instanceof HTMLElement && (node.matches(textSelector) || node.querySelector(textSelector))
        )
      );
      if (preferences.size && textChanged) scheduleTextSize();
    }).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', scheduleTextSize);
    document.fonts?.ready.then(scheduleTextSize);

    function renderControls() {
      output.value = `${100 + preferences.size * 15}%`;
      decrease.setAttribute('aria-disabled', String(preferences.size === minimumSize));
      increase.setAttribute('aria-disabled', String(preferences.size === maximumSize));
      for (const button of displayButtons) {
        button.setAttribute('aria-pressed', String(preferences.display === button.dataset.display));
      }
      for (const button of preferenceButtons) {
        button.setAttribute('aria-pressed', String(preferences[button.dataset.preference]));
      }
    }

    function changePreferences(changes) {
      const previousMotion = motion.matches;
      const previousSize = preferences.size;
      preferences = { ...preferences, ...changes };
      applyDisplay();
      renderControls();
      if (previousSize !== preferences.size) {
        updateTextSize();
        window.dispatchEvent(new Event('hh:textsizechange'));
      }
      if (previousMotion !== motion.matches) motion.dispatchEvent(new Event('change'));
      try {
        localStorage.setItem(storageKey, JSON.stringify(preferences));
      } catch {}
    }

    launcher.addEventListener('click', () => panel.showModal());
    panel.addEventListener('close', () => launcher.focus({ preventScroll: true }));
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-reset')) changePreferences(defaults);
      if (button.dataset.display) {
        changePreferences({ display: preferences.display === button.dataset.display ? '' : button.dataset.display });
      }
      if (button.dataset.preference) {
        const key = button.dataset.preference;
        changePreferences({ [key]: !preferences[key] });
      }
      if (button.dataset.textStep) {
        const size = preferences.size + Number(button.dataset.textStep);
        if (size >= minimumSize && size <= maximumSize) changePreferences({ size });
      }
    });

    renderControls();
    scheduleTextSize();
  }, { once: true });
})();
