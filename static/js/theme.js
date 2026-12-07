(() => {
  'use strict';
  const root = document.documentElement;
  const modes = ['system', 'dark', 'light'];
  const key = 'a4-home-theme';
  let mode = 'system';
  try { mode = localStorage.getItem(key) || 'system'; } catch (_) {}
  function apply(value, save) {
    mode = modes.includes(value) ? value : 'system';
    if (mode === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
    document.querySelectorAll('[data-theme-mode]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.themeMode === mode)));
    if (save) { try { localStorage.setItem(key, mode); } catch (_) {} }
  }
  apply(mode, false);
  document.addEventListener('DOMContentLoaded', () => {
    apply(mode, false);
    document.querySelectorAll('.theme').forEach(group => { group.hidden = false; });
    document.querySelectorAll('[data-theme-mode]').forEach(button =>
      button.addEventListener('click', () => apply(button.dataset.themeMode, true)));
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue, false);
  });
})();
