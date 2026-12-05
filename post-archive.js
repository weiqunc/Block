function setupPostArchive({page, gallery, entries, form, input, clear, albumVariants, isPlainClick, onChange}) {
  const heading = page.querySelector('.post-archive-heading');
  const buttons = [...heading.querySelectorAll('[data-archive-view]')];
  const storageKey = 'block-post-archive';
  const years = new Map();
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

  for (const entry of entries) {
    const {row, post} = entry;
    const year = post?.preview?.date?.match(/^\d{4}(?=年)/)?.[0] || '';
    entry.year = year;
    if (!years.has(year)) {
      const section = document.createElement('section');
      section.className = 'post-year-group';
      const title = document.createElement('h2');
      title.className = 'post-year-heading';
      title.textContent = year || '日期未標記';
      const items = document.createElement('div');
      items.className = 'post-year-items';
      section.append(title, items);
      years.set(year, {section, items});
      if (year) yearSelect.add(new Option(year, year));
    }

    years.get(year).items.append(row);
    if (!post) continue;
    row.classList.add(post.article ? 'post-archive-article' : 'post-archive-album');
    const previewLines = post.preview?.lines.map(line => line.trim()).filter(Boolean) || [];
    const titleText = post.title || previewLines[0];
    const body = row.querySelector('.blocktext');
    const readLink = body.querySelector('.read-post');
    if (titleText && readLink) {
      const title = document.createElement('h3');
      title.className = 'post-archive-card-title';
      const link = readLink.cloneNode(false);
      link.className = 'post-archive-title-link';
      link.textContent = titleText;
      title.append(link);
      body.prepend(title);
    }

    const summary = previewLines.slice(1).join(' ');
    if (summary) {
      const excerpt = document.createElement('p');
      excerpt.className = 'post-archive-excerpt';
      excerpt.textContent = summary;
      body.querySelector('.helloword').after(excerpt);
    }
    if (post.article) continue;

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
  gallery.append(...[...years.values()].map(group => group.section));
  yearSelect.value = years.has(saved.year) ? saved.year : '';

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
  heading.hidden = false;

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
      for (const {section, items} of years.values()) section.hidden = !items.querySelector('.addtext:not([hidden])');
    },
    save,
    restoreArticlePosition
  };
}
