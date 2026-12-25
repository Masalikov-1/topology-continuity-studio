import './brand-logo';
import './styles/landing.css';
import './landing-scene';

const themeButton = document.querySelector<HTMLButtonElement>(
  '#theme-toggle'
);

const themeMeta = document.querySelector<HTMLMetaElement>(
  'meta[name="theme-color"]'
);

const savedTheme = localStorage.getItem('topology-theme');
const systemPrefersDark = window.matchMedia(
  '(prefers-color-scheme: dark)'
).matches;

function applyTheme(dark: boolean) {
  document.body.classList.toggle('dark', dark);

  themeButton?.setAttribute('aria-checked', String(dark));

  themeMeta?.setAttribute(
    'content',
    dark ? '#080817' : '#f7f7fa'
  );
}

applyTheme(
  savedTheme === 'dark'
    ? true
    : savedTheme === 'light'
      ? false
      : systemPrefersDark
);

themeButton?.addEventListener('click', () => {
  const dark = !document.body.classList.contains('dark');

  localStorage.setItem('topology-theme', dark ? 'dark' : 'light');
  applyTheme(dark);
});
