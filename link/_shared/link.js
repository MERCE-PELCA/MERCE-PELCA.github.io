/* PELCA — pages de ressources : bouton « Copy citation ». */
(() => {
  const copy = document.querySelector('.link-copy');
  const text = document.querySelector('.link-citation-text');
  const status = document.querySelector('.link-copy-status');
  if (!copy || !text || !status) return;

  const legacyCopy = value => {
    const field = document.createElement('textarea');
    field.value = value;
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

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const citation = text.textContent.trim();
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
})();
