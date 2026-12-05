(() => {
  const article = document.querySelector('.article-body[data-article]');
  const resumeButtons = [...document.querySelectorAll('.article-resume')];
  const blocks = [...article.children];
  const key = `block:reading:${article.dataset.article}`;
  const readingInset = 76;
  let storage;
  let saved;
  let pendingSave;

  try {
    storage = localStorage;
    saved = JSON.parse(storage.getItem(key));
  } catch {
    saved = null;
  }

  const topOf = element => element.getBoundingClientRect().top + window.scrollY;

  const savedBlock = Number.isInteger(saved?.block) && blocks[saved.block];
  if (!location.hash && savedBlock && Number.isFinite(saved.fraction) && saved.fraction >= 0 && saved.fraction <= 1) {
    resumeButtons.forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        resumeButtons.forEach(button => { button.hidden = true; });
        savedBlock.tabIndex = -1;
        savedBlock.focus({preventScroll: true});
        window.scrollTo(0, topOf(savedBlock) + saved.fraction * savedBlock.offsetHeight - readingInset);
      });
    });
  }

  if (!storage) return;

  function rememberPosition() {
    pendingSave = undefined;
    const point = window.scrollY + readingInset;
    if (point < topOf(article) + 160) return;
    const index = blocks.findLastIndex(block => block.offsetHeight && topOf(block) <= point);
    if (index < 0) return;
    const block = blocks[index];
    const fraction = Math.min(1, (point - topOf(block)) / block.offsetHeight);
    try {
      storage.setItem(key, JSON.stringify({block: index, fraction}));
    } catch {
      storage = null;
    }
  }

  window.addEventListener('scroll', () => {
    if (!storage) return;
    window.clearTimeout(pendingSave);
    pendingSave = window.setTimeout(rememberPosition, 180);
  }, {passive: true});

  window.addEventListener('pagehide', () => {
    if (pendingSave === undefined) return;
    window.clearTimeout(pendingSave);
    rememberPosition();
  });
})();
