import { getBundle, onBundleChange } from './bundle-store';
import { copy } from './dom';

const root = document.documentElement;
const toggle = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
if (toggle) {
  const label = () => { toggle.textContent = root.classList.contains('dark') ? 'Light theme' : 'Dark theme'; };
  toggle.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* Applies to this page only. */ }
    label();
  });
  label();
  toggle.hidden = false;
}

onBundleChange(() => {
  const count = document.querySelector('[data-bundle-count]');
  if (count) count.textContent = ` (${getBundle().length})`;
});

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-copy], [data-copy-from]');
  if (!button) return;
  const from = button.dataset.copyFrom;
  void copy(button, button.dataset.copy ?? (from ? document.getElementById(from)?.textContent : '') ?? '');
});
