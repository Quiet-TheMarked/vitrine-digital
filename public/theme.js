(() => {
  const media = matchMedia('(prefers-color-scheme: light)');
  let explicit = false;
  try { explicit = ['light', 'dark'].includes(localStorage.getItem('vitrine.theme')); } catch {}
  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#faf8f4' : '#0d0d10');
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.textContent = theme === 'light' ? button.dataset.light : button.dataset.dark;
      button.setAttribute('aria-label', theme === 'light' ? button.dataset.toDark : button.dataset.toLight);
    });
  }
  apply(document.documentElement.dataset.theme || (media.matches ? 'light' : 'dark'));
  document.querySelectorAll('.theme-toggle').forEach(button => button.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    explicit = true;
    try { localStorage.setItem('vitrine.theme', theme); } catch {}
    apply(theme);
  }));
  media.addEventListener('change', event => { if (!explicit) apply(event.matches ? 'light' : 'dark'); });
  addEventListener('storage', event => {
    if (event.key !== 'vitrine.theme') return;
    explicit = ['light', 'dark'].includes(event.newValue);
    apply(explicit ? event.newValue : media.matches ? 'light' : 'dark');
  });
})();
