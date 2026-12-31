(function () {
  'use strict';
  var allowedThemes = ['green', 'cyan', 'purple', 'red'];
  var savedTheme = '';
  try { savedTheme = localStorage.getItem('wanos-theme') || ''; } catch (err) { /* storage can be unavailable */ }
  if (savedTheme === 'amber') savedTheme = 'red';
  if (allowedThemes.indexOf(savedTheme) !== -1) document.body.setAttribute('data-theme', savedTheme);

  var pairs = [
    { button: document.getElementById('themeToggle'), panel: document.getElementById('themeMenu') },
    { button: document.getElementById('menuToggle'), panel: document.getElementById('utilityMenu') }
  ];
  function close(pair) {
    pair.panel.hidden = true;
    pair.button.setAttribute('aria-expanded', 'false');
  }
  pairs.forEach(function (pair) {
    pair.button.addEventListener('click', function () {
      var open = pair.panel.hidden;
      pairs.forEach(close);
      pair.panel.hidden = !open;
      pair.button.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (event) {
    pairs.forEach(function (pair) {
      if (!pair.panel.contains(event.target) && !pair.button.contains(event.target)) close(pair);
    });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    pairs.forEach(function (pair) {
      if (!pair.panel.hidden) { close(pair); pair.button.focus(); }
    });
  });
  var themeChoices = Array.prototype.slice.call(document.querySelectorAll('.theme-choice'));
  function syncTheme(theme, resetBackground) {
    if (allowedThemes.indexOf(theme) === -1) return;
    document.body.setAttribute('data-theme', theme);
    themeChoices.forEach(function (choice) {
      var active = choice.getAttribute('data-theme') === theme;
      choice.classList.toggle('is-active', active);
      choice.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    try { localStorage.setItem('wanos-theme', theme); } catch (err) { /* storage can be unavailable */ }
    window.dispatchEvent(new CustomEvent('wanos-theme-change', { detail: { theme: theme, resetBackground: Boolean(resetBackground) } }));
  }
  themeChoices.forEach(function (choice) {
    choice.addEventListener('click', function () { syncTheme(choice.getAttribute('data-theme'), true); });
  });
  syncTheme(document.body.getAttribute('data-theme') || 'green');

  var notice = document.querySelector('.menu-notice');
  document.querySelectorAll('.menu-item').forEach(function (item) {
    item.addEventListener('click', function () {
      if (item.dataset.feature === '设置') { openPreferences(); return; }
      notice.textContent = item.dataset.feature + '功能尚未开放';
      notice.hidden = false;
    });
  });

  var preferencesPanel = document.createElement('section');
  preferencesPanel.className = 'app-preferences';
  preferencesPanel.hidden = true;
  preferencesPanel.setAttribute('aria-label', '应用设置');
  var preferenceFields = [
    ['startup','开机自启动',true],
    ['tray','关闭时最小化到托盘',true],
    ['notifications','桌面通知',true],
    ['updates','自动检查更新',true],
    ['diagnostics','发送匿名诊断数据',false]
  ];
  var preferences = {};
  try { preferences = JSON.parse(localStorage.getItem('wanos.app-preferences.v1') || '{}') || {}; } catch (error) {}
  preferencesPanel.innerHTML = '<button class="app-preferences__back" type="button">‹ 返回菜单</button>' +
    preferenceFields.map(function(field) {
      var enabled = typeof preferences[field[0]] === 'boolean' ? preferences[field[0]] : field[2];
      return '<button class="app-preferences__row" type="button" role="switch" aria-checked="' + enabled + '" data-preference="' + field[0] + '"><span>' + field[1] + '</span><span class="app-preferences__switch" aria-hidden="true"></span></button>';
    }).join('') +
    '<footer class="app-preferences__footer">当前版本 <span>v2.6.1</span> · 设备配对 <span>未检测</span></footer>';
  var utility = document.getElementById('utilityMenu');
  utility.appendChild(preferencesPanel);
  function openPreferences() {
    Array.from(utility.children).forEach(function(child) { child.hidden = child !== preferencesPanel; });
    preferencesPanel.hidden = false;
    utility.classList.add('is-preferences');
    preferencesPanel.querySelector('button').focus();
  }
  preferencesPanel.querySelector('.app-preferences__back').addEventListener('click', function() {
    Array.from(utility.children).forEach(function(child) { child.hidden = child === preferencesPanel || child === notice; });
    utility.classList.remove('is-preferences');
    utility.querySelector('[data-feature="设置"]').focus();
  });
  preferencesPanel.addEventListener('click', function(event) {
    var button = event.target.closest('[data-preference]');
    if (!button) return;
    var enabled = button.getAttribute('aria-checked') !== 'true';
    button.setAttribute('aria-checked', String(enabled));
    preferences[button.dataset.preference] = enabled;
    try { localStorage.setItem('wanos.app-preferences.v1', JSON.stringify(preferences)); } catch (error) {}
    window.dispatchEvent(new CustomEvent('wanos-app-preference-change', { detail: { key: button.dataset.preference, enabled: enabled } }));
  });
})();
