// Apply theme before the stylesheets paint; no account or remote storage.
try {
  const savedTheme = localStorage.getItem('vitrine.theme');
  document.documentElement.dataset.theme = ['light', 'dark'].includes(savedTheme) ? savedTheme : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
} catch { document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', document.documentElement.dataset.theme === 'light' ? '#faf8f4' : '#0d0d10');
// Language preference is independent of appearance.
try {
  const language = localStorage.getItem('vitrine.language');
  const alternate = document.querySelector('[data-alternate]');
  if (language && language !== document.documentElement.lang && alternate) {
    location.replace(alternate.dataset.alternate + location.search + location.hash);
  }
} catch { /* Storage may be disabled. Navigation still works through locale URLs. */ }
