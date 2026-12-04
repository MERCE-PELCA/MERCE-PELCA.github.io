(() => {
  const controls = document.getElementById('publication-controls');
  const grid = document.getElementById('publication-grid');
  if (!controls || !grid) return;

  const search = document.getElementById('publication-search');
  const year = document.getElementById('publication-year');
  const sort = document.getElementById('publication-sort');
  const results = document.getElementById('publication-results');
  const reset = document.getElementById('publication-reset');
  const empty = document.getElementById('publication-empty');
  const typeButtons = Array.from(controls.querySelectorAll('[data-publication-type]'));
  const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const entries = Array.from(grid.querySelectorAll('.publication-card')).map(card => ({
    card,
    title: card.querySelector('.publication-title').textContent,
    search: fold(Array.from(card.querySelectorAll('.publication-title, .publication-authors, .publication-venue, .publication-citation-text')).map(field => field.textContent).join(' ')),
    type: card.dataset.type,
    year: card.dataset.year,
    date: card.dataset.date
  }));
  let selectedType = '';

  const update = () => {
    const words = fold(search.value).trim().split(/\s+/).filter(Boolean);
    const sorted = [...entries].sort((a, b) => {
      if (sort.value === 'title') return a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
      if (!a.date && b.date) return 1;
      if (a.date && !b.date) return -1;
      return sort.value === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
    });
    let count = 0;
    sorted.forEach(entry => {
      const matches = (!selectedType || entry.type === selectedType) &&
        (!year.value || (year.value === 'undated' ? !entry.year : entry.year === year.value)) &&
        words.every(word => entry.search.includes(word));
      entry.card.hidden = !matches;
      if (matches) count++;
      grid.append(entry.card);
    });
    typeButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.publicationType === selectedType));
    });
    results.textContent = `${count} resource${count === 1 ? '' : 's'}`;
    empty.hidden = count !== 0;
    reset.hidden = !words.length && !year.value && !selectedType;
  };

  search.addEventListener('input', update);
  year.addEventListener('change', update);
  sort.addEventListener('change', update);
  typeButtons.forEach(button => button.addEventListener('click', () => {
    selectedType = button.dataset.publicationType;
    update();
  }));
  reset.addEventListener('click', () => {
    search.value = '';
    year.value = '';
    selectedType = '';
    update();
    search.focus();
  });

  const legacyCopy = text => {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    let copied;
    try {
      copied = document.execCommand('copy');
    } finally {
      field.remove();
    }
    if (!copied) throw new Error('Copy unavailable');
  };
  entries.forEach(({ card }) => {
    const copy = card.querySelector('.publication-copy');
    if (!copy) return;
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const citation = card.querySelector('.publication-citation-text').textContent.trim();
      const status = card.querySelector('.publication-copy-status');
      copy.disabled = true;
      try {
        try {
          if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Use fallback');
          await navigator.clipboard.writeText(citation);
        } catch {
          legacyCopy(citation);
        }
        status.textContent = 'Citation copied.';
      } catch {
        status.textContent = 'Select the citation text to copy it.';
      } finally {
        copy.disabled = false;
        copy.focus();
      }
    });
  });

  update();
  controls.hidden = false;
})();

/* Boutons « Data & resources » : link/publications.json (écrit par LinkManagerPELCA) associe une
   publication à une page de ressources link/<adresse>/. Recherche par identifiant de carte, puis par
   titre si l'identifiant a changé. Indépendant de la génération de cette page depuis l'Excel. */
(() => {
  const grid = document.getElementById('publication-grid');
  if (!grid || !window.fetch || location.protocol === 'file:') return;
  const fold = text => (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const ICON = '<svg class="example-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></svg>';
  fetch('link/publications.json', { cache: 'no-cache' })
    .then(response => (response.ok ? response.json() : []))
    .then(links => {
      if (!Array.isArray(links)) return;
      const cards = Array.from(grid.querySelectorAll('.publication-card'));
      links.forEach(link => {
        if (!link || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(link.slug || '')) return;
        let card = cards.find(item => item.id === link.publication);
        if (!card && link.title) card = cards.find(item => fold(item.querySelector('.publication-title').textContent) === fold(link.title));
        const actions = card && card.querySelector('.publication-actions');
        if (!actions || actions.querySelector(`a[href="link/${link.slug}/"]`)) return;
        const button = document.createElement('a');
        button.className = 'example-action publication-open publication-data';
        button.href = `link/${link.slug}/`;
        button.innerHTML = `${ICON}<span>Data &amp; resources</span>`;
        actions.append(button);
        const missing = actions.querySelector('.publication-no-link');
        if (missing) missing.hidden = true;
      });
    })
    .catch(() => {});
})();
