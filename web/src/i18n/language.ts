import { createInstance } from "i18next";
import enCommon from "./locales/common/en.json" with { type: "json" };
import enChat from "./locales/chat/en.json" with { type: "json" };
import enFolders from "./locales/folders/en.json" with { type: "json" };
import enErrors from "./locales/errors/en.json" with { type: "json" };
import enWorkspace from "./locales/workspace/en.json" with { type: "json" };
import enNotifications from "./locales/notifications/en.json" with { type: "json" };
import heCommon from "./locales/common/he.json" with { type: "json" };
import heChat from "./locales/chat/he.json" with { type: "json" };
import heFolders from "./locales/folders/he.json" with { type: "json" };
import heErrors from "./locales/errors/he.json" with { type: "json" };
import heWorkspace from "./locales/workspace/he.json" with { type: "json" };
import heNotifications from "./locales/notifications/he.json" with { type: "json" };

import enMessageDesign from "./locales/messageDesign/en.json" with { type: "json" };
import heMessageDesign from "./locales/messageDesign/he.json" with { type: "json" };

export type Locale = "en" | "he";
export const resources = {
  en: {
    common: enCommon,
    chat: enChat,
    errors: enErrors,
    folders: enFolders,
    workspace: enWorkspace,
    notifications: enNotifications,
    messageDesign: enMessageDesign,
  },
  he: {
    common: heCommon,
    chat: heChat,
    errors: heErrors,
    folders: heFolders,
    workspace: heWorkspace,
    notifications: heNotifications,
    messageDesign: heMessageDesign,
  },
};

function createLanguage(locale: Locale) {
  const instance = createInstance();
  void instance.init({
    lng: locale,
    supportedLngs: ["en", "he"],
    fallbackLng: false,
    resources,
    ns: Object.keys(resources.en),
    defaultNS: "common",
    initAsync: false,
    // React escapes text nodes; keep user names and message excerpts verbatim.
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return instance;
}

const instances = { en: createLanguage("en"), he: createLanguage("he") };

const translators = {
  en: instances.en.getFixedT("en"),
  he: instances.he.getFixedT("he"),
};

export function normalizeLocale(value: unknown): Locale {
  return value === "he" ? "he" : "en";
}
export function instanceFor(locale: Locale) {
  return instances[locale];
}
export function forLocale(locale: Locale) {
  return translators[locale];
}
export function directionOf(locale: Locale) {
  return instanceFor(locale).dir(locale);
}
export function formatsFor(locale: Locale) {
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const number = new Intl.NumberFormat(locale);
  return {
    formatPercent: (value: number) => percent.format(value),
    formatNumber: (value: number) => number.format(value),
    formatDate: (value: number | Date, options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, options).format(value),
  };
}
