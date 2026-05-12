/**
 * theme.js
 * Handles dark/light mode toggle.
 * Persists preference in localStorage.
 */

(function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();

function toggleTheme() {
  const root    = document.documentElement;
  const current = root.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';

  root.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeBtn();
}

function updateThemeBtn() {
  const btn     = document.getElementById('themeBtn');
  if (!btn) return;
  const isDark  = document.documentElement.getAttribute('data-theme') === 'dark';
  btn.textContent = isDark ? '☀️' : '🌙';
  btn.title       = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
}

document.addEventListener('DOMContentLoaded', updateThemeBtn);