document.addEventListener("DOMContentLoaded", function () {
  const modal = document.getElementById("postModal");
  const modalSlider = document.getElementById("modalSlider");
  const slideStage = document.getElementById("slideStage");
  const indicators = document.getElementById("modalIndicators");
  const originalSlideLink = document.getElementById("originalSlideLink");
  const modalTitle = document.getElementById("modalTitle");
  const modalContent = document.getElementById("modalContent");
  const closeBtn = document.querySelector(".modal .close");

  const pages = [...document.querySelectorAll('.page')];
  const collections = {...blockCollections, POST: blockCollections.POST.filter(post => !post.article)};
  const posts = collections.POST;
  let visibleAlbums = () => posts;
  let storyFromProject = false;
  function modalCollection(pageId, postId, story) {
    const full = collections[pageId] || [];
    const selected = full.find(post=>post.id===postId);
    if (!selected) return [];
    if (story) return [selected];
    const visible = pageId === 'POST' ? visibleAlbums() : full.filter(p=>p.preview);
    return visible.includes(selected) ? visible : [selected];
  }
  const albumVariants = typeof blockAlbumVariants === 'undefined' ? {images: {}, videos: []} : blockAlbumVariants;
  const albumPath = 'media/album/';
  const mediaSources = new WeakMap();
  const navLinks = [...document.querySelectorAll('nav a[data-page]')];
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('siteNav');
  const prevBtn = document.getElementById('prevPostBtn');
  const nextBtn = document.getElementById('nextPostBtn');
  const prevSlideBtn = modalSlider.querySelector('.prev');
  const nextSlideBtn = modalSlider.querySelector('.next');
  const modalBox = document.getElementById('modalContentBox');
  const postTextArea = modal.querySelector('.post-text-area');
  const locationContainer = document.getElementById('modalLocationContainer');
  const background = document.querySelectorAll('header, footer, #mainContent, .skip-link');
  const mobileLayout = window.matchMedia('(max-width: 760px)');
  pages.forEach(page => { page.querySelector('.page-content').tabIndex = -1; });
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault(); document.querySelector('.page.active .page-content').focus();
  });
  const slideCount = document.getElementById('slideCount');
  let currentPageData = posts;
  let currentPageId = 'HOME';
  let lastHandledHash = null;
  let canReturnToList = false;
  let currentPostIdx = 0;
  let current = 0;
  let slides = [];
  let slideUnit = '張';
  let returnFocus = null;
  let returnScroll = {left: 0, top: 0};
  let touchStart = null;
  let lastFocusedElement = document.activeElement;
  let mediaWaitTimer = null;
  let mediaWaitTarget = null;
  let mediaWaitGeneration = 0;
  function stopMediaWait() {
    ++mediaWaitGeneration;
    clearTimeout(mediaWaitTimer);
    mediaWaitTimer = null;
    mediaWaitTarget = null;
  }
  const mediaStatus = document.createElement('div');
  mediaStatus.className = 'media-status';
  mediaStatus.setAttribute('role', 'status');
  const mediaMessage = document.createElement('span');
  const retryMedia = document.createElement('button');
  retryMedia.type = 'button';
  retryMedia.textContent = '重試載入';
  mediaStatus.append(mediaMessage, retryMedia);
  modalSlider.append(mediaStatus);
  retryMedia.addEventListener('click', () => {
    const active = slides[current];
    if (!active || modal.hidden) return;
    stopMediaWait();
    delete active.dataset.failed;
    delete active.dataset.slow;
    mediaSources.get(active).index = 0;
    clearMediaSource(active);
    setMediaSource(active);
    if (active.tagName === 'VIDEO') active.play().catch(() => {});
    updateMediaStatus();
  });
  function updateMediaStatus() {
    if (modal.hidden) {
      stopMediaWait();
      mediaStatus.hidden = true;
      return;
    }
    const active = slides[current];
    const failed = active?.dataset.failed === 'true';
    const ready = !active || (active.tagName === 'VIDEO' ? active.readyState >= 2 : active.complete && active.naturalWidth > 0);
    if (ready || failed) stopMediaWait();
    else if (mediaWaitTarget !== active) {
      stopMediaWait();
      mediaWaitTarget = active;
      const generation = mediaWaitGeneration;
      mediaWaitTimer = setTimeout(() => {
        if (generation === mediaWaitGeneration && !modal.hidden && slides[current] === active) {
          active.dataset.slow = 'true';
          updateMediaStatus();
        }
      }, 30000);
    }
    const slow = active?.dataset.slow === 'true';
    mediaStatus.hidden = !failed && ready;
    mediaMessage.textContent = failed ? '媒體暫時無法載入。請確認連線或重試。' : slow ? '載入較久，可繼續等待或重試。' : '載入中…';
    if (!failed && !slow && document.activeElement === retryMedia) closeBtn.focus({preventScroll: true});
    retryMedia.hidden = !failed && !slow;
  }
  const shareButton = document.getElementById('copyPostLink');
  const shareStatus = document.getElementById('shareStatus');
  const shareFallback = document.getElementById('shareFallback');
  let shareGeneration = 0;
  function resetShare() {
    ++shareGeneration;
    shareButton.disabled = false;
    shareStatus.textContent = '';
    if (!modal.hidden && document.activeElement === shareFallback) shareButton.focus({preventScroll: true});
    shareFallback.hidden = true;
    shareFallback.value = '';
  }

  function writeHash(hash, mode = 'replace') {
    const state = {page: currentPageId, storyFromProject, blockModal: canReturnToList && hash.includes('/')};
    if (state.blockModal) state.listPosition = {...returnScroll};
    if (location.hash !== hash) history[mode === 'push' ? 'pushState' : 'replaceState'](state, '', hash);
    lastHandledHash = location.hash;
  }
  function postHash() {
    return `#${storyFromProject ? "POST" : currentPageId}/${currentPageData[currentPostIdx].id}/${current + 1}`;
  }

  function setMenu(open, restoreFocus = false) {
    open = open && mobileLayout.matches;
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '關閉導覽' : '開啟導覽');
    if (open) navLinks[0]?.focus();
    else if (restoreFocus) menu.focus();
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (nav.classList.contains('open') && !nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    lastFocusedElement = event.target;
    if (nav.classList.contains('open') && !event.target.closest('header')) setMenu(false);
  });
  mobileLayout.addEventListener('change', () => {
    if (!mobileLayout.matches) setMenu(false);
    else if (!nav.classList.contains('open') && (nav.contains(document.activeElement) || (document.activeElement === document.body && nav.contains(lastFocusedElement)))) menu.focus();
  });

  function showPage(requestedPage, historyMode = 'none', {focusContent = false} = {}) {
    const target = pages.find(page => page.id === requestedPage) || pages[0];
    if (!modal.hidden) closeModal(false);
    pages.forEach(page => {
      const active = page === target;
      page.classList.toggle('active', active);
      page.hidden = !active;
    });
    navLinks.forEach(link => {
      const active = link.dataset.page === target.id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    currentPageId = target.id;
    document.title = `${target.id === 'HOME' ? 'Wei-Chun Chen' : target.id.replace('_', ' ')} | Block`;
    currentPageData = collections[target.id] || posts;
    setMenu(false);
    if (historyMode !== 'none') writeHash(`#${target.id}`, historyMode);
    if (focusContent) {
      const heading = target.querySelector('h1') || target.querySelector('.page-content');
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }
    if (historyMode === 'push' || focusContent) window.scrollTo({top: 0, behavior: 'instant'});
  }
  function isPlainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }
  navLinks.forEach(link => link.addEventListener('click', event => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    showPage(link.dataset.page, 'push', {focusContent: true});
  }));
  function navigateLocation({focusContent = true} = {}) {
    if (location.hash === lastHandledHash) return;
    const [pageId, postId, slideNumber] = location.hash.slice(1).split('/');
    const story = pageId === 'POST' && postId && history.state?.storyFromProject === true;
    const target = pages.find(page => page.id === (story ? 'SIDE_PROJECT' : pageId)) || pages[0];
    const returningToList = !postId && target.id === currentPageId && lastHandledHash?.includes('/');
    const data = modalCollection(pageId, postId, story);
    const index = data.findIndex(post => post.id === postId);
    const openingPost = index >= 0;
    showPage(target.id, 'none', {focusContent: focusContent && !returningToList && !openingPost});
    canReturnToList = openingPost && history.state?.blockModal === true && history.state.page === target.id;
    const listPosition = canReturnToList ? history.state.listPosition : null;
    storyFromProject = !!story;
    if (openingPost) {
      currentPageData = data;
      openPost(index, {historyMode: 'none', slideIndex: (Number(slideNumber) || 1) - 1, listPosition});
      writeHash(postHash());
    } else {
      writeHash(`#${target.id}`);
    }
    if (returningToList) {
      const position = {...returnScroll};
      const focus = returnFocus;
      requestAnimationFrame(() => {
        if (location.hash !== `#${target.id}` || !modal.hidden) return;
        if (focus?.isConnected && focus.getClientRects().length) focus.focus({preventScroll: true});
        window.scrollTo({...position, behavior: 'instant'});
      });
    }
    lastHandledHash = location.hash;
  }
  // Connect static gallery cards to the existing post routes.
  for (const [pageId, data] of Object.entries(blockCollections)) {
    const page = document.getElementById(pageId);
    const gallery = page.querySelector('.gallery');
    const entries = [...gallery.querySelectorAll('.addtext')].map(row => {
      const img = row.querySelector('.cover-img');
      const post = img?.dataset.postId
        ? data.find(post => post.id === img.dataset.postId)
        : data[Number(img?.dataset.index)];
      if (!post) return {row};
      img.dataset.postId = post.id;
      if (post.article || row.querySelector('.cover-link')) return {row, post};
      const readLink = document.createElement('a');
      readLink.className = 'read-post';
      readLink.href = `#${pageId}/${post.id}/1`;
      readLink.textContent = '閱讀全文';
      readLink.setAttribute('aria-haspopup', 'dialog');
      const coverLink = readLink.cloneNode(false);
      coverLink.className = 'cover-link';
      const summary = row.querySelector('.post-archive-card-title, .helloword');
      coverLink.setAttribute('aria-label', `查看貼文：${summary.textContent.trim().slice(0, 45)}`);
      const cover = img.closest('picture') || img;
      cover.before(coverLink);
      coverLink.append(cover);
      row.querySelector('.blocktext').append(readLink);
      return {row, post};
    });
    gallery.addEventListener('click', event => {
      const link = event.target.closest('.cover-link, .read-post, .post-archive-title-link, .project-detail');
      if (!link || !isPlainClick(event)) return;
      const [targetPage, postId, slide] = link.hash.slice(1).split('/');
      const story = pageId === 'SIDE_PROJECT' && targetPage === 'POST' && link.matches('.project-detail');
      if (targetPage !== pageId && !story) return;
      const data = modalCollection(targetPage, postId, story);
      const index = data.findIndex(post => post.id === postId);
      if (index === -1) return;
      event.preventDefault();
      currentPageData = data;
      storyFromProject = story;
      openPost(index, {trigger: link, slideIndex: (Number(slide) || 1) - 1});
    });
    gallery.addEventListener('keydown', event => {
      const link = event.target.closest('.cover-link');
      if (!link || event.key !== ' ') return;
      event.preventDefault();
      link.click();
    });
    if (pageId === 'POST' && typeof setupPostArchive === 'function') {
      visibleAlbums = setupPostArchive({page, gallery, entries, albumVariants, isPlainClick});
    }
  }

  shareButton.addEventListener('click', async () => {
    if (modal.hidden) return;
    const value = location.href;
    const generation = ++shareGeneration;
    shareButton.disabled = true;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      if (generation !== shareGeneration || value !== location.href) return;
      shareStatus.textContent = '連結已複製';
      shareFallback.hidden = true;
    } catch {
      if (generation !== shareGeneration || value !== location.href) return;
      shareStatus.textContent = '請選取下方連結並複製';
      shareFallback.hidden = false;
      shareFallback.value = value;
      shareFallback.focus(); shareFallback.select();
    } finally { if (generation === shareGeneration) shareButton.disabled = false; }
  });

  function sourcesFor(original, isVideo) {
    const file = original.split('/').pop();
    if (isVideo) {
      const sources = [original, file];
      if (albumVariants.videos.includes(file)) sources.unshift(albumPath + file);
      return [...new Set(sources)].map(src => ({src}));
    }
    const widths = albumVariants.images[original];
    if (!widths?.length) return [{src: original}];
    const getPath = width => `${albumPath}${file.replace(/\.[^.]+$/, '')}-${width}.webp`;
    return [
      {src: getPath(widths[0]), srcset: widths.map(width => `${getPath(width)} ${width}w`).join(', ')},
      {src: original}
    ];
  }
  function setMediaSource(media, priority = 'high') {
    const state = mediaSources.get(media);
    const source = state.sources[state.index];
    if (media.tagName === 'IMG') {
      media.fetchPriority = priority;
      if (source.srcset) {
        media.sizes = `${modalSlider.clientWidth}px`;
        media.srcset = source.srcset;
      } else {
        media.removeAttribute('srcset');
        media.removeAttribute('sizes');
      }
    }
    media.src = source.src;
  }
  function clearMediaSource(media) {
    if (media.tagName === 'VIDEO') {
      media.pause();
      media.removeAttribute('src');
      media.load();
    } else {
      media.removeAttribute('srcset');
      media.removeAttribute('src');
    }
  }
  function releaseMedia() {
    slides.forEach(slide => {
      if (slide.tagName === 'VIDEO' || !slide.complete) clearMediaSource(slide);
    });
  }
  const album = setupAlbum({modal, modalSlider, slideStage, changeSlide, sourcesFor});
  function closeModal(updateHistory = true) {
    if (modal.hidden) return;
    album.reset();
    modal.hidden = true;
    stopMediaWait();
    releaseMedia();
    slideStage.replaceChildren();
    indicators.replaceChildren();
    slides = [];
    resetShare();
    background.forEach(el => { el.inert = false; });
    const postId = currentPageData[currentPostIdx].id;
    const cover = document.querySelector(`#${currentPageId} .cover-link:has([data-post-id="${postId}"])`);
    const page = document.getElementById(currentPageId);
    const viewButton = page.querySelector('.post-view-switch [aria-pressed="true"]');
    const focus = [returnFocus, cover, viewButton, page.querySelector('.page-content')]
      .find(el => el && el !== document.body && el.getClientRects().length);
    focus?.focus({preventScroll: true});
    document.title = `${currentPageId.replace('_', ' ')} | Block`;
    if (updateHistory) {
      if (canReturnToList) { canReturnToList = false; history.back(); }
      else writeHash(`#${currentPageId}`);
    }
  }
  closeBtn.addEventListener('click', () => closeModal());
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  prevBtn.addEventListener('click', () => openPost(currentPostIdx - 1));
  nextBtn.addEventListener('click', () => openPost(currentPostIdx + 1));
  prevSlideBtn.addEventListener('click', () => changeSlide(current - 1));
  nextSlideBtn.addEventListener('click', () => changeSlide(current + 1));

  function changeSlide(index) {
    if (index === current || index < 0 || index >= slides.length) return;
    current = index;
    updateSlider();
    resetShare();
    writeHash(postHash());
  }
  function updateArrows(previous, next, hidePrevious, hideNext) {
    const focused = document.activeElement;
    previous.hidden = hidePrevious;
    next.hidden = hideNext;
    if (focused === previous && hidePrevious) (hideNext ? closeBtn : next).focus({preventScroll: true});
    if (focused === next && hideNext) (hidePrevious ? closeBtn : previous).focus({preventScroll: true});
  }
  function updateSlider() {
    const focused = document.activeElement;
    slides.forEach((el, i) => {
      const active = i === current;
      el.hidden = !active;
      if (active && !el.hasAttribute('src')) setMediaSource(el);
      if (el.tagName === 'VIDEO') {
        if (active) el.play().catch(() => {});
        else el.pause();
      }
    });
    const active = slides[current];
    originalSlideLink.hidden = !active;
    if (active) {
      const {original} = mediaSources.get(active);
      const video = active.tagName === 'VIDEO';
      originalSlideLink.href = video && location.protocol === 'file:' ? original.split('/').pop() : original;
      originalSlideLink.setAttribute('aria-label', video ? '在新頁籤開啟原始影片' : '在新頁籤開啟原圖');
    }
    Array.from(indicators.children).forEach((dot, i) => {
      dot.classList.toggle('active', i === current);
      dot.setAttribute('aria-pressed', String(i === current));
    });
    album.select(current);
    const activeDot = indicators.children[current];
    if (activeDot) {
      indicators.scrollLeft = activeDot.offsetLeft - (indicators.clientWidth - activeDot.offsetWidth) / 2;
      if ((slides.includes(focused) || focused === originalSlideLink) && focused.hidden) {
        activeDot.focus({preventScroll: true});
      }
    }
    updateArrows(prevSlideBtn, nextSlideBtn, current === 0, current >= slides.length - 1);
    slideCount.textContent = slides.length ? `${current + 1} / ${slides.length} ${slideUnit}` : '沒有圖片';
    updateMediaStatus();
    const following = slides[current + 1];
    if (following?.tagName === 'IMG' && !following.hasAttribute('src') && !navigator.connection?.saveData) {
      if (mediaSources.get(following).sources[0].srcset) setMediaSource(following, 'low');
    }
  }
  function renderPostText(target, text) {
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const match of text.matchAll(/https?:\/\/[^\s<>"'，。！？、（）「」]+/g)) {
      const value = match[0];
      let url;
      try {url = new URL(value);} catch {continue;}
      if (!['http:','https:'].includes(url.protocol)) continue;
      fragment.append(document.createTextNode(text.slice(cursor,match.index)));
      const link = document.createElement('a');
      link.href = url.href;link.textContent = value;link.target = '_blank';link.rel = 'noopener noreferrer';
      fragment.append(link);cursor = match.index + value.length;
    }
    fragment.append(document.createTextNode(text.slice(cursor)));
    target.replaceChildren(fragment);
  }
  function openPost(index, {historyMode = 'auto', slideIndex = 0, listPosition = null, trigger = null} = {}) {
    if (!Number.isInteger(index) || index < 0 || index >= currentPageData.length) return;
    if (!collections[currentPageId]) showPage('POST');
    const post = currentPageData[index];
    const wasOpen = !modal.hidden;
    if (!wasOpen) {
      returnFocus = trigger || document.activeElement;
      returnScroll = listPosition && Number.isFinite(listPosition.left) && Number.isFinite(listPosition.top)
        ? {left: listPosition.left, top: listPosition.top}
        : {left: window.scrollX, top: window.scrollY};
    }
    stopMediaWait();
    releaseMedia();
    currentPostIdx = index;
    current = Math.max(0, Math.min(post.photos.length - 1, Math.floor(slideIndex) || 0));
    resetShare();
    modalBox.classList.toggle('large', post.size === 'large');
    const postLabel = post.title.trim() || post.content.trim().split('\n')[0].slice(0, 70);
    document.title = `${postLabel} | Block`;
    modal.setAttribute('aria-label', postLabel ? `貼文詳情：${postLabel}` : '貼文詳情');
    modalTitle.textContent = post.title;
    modalTitle.hidden = !post.title.trim();
    renderPostText(modalContent, post.content);
    locationContainer.textContent = post.location || '';
    const dots = document.createDocumentFragment();
    const isVideo = post.photos.map(src => /\.(mp4|mov|webm|avi)(?:[?#]|$)/i.test(src));
    slideUnit = isVideo.every(Boolean) ? '部' : isVideo.some(Boolean) ? '項' : '張';
    slides = post.photos.map((src, i) => {
      const video = isVideo[i];
      const media = document.createElement(video ? 'video' : 'img');
      media.className = 'slide';
      const state = {original: src, sources: sourcesFor(src, video), index: 0};
      mediaSources.set(media, state);
      media.hidden = true;
      media.addEventListener(video ? 'loadeddata' : 'load', () => {
        delete media.dataset.failed;
        delete media.dataset.slow;
        updateMediaStatus();
      });
      media.addEventListener('error', () => {
        if (modal.hidden || !slideStage.contains(media)) return;
        if (media !== slides[current]) {
          clearMediaSource(media);
          return;
        }
        if (state.index + 1 < state.sources.length) {
          stopMediaWait();
          delete media.dataset.slow;
          state.index += 1;
          setMediaSource(media);
          if (video) media.play().catch(() => {});
          updateMediaStatus();
        } else { media.dataset.failed = 'true'; updateMediaStatus(); }
      });
      if (video) {
        media.controls = true;
        media.muted = true;
        media.playsInline = true;
        media.preload = 'none';
      } else {
        media.alt = `貼文圖片 ${i + 1} / ${post.photos.length}`;
        media.decoding = 'async';
      }
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'indicator-dot';
      dot.setAttribute('aria-label', `第 ${i + 1} ${slideUnit}`);
      dot.addEventListener('click', () => changeSlide(i));
      dots.append(dot);
      return media;
    });
    slideStage.replaceChildren(...slides);
    indicators.replaceChildren(dots);
    indicators.hidden = slides.length <= 1;
    album.setup(post.photos, isVideo);
    if (!slides.length) {
      const empty = document.createElement('p');
      empty.className = 'media-empty';
      empty.textContent = '這篇貼文沒有圖片';
      slideStage.append(empty);
    }
    modal.hidden = false;
    background.forEach(el => { el.inert = true; });
    updateArrows(prevBtn, nextBtn, index === 0, index === currentPageData.length - 1);
    modalBox.scrollTop = 0;
    postTextArea.scrollTop = 0;
    updateSlider();
    if (historyMode === 'auto') {
      if (!wasOpen) canReturnToList = true;
      writeHash(postHash(), wasOpen ? 'replace' : 'push');
    }
    if (!wasOpen || !modal.contains(document.activeElement) || !document.activeElement.getClientRects().length) {
      closeBtn.focus({preventScroll: true});
    }
  }
  document.querySelectorAll('picture img').forEach(img => {
    const recover = () => {
      const source = img.closest('picture')?.querySelector('source');
      if (source) { source.remove(); img.src = img.getAttribute('src'); }
    };
    img.addEventListener('error', recover);
    // An eager image can fail before DOMContentLoaded installs the listener.
    if (img.complete && img.naturalWidth === 0) recover();
  });
  const slideResize = new ResizeObserver(() => {
    const active = slides[current];
    if (active?.tagName === 'IMG' && active.srcset && modalSlider.clientWidth) {
      active.sizes = `${modalSlider.clientWidth}px`;
    }
  });
  slideResize.observe(modalSlider);
  // Keep the existing public entry point for links or future integrations.
  window.openPost = openPost;

  document.addEventListener('keydown', event => {
    if (modal.hidden) {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
      }
      return;
    }
    if (event.key === 'Escape') { event.preventDefault(); if (!album.back()) closeModal(); return; }
    if (event.key === 'Tab') {
      const focusable = [...modal.querySelectorAll('a[href], button, input, video[controls], [tabindex="0"]')]
        .filter(el => !el.disabled && !el.hidden && !el.closest('[inert]') && el.getClientRects().length > 0);
      const first = focusable[0], last = focusable.at(-1);
      if (!focusable.length) { event.preventDefault(); modal.focus(); }
      else if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
      return;
    }
    if (['VIDEO', 'INPUT', 'TEXTAREA'].includes(event.target.tagName) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target === postTextArea && ['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    if (album.gridOpen()) return;
    const actions = {
      ArrowLeft: () => changeSlide(current - 1),
      ArrowRight: () => changeSlide(current + 1),
      ArrowUp: () => { if (!album.expanded()) openPost(currentPostIdx - 1); },
      ArrowDown: () => { if (!album.expanded()) openPost(currentPostIdx + 1); }
    };
    if (actions[event.key]) { event.preventDefault(); actions[event.key](); }
  });
  slideStage.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    touchStart = event.touches.length === 1 && event.target.tagName !== 'VIDEO'
      ? {x: touch.clientX, y: touch.clientY, time: Date.now()} : null;
  }, {passive: true});
  slideStage.addEventListener('touchend', event => {
    if (!touchStart || modal.hidden) return;
    const touch = event.changedTouches[0];
    const dx = touchStart.x - touch.clientX;
    const dy = touchStart.y - touch.clientY;
    if (Date.now() - touchStart.time < 500 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      changeSlide(current + (dx > 0 ? 1 : -1));
    }
    touchStart = null;
  }, {passive: true});
  slideStage.addEventListener('touchcancel', () => { touchStart = null; }, {passive: true});

  window.addEventListener('popstate', navigateLocation);
  window.addEventListener('hashchange', navigateLocation);
  const copyEmail = document.getElementById('copyEmail');
  copyEmail.hidden = false;
  copyEmail.setAttribute('aria-live','polite');
  copyEmail.addEventListener('click', async () => {
    const email = document.querySelector('.contact-email a span:last-child');
    try {
      await navigator.clipboard.writeText(email.textContent);
      copyEmail.textContent = '已複製';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copyEmail.textContent = '請複製';
    }
    setTimeout(()=>{copyEmail.textContent = '複製';},2200);
  });
  const research = document.getElementById('RESEARCH');
  research.addEventListener('click', event => {
    const link = event.target.closest('a[href^="research/"]');
    if (!link || !isPlainClick(event)) return;
    const offset = link.getBoundingClientRect().top;
    try { sessionStorage.setItem('block:research-return', JSON.stringify({index:[...research.querySelectorAll('a')].indexOf(link),offset})); } catch {}
  });
  window.addEventListener('pageshow', () => {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem('block:research-return'));
      sessionStorage.removeItem('block:research-return');
    } catch { return; }
    if (!saved || location.hash!=='#RESEARCH') return;
    const link = research.querySelectorAll('a')[saved.index];
    if (link && Number.isFinite(saved.offset)) requestAnimationFrame(()=>{
      link.focus({preventScroll:true});
      window.scrollBy(0,link.getBoundingClientRect().top-saved.offset);
    });
  });
  navigateLocation({focusContent: false});
});
