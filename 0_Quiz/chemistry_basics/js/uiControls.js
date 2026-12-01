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

export function setActiveNav(id) {
  document.querySelectorAll('.nav-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.section === id);
  });
}

export function openMobileNav() {
  const sideBar = document.getElementById('side-bar');
  const backdrop = document.getElementById('side-backdrop');
  const toggleBtn = document.getElementById('mobile-nav-toggle');
  sideBar?.classList.add('open');
  backdrop?.classList.add('open');
  toggleBtn?.setAttribute('aria-expanded', 'true');
}

export function closeMobileNav() {
  const sideBar = document.getElementById('side-bar');
  const backdrop = document.getElementById('side-backdrop');
  const toggleBtn = document.getElementById('mobile-nav-toggle');
  sideBar?.classList.remove('open');
  backdrop?.classList.remove('open');
  toggleBtn?.setAttribute('aria-expanded', 'false');
}

export function showSection(id) {
  const target = document.getElementById(id);
  if (!target) return;
  setActiveNav(id);
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  closeMobileNav();
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeMobileNav();
}

export function initScrollSpy() {
  const sections = Array.from(document.querySelectorAll('.section'));
  if (!sections.length) return;

  let ticking = false;

  const updateActiveSection = () => {
    ticking = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    if (atBottom) {
      setActiveNav(sections[sections.length - 1].id);
      return;
    }

    let currentId = sections[0].id;
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= 160) {
        currentId = sec.id;
      }
    }
    setActiveNav(currentId);
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateActiveSection);
    }
  }, { passive: true });

  updateActiveSection();
}