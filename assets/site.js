(() => {
  const THEME_KEY = 'neon-stack-theme';

  const getStoredTheme = () => {
    try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; }
  };

  const resolveTheme = () => {
    const stored = getStoredTheme();
    if (stored === 'dark' || stored === 'light') return stored;
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  };

  const applyTheme = (theme) => {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    const btn = document.getElementById('theme-fab');
    if (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? '切换到白天模式' : '切换到夜晚模式');
      btn.title = t === 'dark' ? '白天模式' : '夜晚模式';
    }
  };

  const setTheme = (theme) => {
    applyTheme(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  };

  // Apply immediately (also re-apply if boot script already ran)
  applyTheme(resolveTheme());

  const mountThemeFab = () => {
    if (document.getElementById('theme-fab')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'theme-fab';
    btn.className = 'theme-fab';
    btn.innerHTML = '<span class="theme-ico-light" aria-hidden="true">☾</span><span class="theme-ico-dark" aria-hidden="true">☀</span>';
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(next);
    });
    document.body.appendChild(btn);
    applyTheme(resolveTheme());
  };

  const initNavDrawer = () => {
    const fab = document.getElementById('fab');
    const side = document.getElementById('side');
    if (!fab || !side) return;

    const mq = window.matchMedia('(max-width:1100px)');

    const title = side.querySelector('.t');
    if (title && !side.querySelector('.side-close')) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'side-close';
      closeBtn.setAttribute('aria-label', '关闭目录');
      closeBtn.textContent = '×';
      title.appendChild(closeBtn);

      const body = document.createElement('div');
      body.className = 'side-body';
      const move = [];
      for (const node of Array.from(side.childNodes)) {
        if (node === title) continue;
        move.push(node);
      }
      move.forEach((n) => body.appendChild(n));
      side.appendChild(body);
    }

    let scrim = document.querySelector('.nav-scrim');
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.className = 'nav-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      document.body.appendChild(scrim);
    }

    const setOpen = (open) => {
      side.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open && mq.matches);
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      scrim.setAttribute('aria-hidden', open ? 'false' : 'true');
    };

    const close = () => setOpen(false);
    const toggle = () => setOpen(!side.classList.contains('open'));

    fab.setAttribute('aria-controls', 'side');
    fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);
    scrim.addEventListener('click', close);
    side.querySelector('.side-close')?.addEventListener('click', close);

    side.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        if (mq.matches) close();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });

    const onMq = () => {
      if (!mq.matches) close();
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else mq.addListener(onMq);
  };


  const LANG_KEY = 'neon-stack-lang';

  const readStoredLang = () => {
    try {
      const s = localStorage.getItem(LANG_KEY);
      if (s === 'sw' || s === 'oc') return s;
    } catch (_) {}
    return null;
  };

  const writeStoredLang = (lang) => {
    try { localStorage.setItem(LANG_KEY, lang === 'sw' ? 'sw' : 'oc'); } catch (_) {}
  };

  /** Keep ?lang= on 初级/进阶/高级 links so level switches preserve OC/Swift. */
  const patchTutorialLevelLinks = (lang) => {
    const l = lang === 'sw' ? 'sw' : 'oc';
    document.querySelectorAll('a[href]').forEach((a) => {
      const raw = a.getAttribute('href');
      if (!raw || raw.startsWith('mailto:') || raw.startsWith('javascript:')) return;
      let u;
      try { u = new URL(raw, location.href); } catch (_) { return; }
      const file = (u.pathname.split('/').pop() || '');
      if (!/^tutorial-(beginner|intermediate|advanced)\.html$/.test(file)) return;
      const hash = u.hash || '';
      const pathOnly = raw.split('#')[0].split('?')[0];
      a.setAttribute('href', `${pathOnly}?lang=${l}${hash}`);
    });
  };

  const resolveLang = () => {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'sw' || q === 'oc') return q;
    if (location.hash === '#track-sw') return 'sw';
    if (location.hash === '#track-oc') return 'oc';
    return readStoredLang() || 'oc';
  };

  const initLangTabs = () => {
    const tabs = document.querySelector('.langtabs[data-switch]');
    if (!tabs) {
      // Still stamp tutorial links on pages without tabs (e.g. runtime notes)
      patchTutorialLevelLinks(resolveLang());
      return;
    }

    const mode = tabs.getAttribute('data-switch'); // "track" | "page"
    if (mode === 'page') {
      tabs.querySelectorAll('a').forEach((a) => {
        const href = a.getAttribute('href') || '';
        try {
          const u = new URL(href, location.href);
          if (u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
            a.classList.add('on');
          } else {
            a.classList.remove('on');
          }
        } catch (_) {}
      });
      patchTutorialLevelLinks(resolveLang());
      return;
    }

    const trackOc = document.getElementById('track-oc');
    const trackSw = document.getElementById('track-sw');
    if (!trackOc && !trackSw) {
      patchTutorialLevelLinks(resolveLang());
      return;
    }

    const apply = (lang, syncUrl) => {
      const l = lang === 'sw' ? 'sw' : 'oc';
      document.documentElement.setAttribute('data-lang', l);
      document.body.setAttribute('data-lang', l);
      writeStoredLang(l);
      patchTutorialLevelLinks(l);
      if (trackOc) {
        trackOc.classList.toggle('is-active', l === 'oc');
        trackOc.hidden = l !== 'oc';
      }
      if (trackSw) {
        trackSw.classList.toggle('is-active', l === 'sw');
        trackSw.hidden = l !== 'sw';
      }
      tabs.querySelectorAll('a').forEach((a) => {
        const target = a.getAttribute('data-lang') || (a.classList.contains('sw') ? 'sw' : 'oc');
        a.classList.toggle('on', target === l);
      });
      // CSS 已按 html[data-lang] 过滤目录；这里同步 hidden 供无 CSS 场景
      document.querySelectorAll('[data-lang-nav]').forEach((el) => {
        el.hidden = el.getAttribute('data-lang-nav') !== l;
      });
      if (syncUrl) {
        const url = new URL(location.href);
        url.searchParams.set('lang', l);
        url.hash = '';
        history.replaceState(null, '', url.pathname + url.search);
        window.scrollTo(0, 0);
      }
    };

    const initial = resolveLang();

    tabs.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = a.getAttribute('data-lang') || (a.classList.contains('sw') ? 'sw' : 'oc');
        apply(target, true);
      });
    });

    document.querySelectorAll('a[href^="?lang="]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const u = new URL(a.href, location.href);
        if (u.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '')) return;
        e.preventDefault();
        apply(u.searchParams.get('lang') === 'sw' ? 'sw' : 'oc', true);
      });
    });

    apply(initial, false);
    if (location.hash === '#track-oc' || location.hash === '#track-sw') {
      const url = new URL(location.href);
      url.searchParams.set('lang', initial);
      url.hash = '';
      history.replaceState(null, '', url.pathname + url.search);
    } else if (!new URLSearchParams(location.search).get('lang')) {
      // Reflect stored lang in URL without forcing scroll
      const url = new URL(location.href);
      url.searchParams.set('lang', initial);
      history.replaceState(null, '', url.pathname + url.search);
    }
  };

  const boot = () => {
    mountThemeFab();
    initNavDrawer();
    initLangTabs();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
