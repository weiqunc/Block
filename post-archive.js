function setupPostArchive({page, gallery, entries, albumVariants, isPlainClick}) {
  const switcher = page.querySelector('.post-view-switch');
  const buttons = [...switcher.querySelectorAll('[data-archive-view]')];
  const storageKey = 'block-post-archive';
  const groups = [...gallery.querySelectorAll('.post-year-group')];
  const years = groups.map(group => group.dataset.archiveYear).filter(Boolean);
  const types = [['', '全部'], ['article', '長文'], ['photo', '照片']];

  function storedState() {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  }

  const saved = storedState();
  let view = buttons.some(button => button.dataset.archiveView === saved.view) ? saved.view : 'timeline';
  let year = years.includes(saved.year) ? saved.year : '';
  let timelineType = types.some(([value]) => value === saved.type) ? saved.type : '';

  const filters = document.createElement('div');
  filters.className = 'post-filters';
  const yearGroup = filterGroup('archive-year', '年份', [['', '所有年份'], ...years.map(value => [value, value])]);
  const typeGroup = filterGroup('archive-type', '類型', types);
  const status = document.createElement('p');
  status.className = 'post-filter-status';
  status.setAttribute('role', 'status');
  const empty = document.createElement('p');
  empty.className = 'post-filter-empty';
  filters.append(yearGroup, typeGroup, status);
  switcher.parentElement.append(filters);
  gallery.before(empty);

  function filterGroup(name, caption, options) {
    const group = document.createElement('fieldset');
    group.className = 'post-filter-group';
    const heading = document.createElement('legend');
    heading.textContent = caption;
    const choices = document.createElement('div');
    choices.className = 'post-filter-options';
    for (const [value, text] of options) {
      const label = document.createElement('label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = name;
      radio.value = value;
      const chip = document.createElement('span');
      chip.textContent = text;
      label.append(radio, chip);
      choices.append(label);
    }
    group.append(heading, choices);
    return group;
  }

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

    const cover = row.querySelector('.cover-link');
    if (!cover) continue;
    const badge = document.createElement('span');
    badge.className = 'album-count';
    const video = post.photos.some(file => /\.(mp4|mov|webm)(?:[?#]|$)/i.test(file));
    badge.dataset.kind = video ? 'video' : 'images';
    badge.textContent = post.photos.length;
    badge.setAttribute('aria-hidden','true');
    cover.append(badge);
    cover.setAttribute('aria-label', cover.getAttribute('aria-label') + '，' + post.photos.length + ' 項' + (video?'，含影片':''));
    const secondPhoto = post.photos.find(src => src !== post.preview?.cover && albumVariants.images[src]?.length);
    if (!secondPhoto) continue;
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
      sessionStorage.setItem(storageKey, JSON.stringify({view, year, type: timelineType, returnPoint}));
    } catch {
      // The archive can still be used when storage is unavailable.
    }
  }
  function refresh() {
    const photosOnly = view === 'photos';
    const activeType = photosOnly ? 'photo' : timelineType;
    page.dataset.archiveView = view;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.archiveView === view)));
    const validYears = new Set(entries.filter(({post}) =>
      !activeType || (activeType === 'article' ? post?.article : post?.photos?.length)
    ).map(entry=>entry.year));
    if (year && !validYears.has(year)) year = '';
    for (const radio of yearGroup.querySelectorAll('input')) {
      radio.disabled = !!radio.value && !validYears.has(radio.value);
      radio.checked = radio.value === year;
    }
    typeGroup.disabled = photosOnly;
    for (const radio of typeGroup.querySelectorAll('input')) {
      radio.checked = radio.value === activeType;
      radio.parentElement.hidden = photosOnly && radio.value !== activeType;
    }

    let visible = 0;
    for (const {row, post, year: entryYear} of entries) {
      const postType = post?.article ? 'article' : (post?.photos?.length ? 'photo' : '');
      const matchesType = !activeType || postType === activeType;
      row.hidden = !matchesType || Boolean(year && year !== entryYear);
      if (!row.hidden) visible++;
    }
    for (const group of groups) group.hidden = !group.querySelector('.addtext:not([hidden])');
    const unit = activeType === 'photo' ? '組照片' : '篇';
    status.textContent = `${visible} ${unit}`;
    empty.hidden = visible > 0;
    const subject = types.find(([value]) => value === activeType)[1];
    empty.textContent = `沒有符合條件的${activeType ? subject : '貼文'}。`;
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    view = button.dataset.archiveView;
    refresh();
    save();
  }));
  yearGroup.addEventListener('change', event => {
    year = event.target.value;
    refresh();
    save();
  });
  typeGroup.addEventListener('change', event => {
    timelineType = event.target.value;
    refresh();
    save();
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

  switcher.hidden = false;
  refresh();
  restoreArticlePosition();
  return () => entries.filter(({row, post}) => !row.hidden && post?.photos?.length).map(entry=>entry.post);
}
