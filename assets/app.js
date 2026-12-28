(function () {
  // Theme persistence & toggle
  const root = document.documentElement;
  const saved = localStorage.getItem('verveops-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved || (prefersDark ? 'dark' : 'light');
  root.setAttribute('data-theme', initial);

  function updateThemeBtn() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.textContent = root.getAttribute('data-theme') === 'dark' ? 'Light' : 'Dark';
  }
  updateThemeBtn();

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('verveops-theme', next);
    updateThemeBtn();
    if (window.mermaid && window.__renderMermaid) window.__renderMermaid(next);
  });

  // Mobile sidebar drawer
  const sidebar = document.getElementById('sidebar');
  document.getElementById('menu-toggle')?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
  });

  // Copy buttons on code blocks
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.parentElement?.querySelector('code')?.textContent || '';
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      } catch {
        btn.textContent = 'Failed';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      }
    });
  });

  // Active TOC highlight on scroll
  const tocLinks = Array.from(document.querySelectorAll('.toc a'));
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          tocLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
        }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    tocLinks.forEach((a) => {
      const id = a.getAttribute('href')?.slice(1);
      const target = id && document.getElementById(id);
      if (target) observer.observe(target);
    });
  }

  // Client-side search modal
  const backdrop = document.getElementById('search-backdrop');
  const input = document.getElementById('search-input');
  const resultsEl = document.getElementById('search-results');
  let searchIndex = null;

  async function loadIndex() {
    if (searchIndex) return searchIndex;
    try {
      const base = document.body.dataset.base || './';
      const res = await fetch(`${base}search-index.json`);
      searchIndex = await res.json();
    } catch {
      searchIndex = [];
    }
    return searchIndex;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function renderResults(query) {
    const index = await loadIndex();
    const q = query.trim().toLowerCase();
    const matches = !q
      ? index.slice(0, 8)
      : index.filter((item) =>
          item.title.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q) ||
          item.snippet.toLowerCase().includes(q)
        ).slice(0, 12);

    if (matches.length === 0) {
      resultsEl.innerHTML = '<div class="search-empty">No matching documentation sections found.</div>';
      return;
    }
    const base = document.body.dataset.base || './';
    resultsEl.innerHTML = matches.map((m) => `
      <a class="search-item" href="${base}${escapeHtml(m.url)}">
        <div class="search-item-title">${escapeHtml(m.title)}</div>
        <div class="search-item-snippet">${escapeHtml(m.section)} · ${escapeHtml(m.snippet)}</div>
      </a>
    `).join('');
  }

  function openSearch() {
    backdrop?.classList.add('open');
    input?.focus();
    renderResults(input?.value || '');
  }
  function closeSearch() { backdrop?.classList.remove('open'); }

  document.getElementById('search-open')?.addEventListener('click', openSearch);
  backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) closeSearch(); });
  input?.addEventListener('input', (e) => renderResults(e.target.value));
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) { e.preventDefault(); openSearch(); }
    else if (e.key === 'Escape') { closeSearch(); sidebar?.classList.remove('open'); }
  });
})();
