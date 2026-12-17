const one = (selector) => document.querySelector(selector);
const menu = one('.hamburger');
const nav = one('#main-nav');
const film = one('#film');
const video = one('#film video');
function setMenu(open) {
  nav.classList.toggle('visible', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  menu.querySelector('use').setAttribute('href', open ? '#x' : '#menu');
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('visible')));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('visible')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('.mast')) setMenu(false);
});
matchMedia('(min-width: 801px)').addEventListener('change', () => setMenu(false));
const links = Array.from(nav.querySelectorAll('a'));
function highlight() {
  const active =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3
      ? links.at(-1)
      : links.filter((link) => one(link.hash)?.getBoundingClientRect().top <= 135).at(-1) || links[0];
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('resize', highlight);
highlight();
for (const link of document.querySelectorAll('[data-film]')) {
  link.addEventListener('click', (event) => {
    if (!film.showModal || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    film.showModal();
    document.documentElement.classList.add('watching');
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    if (video.ended) video.currentTime = 0;
    video.play().catch(() => {
      /* Native controls remain available if playback is blocked. */
    });
  });
}
video.addEventListener('error', () => {
  one('.media-error').hidden = false;
});
film.querySelector('button').addEventListener('click', () => film.close());
film.addEventListener('click', (event) => {
  if (event.target !== film) return;
  const rect = film.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    film.close();
});
film.addEventListener('close', () => {
  video.pause();
  document.documentElement.classList.remove('watching');
});

// Each example operates on this page's sample data only.
for (const group of document.querySelectorAll('[data-switcher]')) {
  const tabs = [...group.querySelectorAll('[role=tab]')];
  function select(tab) {
    for (const item of tabs) {
      const active = item === tab;
      item.tabIndex = active ? 0 : -1;
      item.setAttribute('aria-selected', String(active));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowDown: index + 1,
        ArrowUp: index - 1,
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      select(target);
      target.focus();
    });
  });
}
const layout = matchMedia('(min-width: 901px)');
function setOrientation() {
  one('[data-switcher]').setAttribute('aria-orientation', layout.matches ? 'vertical' : 'horizontal');
}
layout.addEventListener('change', setOrientation);
setOrientation();
function showResult(choice) {
  const decided = choice !== null;
  const accepted = choice === 'yes';
  one('.minus').hidden = decided && accepted;
  one('.plus').hidden = decided && !accepted;
  one('.diff').classList.toggle('decided', decided);
  one('#edit-title').textContent = decided ? 'Current headline' : 'Change the homepage headline?';
  one('.decision').hidden = decided;
  one('.outcome').hidden = !decided;
  one('.outcome p').textContent = accepted
    ? 'Edit applied to the sample.'
    : 'Declined. Original headline kept.';
  one(decided ? '#reset-demo' : '[data-decision=yes]').focus({ preventScroll: true });
}
document
  .querySelectorAll('[data-decision]')
  .forEach((button) => button.addEventListener('click', () => showResult(button.dataset.decision)));
one('#reset-demo').addEventListener('click', () => showResult(null));
one('#note-query').addEventListener('input', (event) => {
  const query = event.target.value.toLowerCase().trim();
  let count = 0;
  for (const note of document.querySelectorAll('#note-list li')) {
    note.hidden = !note.textContent.toLowerCase().includes(query);
    if (!note.hidden) count++;
  }
  one('.empty').textContent = count ? '' : 'No matches. Try “launch”.';
});
function updateCounts() {
  const value = one('#draft').value;
  const words = value.match(/[\p{L}\p{M}\p{N}]+/gu)?.length || 0;
  const chars = [...value].length;
  one('#stats-panel output').textContent =
    words +
    (words === 1 ? ' word' : ' words') +
    ' · ' +
    chars +
    (chars === 1 ? ' character' : ' characters');
}
one('#draft').addEventListener('input', updateCounts);
updateCounts();

let timeout;
for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const code = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      one('#notice').textContent = 'Copied to clipboard';
      button.querySelector('use').setAttribute('href', '#check');
      setTimeout(() => button.querySelector('use').setAttribute('href', '#copy'), 1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      one('#notice').textContent = 'Text selected. Use Copy on your device.';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      one('#notice').textContent = '';
    }, 2600);
  });
}
