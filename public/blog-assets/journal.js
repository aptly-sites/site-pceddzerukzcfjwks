const searchField = document.querySelector('.search input');
const filters = document.querySelector('.journal-filters');
const buttons = [...filters.querySelectorAll('button')];
const stories = [...document.querySelectorAll('[data-story]')];
const count = document.querySelector('[data-result-count]');
const noResults = document.querySelector('.no-results');
const grid = document.querySelector('.stories-grid');
let topic = '';

function applyFilters(updateURL = false) {
  const query = searchField.value.trim();
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;
  for (const story of stories) {
    const copy = story.querySelector('.story-copy').textContent.toLocaleLowerCase();
    const matches = (!topic || story.dataset.category === topic) &&
      words.every(word => copy.includes(word));
    story.hidden = !matches;
    if (matches) visible += 1;
  }
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.category === topic));
  }
  count.textContent = `${visible} ${visible === 1 ? 'article' : 'articles'} found`;
  noResults.hidden = visible !== 0;
  grid.classList.toggle('is-filtered', Boolean(topic || query));
  if (updateURL) {
    const url = new URL(location.href);
    url.searchParams.delete('topic');
    url.searchParams.delete('q');
    if (topic) url.searchParams.set('topic', topic);
    if (query) url.searchParams.set('q', query);
    history.replaceState(null, '', url);
  }
}

function restoreFilters() {
  const params = new URLSearchParams(location.search);
  const requestedTopic = params.get('topic');
  topic = buttons.some(button => button.dataset.category === requestedTopic) ? requestedTopic : '';
  searchField.value = params.get('q') || '';
  applyFilters();
}

filters.hidden = false;
searchField.closest('label').hidden = false;
restoreFilters();
searchField.addEventListener('input', () => applyFilters(true));
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  topic = button.dataset.category;
  applyFilters(true);
});
document.querySelector('[data-reset]').addEventListener('click', () => {
  topic = '';
  searchField.value = '';
  applyFilters(true);
  searchField.focus();
});
window.addEventListener('pageshow', restoreFilters);
