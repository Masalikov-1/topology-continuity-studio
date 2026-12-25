import './brand-logo';
import './styles/landing.css';
import './landing-scene';

const themeButton = document.querySelector<HTMLButtonElement>(
  '#theme-toggle'
);

themeButton?.addEventListener('click', () => {
  document.body.classList.toggle('dark');

  const dark = document.body.classList.contains('dark');
  themeButton.textContent = dark ? 'Light mode' : 'Dark mode';

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? '#080817' : '#f7f7fa');
});
