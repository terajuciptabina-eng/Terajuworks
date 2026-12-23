(() => {
  const path = location.pathname.toLowerCase();
  if (path.endsWith('/account.html')) return;
  const header = document.querySelector('header');
  if (!header || header.querySelector('[data-teraju-account-link]')) return;
  fetch('https://auth.hellogomogie.com/auth/me', { credentials: 'include', cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data?.account || !['homeowner','contractor'].includes(String(data.account.role || '').toLowerCase())) return;
      const link = document.createElement('a');
      link.href = 'account.html';
      link.dataset.terajuAccountLink = '1';
      link.className = 'planner-nav-link';
      link.textContent = 'My Account';
      link.setAttribute('aria-label', 'Open account profile and subscription');
      const nav = header.querySelector('nav');
      if (nav) nav.appendChild(link);
      else {
        const inner = header.querySelector(':scope > div') || header;
        link.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;margin-left:12px;padding:10px 14px;border:1px solid rgba(148,163,184,.35);border-radius:12px;font-size:13px;font-weight:700;color:inherit;text-decoration:none';
        inner.appendChild(link);
      }
    }).catch(() => {});
})();