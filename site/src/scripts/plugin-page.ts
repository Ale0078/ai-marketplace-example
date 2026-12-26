import { getBundle, onBundleChange, toggleInBundle } from './bundle-store';

const button = document.querySelector<HTMLButtonElement>('[data-bundle-toggle]');
const name = button?.dataset.bundleToggle;
if (button && name) {
  button.addEventListener('click', () => toggleInBundle(name));
  onBundleChange(() => {
    button.textContent = getBundle().includes(name) ? 'Remove from bundle' : 'Add to bundle';
  });
  button.hidden = false;
}

/** A search card links to one component. Open it, because a closed one hides its text. */
function openTarget() {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!(target instanceof HTMLDetailsElement)) return;
  target.open = true;
  target.scrollIntoView();
}
addEventListener('hashchange', openTarget);
openTarget();
