(function () {
  const SUPPORTED = [
    { code: 'en', label: 'English' },
    { code: 'zh-Hans', label: '简体中文' },
    { code: 'zh-Hant', label: '繁體中文' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'de', label: 'Deutsch' },
    { code: 'fr', label: 'Français' },
    { code: 'es', label: 'Español' },
    { code: 'it', label: 'Italiano' },
    { code: 'nl', label: 'Nederlands' },
    { code: 'pt-BR', label: 'Português (BR)' }
  ];

  function normalizeLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (s === 'zh-hans' || s === 'zh-cn' || s === 'zh-sg' || s === 'zh') return 'zh-Hans';
    if (s === 'zh-hant' || s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo') return 'zh-Hant';
    if (s.startsWith('pt')) return 'pt-BR';
    for (const item of SUPPORTED) {
      if (s === item.code.toLowerCase() || s.startsWith(item.code.toLowerCase() + '-')) {
        return item.code;
      }
    }
    return null;
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeLang(params.get('lang'));
    if (fromQuery) return fromQuery;

    try {
      const fromStorage = normalizeLang(localStorage.getItem('cleardesktop_lang'));
      if (fromStorage) return fromStorage;
    } catch (_) {}

    const navList = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const l of navList) {
      const n = normalizeLang(l);
      if (n) return n;
    }
    return 'en';
  }

  function updateInternalLinks(lang) {
    document.querySelectorAll('a[data-keep-lang]').forEach(a => {
      const base = a.getAttribute('data-base-href') || a.getAttribute('href').split('?')[0];
      a.setAttribute('data-base-href', base);
      a.setAttribute('href', `${base}?lang=${encodeURIComponent(lang)}`);
    });
  }

  window.ClearDesktopI18n = {
    init(translations, onApply) {
      const select = document.getElementById('langSelect');
      if (select) {
        select.innerHTML = SUPPORTED.map(l => `<option value="${l.code}">${l.label}</option>`).join('');
      }

      function apply(lang) {
        const dict = translations[lang] || translations['zh-Hans'] && lang.startsWith('zh') ? translations['zh-Hans'] : (translations[lang] || translations['en']);
        const fallback = translations['en'] || {};
        document.documentElement.lang = lang;

        document.querySelectorAll('[data-i18n]').forEach(el => {
          const key = el.getAttribute('data-i18n');
          const val = (dict && dict[key]) || fallback[key];
          if (val !== undefined) el.textContent = val;
        });

        document.querySelectorAll('[data-i18n-html]').forEach(el => {
          const key = el.getAttribute('data-i18n-html');
          const val = (dict && dict[key]) || fallback[key];
          if (val !== undefined) el.innerHTML = val;
        });

        if (dict && dict.page_title) {
          document.title = dict.page_title;
        }
        if (select) select.value = lang;
        updateInternalLinks(lang);
        if (typeof onApply === 'function') onApply(lang, dict || fallback);
      }

      const initial = detectInitialLang();
      apply(initial);

      if (select) {
        select.addEventListener('change', () => {
          const next = select.value;
          try { localStorage.setItem('cleardesktop_lang', next); } catch (_) {}
          const url = new URL(window.location.href);
          url.searchParams.set('lang', next);
          window.history.replaceState({}, '', url.toString());
          apply(next);
        });
      }
    }
  };
})();
