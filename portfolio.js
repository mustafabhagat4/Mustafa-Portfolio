const projectIndex = document.querySelector('.project-index');
const projectTabs = [...projectIndex.querySelectorAll('.project-tab')];
const projectPanels = projectTabs.map((tab) => document.getElementById(tab.hash.slice(1)));
const narrowLayout = window.matchMedia('(max-width: 760px)');
const navigationLinks = document.querySelectorAll('.site-nav a');
let activeProject = 0;

function setTabOrientation() {
  projectIndex.setAttribute('aria-orientation', narrowLayout.matches ? 'horizontal' : 'vertical');
}

function updateNavigation() {
  const locationHash = ['#filmpulse', '#film-pulse'].includes(window.location.hash) ? '#about' : window.location.hash;
  const hash = projectTabs.some((tab) => tab.hash === locationHash) ? '#work' : locationHash;
  for (const link of navigationLinks) {
    if (link.hash === hash) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function selectProject(index) {
  activeProject = index;
  for (const [position, tab] of projectTabs.entries()) {
    const selected = position === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    projectPanels[position].hidden = !selected;
  }
}

function activateProject(index) {
  selectProject(index);
  window.history.replaceState(null, '', projectTabs[index].hash);
  updateNavigation();
}

function readProjectFromLocation() {
  const index = projectTabs.findIndex((tab) => tab.hash === window.location.hash);
  selectProject(index === -1 ? activeProject : index);
  updateNavigation();
}

projectIndex.setAttribute('role', 'tablist');
setTabOrientation();
narrowLayout.addEventListener('change', setTabOrientation);

for (const [index, tab] of projectTabs.entries()) {
  const panel = projectPanels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;

  tab.addEventListener('click', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    activateProject(index);
  });

  tab.addEventListener('keydown', (event) => {
    const nextKey = narrowLayout.matches ? 'ArrowRight' : 'ArrowDown';
    const previousKey = narrowLayout.matches ? 'ArrowLeft' : 'ArrowUp';
    const last = projectTabs.length - 1;
    let nextIndex;

    switch (event.key) {
      case nextKey: nextIndex = index === last ? 0 : index + 1; break;
      case previousKey: nextIndex = index === 0 ? last : index - 1; break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = last; break;
      case ' ': nextIndex = index; break;
      default: return;
    }

    event.preventDefault();
    activateProject(nextIndex);
    projectTabs[nextIndex].focus();
  });
}

for (const link of document.querySelectorAll('[data-case-link]')) {
  link.addEventListener('click', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = projectTabs.findIndex((tab) => tab.hash === link.hash);
    if (index < 0) return;

    event.preventDefault();
    if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
    readProjectFromLocation();
    const panel = projectPanels[index];
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  });
}

window.addEventListener('hashchange', readProjectFromLocation);
readProjectFromLocation();

const emailAddress = document.getElementById('email-address');
const copyButton = document.querySelector('[data-copy-email]');
const copyStatus = document.querySelector('.copy-status');
let copyStatusTimeout;

copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  window.clearTimeout(copyStatusTimeout);
  try {
    await navigator.clipboard.writeText(emailAddress.textContent.trim());
    copyStatus.setAttribute('data-state','success');
    copyStatus.textContent = 'Email address copied.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(emailAddress);
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.setAttribute('data-state','notice');
    copyStatus.textContent = 'Email selected. Use your device’s Copy command.';
  }
  copyStatusTimeout = window.setTimeout(() => {
    copyStatus.textContent = '';
  }, 4500);
});

document.getElementById('year').textContent = String(new Date().getFullYear());


// Play a short press animation for controls that keep the visitor on this page.
const reducedInterfaceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const pressAnimations = new WeakMap();
const compactPress = window.matchMedia('(max-width: 700px), (pointer: coarse)');

document.addEventListener('click', (event) => {
  if (reducedInterfaceMotion.matches || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const control = event.target.closest(
    '.site-nav a, .hero-links a[href^="#"], .hero-project, .preview-steps button, ' +
    '[data-preview-playback], [data-copy-email], .siteiq-prompts button, .siteiq-source, .preview-links a[data-case-link]'
  );
  if (!control?.animate || control.disabled) return;

  pressAnimations.get(control)?.cancel();
  const compact = compactPress.matches;
  pressAnimations.set(control, control.animate(
    [
      { scale: '1', opacity: 1 },
      { scale: compact ? '.91' : '.96', opacity: compact ? .78 : 1, offset: .32 },
      { scale: '1', opacity: 1 }
    ],
    { duration: compact ? 290 : 230, easing: 'ease-out' }
  ));
});

