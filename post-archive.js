function setupPostArchive({page, gallery, entries, form, input, clear, albumVariants, isPlainClick, onChange}) {
  const switcher = page.querySelector('.post-view-switch');
  const buttons = [...switcher.querySelectorAll('[data-archive-view]')];
  const storageKey = 'block-post-archive';
  const groups = [...gallery.querySelectorAll('.post-year-group')];
  const yearSelect = document.createElement('select');
  yearSelect.setAttribute('aria-label', '篩選年份');
  yearSelect.add(new Option('所有年份', ''));
  form.insertBefore(yearSelect, clear);

  function storedState() {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  }

  const saved = storedState();
  let view = buttons.some(button => button.dataset.archiveView === saved.view) ? saved.view : 'timeline';
  input.value = typeof saved.query === 'string' ? saved.query : '';

  const years = groups.map(group => group.dataset.archiveYear).filter(Boolean);
  years.forEach(year => yearSelect.add(new Option(year, year)));
  yearSelect.value = years.includes(saved.year) ? saved.year : '';

  for (const entry of entries) {
    const {row, post} = entry;
    entry.year = row.closest('.post-year-group')?.dataset.archiveYear || '';
    if (!post || post.article) continue;
    const title = row.querySelector('.post-archive-card-title');
    const readLink = row.querySelector('.read-post');
    if (title && readLink) {
      const link = readLink.cloneNode(false);
      link.className = 'post-archive-title-link';
      link.textContent = title.textContent;
      title.replaceChildren(link);
    }

    const secondPhoto = post.photos.find(src => src !== post.preview?.cover && albumVariants.images[src]?.length);
    if (!secondPhoto) continue;
    const cover = row.querySelector('.cover-link');
    if (!cover) continue;
    const width = albumVariants.images[secondPhoto][0];
    const stem = secondPhoto.split('/').pop().replace(/\.[^.]+$/, '');
    const extra = document.createElement('img');
    extra.className = 'post-archive-extra-photo';
    extra.alt = '';
    extra.loading = 'lazy';
    extra.decoding = 'async';
    extra.src = `media/album/${stem}-${width}.webp`;
    extra.addEventListener('error', () => { extra.hidden = true; }, {once: true});
    cover.append(extra);
  }

  function save(returnPoint = null) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({view, year: yearSelect.value, query: input.value, returnPoint}));
    } catch {
      // The archive can still be used when storage is unavailable.
    }
  }
  function applyView() {
    page.dataset.archiveView = view;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.archiveView === view)));
  }
  applyView();
  switcher.hidden = false;

  buttons.forEach(button => button.addEventListener('click', () => {
    view = button.dataset.archiveView;
    applyView();
    save();
    onChange();
  }));
  yearSelect.addEventListener('change', () => {
    save();
    onChange();
  });

  const linkSelector = '.cover-link, .read-post, .post-archive-title-link';
  gallery.addEventListener('click', event => {
    const link = event.target.closest(linkSelector);
    const row = link?.closest('.post-archive-article');
    if (!row || !isPlainClick(event)) return;
    const post = entries.find(entry => entry.row === row)?.post;
    if (!post) return;
    const linkIndex = [...row.querySelectorAll(linkSelector)].indexOf(link);
    save({postId: post.id, linkIndex, offset: row.getBoundingClientRect().top});
  });

  function restoreArticlePosition() {
    const {returnPoint} = storedState();
    if (!returnPoint) return;
    save();
    if (location.hash !== '#POST') return;
    const row = entries.find(entry => entry.post?.id === returnPoint.postId)?.row;
    if (!row || !Number.isFinite(returnPoint.offset)) return;
    requestAnimationFrame(() => {
      if (location.hash !== '#POST' || !row.getClientRects().length) return;
      const links = [...row.querySelectorAll(linkSelector)];
      const focus = [links[returnPoint.linkIndex], ...links].find(link => link?.getClientRects().length);
      focus?.focus({preventScroll: true});
      window.scrollBy({top: row.getBoundingClientRect().top - returnPoint.offset, behavior: 'instant'});
    });
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreArticlePosition();
  });

  return {
    includesType: post => view !== 'photos' || Boolean(post && !post.article),
    includesYear: year => !yearSelect.value || yearSelect.value === year,
    emptyMessage: () => view === 'photos' ? '沒有符合的相簿。試著切換年份或關鍵字。' : '沒有符合的貼文。試著切換年份或關鍵字。',
    refresh() {
      for (const group of groups) group.hidden = !group.querySelector('.addtext:not([hidden])');
    },
    save,
    restoreArticlePosition
  };
}
