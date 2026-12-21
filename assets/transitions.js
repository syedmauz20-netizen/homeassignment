// Page transitions. Loaded in <head> so it runs before the new page is first painted.
// A folder that leads to (or from) a page grows into that page's header; other links slide the new page in.
// Browsers without cross-page view transitions just navigate normally.
if (localStorage.getItem('motion') === 'on') document.documentElement.classList.add('motion');

const fileOf = url => new URL(url).pathname.split('/').pop() || 'index.html';
const folderFor = file => [...document.querySelectorAll('[data-folder]')].find(el => el.dataset.folder === file);

addEventListener('pageswap', e => {
  if (!e.viewTransition || !e.activation?.entry?.url) return;
  const key = [fileOf(e.activation.entry.url), fileOf(location.href)].find(folderFor);
  if (!key) return;
  folderFor(key).style.viewTransitionName = 'folder';
  sessionStorage.setItem('folder', key);
});

addEventListener('pagereveal', e => {
  document.querySelectorAll('[data-folder]').forEach(el => el.style.viewTransitionName = '');
  const key = sessionStorage.getItem('folder');
  sessionStorage.removeItem('folder');
  const el = key && folderFor(key);
  if (!e.viewTransition || !el) return;
  el.style.viewTransitionName = 'folder';
  e.viewTransition.types?.add('open');
  e.viewTransition.finished.finally(() => el.style.viewTransitionName = '');
});
