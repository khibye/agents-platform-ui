import { forLocale, normalizeLocale, rememberLocale } from '../../i18n';
import { useEffect } from 'react';
export function useAppearance(session) {
  const lang = normalizeLocale(session.prefs.language),
    dark = session.prefs.appearance === 'dark',
    he = lang === 'he';
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (session.ready) rememberLocale(lang);
  }, [lang, dark, session.ready]);
  const preference = (key, value) =>
    session.guarded('preferences', () => session.preference({ [key]: value }));
  return {
    lang,
    dark,
    he,
    t: forLocale(lang),
    language: (value) => preference('language', value),
    theme: (value) => preference('appearance', value ? 'dark' : 'light'),
  };
}
