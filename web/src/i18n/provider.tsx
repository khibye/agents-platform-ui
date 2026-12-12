import { useLayoutEffect, useMemo, type ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { directionOf, forLocale, formatsFor, instanceFor, normalizeLocale, type Locale } from './language';

const languageKey = 'tact.interface-language';

export function initialLocale(): Locale {
  try {
    return normalizeLocale(localStorage.getItem(languageKey));
  } catch {
    return 'en';
  }
}

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useLayoutEffect(() => {
    const t = forLocale(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = directionOf(locale);
    document.title = `${t('common:brand.name')} · ${t('common:navigation.workspace')}`;
  }, [locale]);
  return <I18nextProvider i18n={instanceFor(locale)}>{children}</I18nextProvider>;
}

export function rememberLocale(locale: Locale) {
  try {
    localStorage.setItem(languageKey, locale);
  } catch {
    /* The authoritative preference belongs to the workspace service. */
  }
}

export function useLocale() {
  const { i18n, t } = useTranslation();
  const locale = normalizeLocale(i18n.language);
  const formats = useMemo(() => formatsFor(locale), [locale]);
  return { locale, dir: directionOf(locale), t, ...formats };
}
