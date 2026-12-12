(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const key = 'block:theme';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function apply() {
    root.dataset.theme = choice || (media.matches ? 'dark' : 'light');
    const button = document.querySelector('.theme-toggle');
    if (button) button.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  }
  apply();
  media.addEventListener('change', apply);
  window.addEventListener('storage', e => {
    if (e.key === key) { choice = e.newValue; apply(); }
  });
  window.addEventListener('pageshow', () => {
    try { choice = localStorage.getItem(key); } catch {}
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.createElement('button');
    button.className = 'theme-toggle';
    button.type = 'button';
    button.title = root.lang === 'en' ? 'Dark mode' : '深色模式';
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => {
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch {}
      apply();
    });
    document.querySelector('header').append(button);
    apply();
  });
})();
