

export function setLang(mode) {
  document.documentElement.setAttribute('data-lang', mode);
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.langBtn === mode);
  });
}

export function toggleTheme() {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  document.getElementById('icon-sun').style.display = next === 'dark' ? 'block' : 'none';
  document.getElementById('icon-moon').style.display = next === 'dark' ? 'none' : 'block';
  const lbl = document.getElementById('theme-label');
  lbl.innerHTML = next === 'dark'
    ? '<span class="en">Day Mode</span><span class="zh">日间模式</span>'
    : '<span class="en">Night Mode</span><span class="zh">夜间模式</span>';
}

export function showSection(id, activeBtn) {
  document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
  document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
  activeBtn?.classList.add('active');
}

