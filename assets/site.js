(() => {
  const THEME_KEY = 'neon-stack-theme';
  const LANG_KEY = 'neon-stack-lang';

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
        if (node.nodeType === 1 && node.classList && node.classList.contains('side-toggle')) continue;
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

    side.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (a && mq.matches) close();
    });

    /* Desktop: left rail toggle + auto-collapse after 2s */
    let railBtn = side.querySelector('.side-toggle');
    if (!railBtn) {
      railBtn = document.createElement('button');
      railBtn.type = 'button';
      railBtn.className = 'side-toggle';
      side.insertBefore(railBtn, side.firstChild);
    }

    let autoTimer = 0;
    let userTouchedRail = false;

    const syncRailLabel = (collapsed) => {
      railBtn.textContent = collapsed ? '›' : '‹';
      railBtn.setAttribute('aria-label', collapsed ? '展开目录' : '收起目录');
      railBtn.title = collapsed ? '展开目录' : '收起目录';
      railBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    };

    const setDesktopCollapsed = (collapsed) => {
      if (mq.matches) return;
      side.classList.toggle('collapsed', collapsed);
      syncRailLabel(collapsed);
    };

    const clearAutoCollapse = () => {
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = 0;
      }
    };

    const scheduleAutoCollapse = () => {
      clearAutoCollapse();
      if (mq.matches || userTouchedRail) return;
      autoTimer = window.setTimeout(() => {
        autoTimer = 0;
        if (!mq.matches && !userTouchedRail) setDesktopCollapsed(true);
      }, 2000);
    };

    railBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (mq.matches) return;
      userTouchedRail = true;
      clearAutoCollapse();
      setDesktopCollapsed(!side.classList.contains('collapsed'));
    });

    /* Scroll down past threshold → auto-collapse desktop side rail */
    const SCROLL_COLLAPSE_Y = 160;
    let scrollTick = false;
    const onScrollCollapse = () => {
      scrollTick = false;
      if (mq.matches) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (y > SCROLL_COLLAPSE_Y && !side.classList.contains('collapsed')) {
        clearAutoCollapse();
        setDesktopCollapsed(true);
      }
    };
    window.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(onScrollCollapse);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (mq.matches) close();
      else setDesktopCollapsed(true);
    });

    const onMq = () => {
      if (mq.matches) {
        clearAutoCollapse();
        side.classList.remove('collapsed');
        close();
      } else {
        close();
        document.body.classList.remove('nav-open');
        setDesktopCollapsed(false);
        if (!userTouchedRail) scheduleAutoCollapse();
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else mq.addListener(onMq);

    if (!mq.matches) {
      setDesktopCollapsed(false);
      scheduleAutoCollapse();
      onScrollCollapse();
    } else {
      syncRailLabel(false);
    }
  };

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
    // 只扫可能指向教程页的链接，避免大页全量 a[href] + new URL
    const nodes = document.querySelectorAll(
      'a[href*="tutorial-beginner"],a[href*="tutorial-intermediate"],a[href*="tutorial-advanced"]'
    );
    nodes.forEach((a) => {
      const raw = a.getAttribute('href');
      if (!raw || raw.startsWith('mailto:') || raw.startsWith('javascript:')) return;
      const hashIdx = raw.indexOf('#');
      const hash = hashIdx >= 0 ? raw.slice(hashIdx) : '';
      const noHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
      const qIdx = noHash.indexOf('?');
      const pathOnly = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
      const file = (pathOnly.split('/').pop() || '');
      if (!/^tutorial-(beginner|intermediate|advanced)\.html$/.test(file)) return;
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
      const url = new URL(location.href);
      url.searchParams.set('lang', initial);
      history.replaceState(null, '', url.pathname + url.search);
    }
  };

  /** 空闲预取导航目标 + 悬停预取，让切页几乎秒开（同站 HTML） */
  const initPrefetch = () => {
    if (!window.fetch || location.protocol === 'file:') return;

    const seen = new Set([location.pathname]);

    const normalize = (href) => {
      try {
        const u = new URL(href, location.href);
        if (u.origin !== location.origin) return null;
        if (u.hash && u.pathname === location.pathname) return null;
        const path = u.pathname;
        if (!/\.html?$/i.test(path) && path.slice(-1) !== '/') return null;
        return path + u.search;
      } catch (_) {
        return null;
      }
    };

    const prefetch = (href) => {
      const key = normalize(href);
      if (!key || seen.has(key)) return;
      seen.add(key);

      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = key;
      link.as = 'document';
      document.head.appendChild(link);

      // 部分浏览器对 link prefetch 支持不稳时，用低优先级 fetch 预热缓存
      try {
        fetch(key, { priority: 'low', credentials: 'same-origin' }).catch(() => {});
      } catch (_) {}
    };

    const warmNav = () => {
      document.querySelectorAll(
        '.navrow a[href], .grid > a[href], .langtabs a[href], .hi a[href], .toc-jump a[href]'
      ).forEach((a) => prefetch(a.href));
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(warmNav, { timeout: 1800 });
    } else {
      setTimeout(warmNav, 600);
    }

    let hoverTimer = 0;
    document.addEventListener('pointerover', (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => prefetch(a.href), 40);
    }, { passive: true });

    // Chrome：中等急切度预取主导航
    try {
      if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
        const urls = [];
        document.querySelectorAll('.navrow a[href], .grid > a[href]').forEach((a) => {
          const key = normalize(a.href);
          if (key && urls.length < 6) urls.push(key);
        });
        if (urls.length) {
          const s = document.createElement('script');
          s.type = 'speculationrules';
          s.textContent = JSON.stringify({
            prefetch: [{ source: 'list', urls, eagerness: 'moderate' }]
          });
          document.head.appendChild(s);
        }
      }
    } catch (_) {}
  };

  /** Fill #side with h3 anchors when data-auto-toc is set on body or #side */
  const initAutoToc = () => {
    const side = document.getElementById('side');
    if (!side) return;
    const host = document.body.hasAttribute('data-auto-toc') || side.hasAttribute('data-auto-toc');
    if (!host) return;

    const title = side.querySelector('.t');
    const body = side.querySelector('.side-body') || side;
    // Keep home / chapter links already in side; append question list
    let list = body.querySelector('[data-toc-list]');
    if (!list) {
      list = document.createElement('div');
      list.setAttribute('data-toc-list', '');
      body.appendChild(list);
    }
    list.innerHTML = '';

    const scope = document.querySelector('main.prose, main.main, .qa-body') || document;
    const heads = scope.querySelectorAll('h3[id]');
    if (!heads.length) return;

    const g = document.createElement('div');
    g.className = 'g';
    g.textContent = '本章';
    list.appendChild(g);

    heads.forEach((h) => {
      const a = document.createElement('a');
      a.href = '#' + h.id;
      let label = (h.textContent || '').replace(/\s+/g, ' ').trim();
      if (label.length > 36) label = label.slice(0, 34) + '…';
      a.textContent = label;
      a.className = 'sub';
      list.appendChild(a);
    });

    if (title && !title.textContent.trim()) title.textContent = '目录';
  };

  /** Wrap leading Q1. / Q? / 一、 prefixes on question headings for red .q-prefix */
  const highlightQuestionPrefixes = () => {
    const re = /^(Q(?:\d+|\?)[.\s、．]*|[一二三四五六七八九十百千]+[、.．]\s*)/;
    document.querySelectorAll('main.prose h3[id], main.prose h4[id], .qa-body h3[id], .qa-body h4[id]').forEach((el) => {
      if (el.querySelector('.q-prefix')) return;
      const first = el.firstChild;
      if (!first || first.nodeType !== 3) return;
      const raw = first.nodeValue || '';
      const m = raw.match(re);
      if (!m) return;
      const span = document.createElement('span');
      span.className = 'q-prefix';
      span.textContent = m[1];
      first.nodeValue = raw.slice(m[1].length);
      el.insertBefore(span, first);
      el.classList.add('has-q-prefix');
    });
  };

  /** Wrap wide tables for mobile scroll */
  const wrapTables = () => {
    document.querySelectorAll('main.prose > table, .qa-body > table, main.prose table').forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  };

  /** Back to top: show after scroll, jump instantly (no smooth animation) */
  const initBackToTop = () => {
    if (document.getElementById('top-fab')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'top-fab';
    btn.className = 'top-fab';
    btn.setAttribute('aria-label', '回到顶部');
    btn.title = '回到顶部';
    btn.textContent = '↑';
    btn.addEventListener('click', () => {
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      document.body.scrollTop = 0;
      root.scrollTop = 0;
      root.style.scrollBehavior = prev;
    });
    document.body.appendChild(btn);

    const THRESHOLD = 480;
    let ticking = false;
    const sync = () => {
      ticking = false;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      btn.classList.toggle('show', y > THRESHOLD);
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(sync);
      }
    }, { passive: true });
    sync();
  };

  /** Same-page hash links: jump without smooth scroll */
  const initInstantHashJump = () => {
    document.addEventListener('click', (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const el = document.getElementById(id.slice(1));
      if (!el) return;
      e.preventDefault();
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
      history.replaceState(null, '', id);
      root.style.scrollBehavior = prev;
    });
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  };

  const assetBase = () => {
    const s = document.querySelector('script[src*="site.js"]');
    if (!s) return 'assets/';
    return String(s.getAttribute('src') || '').replace(/site\.js[^/]*$/, '') || 'assets/';
  };

  const loadScript = (src) => new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') resolve();
      else existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(src)), { once: true });
      return;
    }
    const el = document.createElement('script');
    el.src = src;
    el.async = false;
    el.addEventListener('load', () => {
      el.dataset.loaded = '1';
      resolve();
    }, { once: true });
    el.addEventListener('error', () => reject(new Error(src)), { once: true });
    document.head.appendChild(el);
  });

  let hljsReady = null;
  const ensureHljs = () => {
    if (window.hljs) return Promise.resolve(window.hljs);
    if (hljsReady) return hljsReady;
    const base = `${assetBase()}vendor/hljs/`;
    hljsReady = loadScript(`${base}highlight.min.js`)
      .then(() => Promise.all([
        loadScript(`${base}dart.min.js`),
        loadScript(`${base}bash.min.js`),
        loadScript(`${base}yaml.min.js`),
        loadScript(`${base}json.min.js`),
        loadScript(`${base}xml.min.js`),
        loadScript(`${base}swift.min.js`),
        loadScript(`${base}objectivec.min.js`),
      ]))
      .then(() => window.hljs);
    return hljsReady;
  };

  const LANG_LABEL = {
    dart: 'dart', bash: 'shell', shell: 'shell', yaml: 'yaml', yml: 'yaml',
    json: 'json', xml: 'xml', html: 'html', swift: 'swift', objectivec: 'objc',
    plaintext: 'text',
  };

  /** Guess fence language like Markdown ```dart / ```bash / ```yaml */
  const detectFenceLang = (text) => {
    const t = text.trim();
    if (!t) return 'plaintext';
    if (/^(name\s*:|dependencies\s*:|dev_dependencies\s*:|flutter\s*:)/m.test(t)
      || /pubspec\.ya?ml/i.test(t)
      || (/^\s{0,2}[a-zA-Z0-9_]+\s*:\s*/m.test(t) && !/[;{}]/.test(t) && t.split('\n').length >= 2
        && !/\b(class|import|void|Widget)\b/.test(t))) {
      return 'yaml';
    }
    if (/^[\s]*[{\[]/.test(t) && /"[^"]+"\s*:/.test(t)) return 'json';
    if (/^(flutter|dart|cd |ls |rm |mkdir |export |npm |yarn |pod |xcodebuild |git |curl |brew |chmod |sudo )/m.test(t)
      || /^\$\s+\S/m.test(t)
      || /^#!/.test(t)) {
      return 'bash';
    }
    if (/#import\b/.test(t) || /@(interface|implementation|protocol|property|end)\b/.test(t)
      || /\bNSObject\b/.test(t) || /\bNSString\b/.test(t)) {
      return 'objectivec';
    }
    if (/\bimport\s+SwiftUI\b/.test(t) || /\bguard\s+let\b/.test(t)
      || /\bvar\s+body:\s*some\s+View\b/.test(t) || /\b(struct|enum|actor)\s+\w+/.test(t)
      && /\b(func|let|var)\b/.test(t) && !/\bWidget\b/.test(t)) {
      return 'swift';
    }
    if (/\b(import |export |class |mixin |extension |typedef |Future|Widget|BuildContext|@override|StatelessWidget|StatefulWidget)\b/.test(t)
      || /\b(void|final|const|var|late)\s+\w+/.test(t)) {
      return 'dart';
    }
    if (/\b(Widget|setState|BuildContext|Navigator|MaterialApp)\b/.test(t)) return 'dart';
    return 'plaintext';
  };

  const resolveLangFromPre = (pre, text) => {
    const declared = (pre.getAttribute('data-lang')
      || pre.className.match(/language-([\w+-]+)/)?.[1]
      || pre.querySelector('code')?.className.match(/language-([\w+-]+)/)?.[1]
      || '').toLowerCase();
    if (declared === 'shell' || declared === 'sh' || declared === 'zsh') return 'bash';
    if (declared === 'yml') return 'yaml';
    if (declared === 'objc' || declared === 'objective-c') return 'objectivec';
    if (declared && LANG_LABEL[declared]) return declared;
    return detectFenceLang(text);
  };

  /** Markdown-style fences: <pre><code class="language-…"> + highlight.js */
  const highlightPlainPres = async () => {
    const nodes = [...document.querySelectorAll('main pre, .block pre, .kp pre, .wrap pre')];
    const targets = nodes.filter((pre) => {
      if (!(pre instanceof HTMLElement)) return false;
      if (pre.closest('.diagram')) return false;
      if (pre.querySelector('.hljs-keyword, [class*="hljs-"]')) return false;
      /* already processed */
      if (pre.dataset.hljs === '1') return false;
      return true;
    });
    if (!targets.length) return;

    let hljs;
    try {
      hljs = await ensureHljs();
    } catch (_) {
      return;
    }
    if (!hljs) return;

    targets.forEach((pre) => {
      const raw = pre.textContent || '';
      if (!raw.trim()) return;
      const lang = resolveLangFromPre(pre, raw);

      let code = pre.querySelector('code');
      if (!code) {
        code = document.createElement('code');
        code.textContent = raw;
        pre.textContent = '';
        pre.appendChild(code);
      } else if (!code.querySelector('[class*="hljs-"]')) {
        code.textContent = code.textContent || raw;
      }

      code.classList.remove(...[...code.classList].filter((c) => c.startsWith('language-')));
      code.classList.add(`language-${lang}`);
      pre.classList.add('hljs');
      pre.dataset.lang = lang;
      pre.dataset.hljs = '1';

      try {
        hljs.highlightElement(code);
      } catch (_) {
        /* keep plaintext */
      }
    });
  };

  const ICON_COPY = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  /** Code blocks: wrap pre + language label + copy icon (Markdown fence chrome) */
  const initCodeCopy = () => {
    const nodes = document.querySelectorAll('main pre, .block pre, .kp pre, .wrap pre');
    nodes.forEach((pre) => {
      if (!(pre instanceof HTMLElement)) return;
      if (pre.closest('.diagram')) return;
      if (pre.closest('.code-block')) return;
      /* prefer textContent: some hljs trees report empty innerText in Chromium */
      const text = (pre.textContent || pre.innerText || '').trim();
      if (!text) return;

      const wrap = document.createElement('div');
      wrap.className = 'code-block';
      const lang = pre.dataset.lang || resolveLangFromPre(pre, text);
      pre.dataset.lang = lang;
      const label = LANG_LABEL[lang] || lang;
      if (label && label !== 'text') wrap.dataset.lang = label;
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.innerHTML = ICON_COPY;
      btn.setAttribute('aria-label', '复制代码');
      btn.title = '复制代码';
      btn.addEventListener('click', async () => {
        const ok = await copyText(pre.textContent || pre.innerText || '');
        if (!ok) return;
        btn.innerHTML = ICON_CHECK;
        btn.classList.add('copied');
        btn.setAttribute('aria-label', '已复制');
        btn.title = '已复制';
        window.setTimeout(() => {
          btn.innerHTML = ICON_COPY;
          btn.classList.remove('copied');
          btn.setAttribute('aria-label', '复制代码');
          btn.title = '复制代码';
        }, 1500);
      });
      wrap.appendChild(btn);
    });
  };

  const boot = async () => {
    mountThemeFab();
    initNavDrawer();
    initLangTabs();
    initAutoToc();
    highlightQuestionPrefixes();
    wrapTables();
    await highlightPlainPres();
    initCodeCopy();
    initBackToTop();
    initInstantHashJump();
    initPrefetch();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
