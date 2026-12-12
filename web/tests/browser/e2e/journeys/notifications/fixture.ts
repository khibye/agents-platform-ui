import { expect, type Page } from "@playwright/test";
import { showCandidate, snapshot } from "../../support/control-snapshot";
import { holdReply } from "../reader-follow/pending/arrival/stream";

declare global {
  interface Window {
    desktopFixture: {
      focused: boolean;
      visible: boolean;
      permission: NotificationPermission;
      result: NotificationPermission;
      requests: number;
      focuses: number;
      notices: {
        title: string;
        options: NotificationOptions;
        onclick?: () => void;
        close: () => void;
        closed: boolean;
      }[];
    };
  }
}

export async function installDesktop(
  page: Page,
  permission: NotificationPermission = "granted",
) {
  await page.addInitScript((initial) => {
    const fixture = (window.desktopFixture = {
      focused: true,
      visible: true,
      permission: initial,
      result: "granted" as NotificationPermission,
      requests: 0,
      focuses: 0,
      notices: [] as Window["desktopFixture"]["notices"],
    });
    Object.defineProperty(document, "visibilityState", {
      get: () => (fixture.visible ? "visible" : "hidden"),
    });
    Object.defineProperty(document, "hidden", { get: () => !fixture.visible });
    document.hasFocus = () => fixture.focused;
    window.focus = () => {
      fixture.focuses++;
    };
    class DesktopNotification {
      static get permission() {
        return fixture.permission;
      }
      static async requestPermission() {
        fixture.requests++;
        fixture.permission = fixture.result;
        return fixture.permission;
      }
      closed = false;
      onclick?: () => void;
      onclose?: () => void;
      constructor(
        public title: string,
        public options: NotificationOptions,
      ) {
        fixture.notices.push(this);
      }
      close() {
        this.closed = true;
        this.onclose?.();
      }
    }
    Object.defineProperty(window, "Notification", {
      value: DesktopNotification,
      configurable: true,
    });
  }, permission);
  await holdReply(page);
}

export async function openRunning(
  page: Page,
  locale = { language: "en", appearance: "light" },
) {
  const thread = snapshot("running", null);
  thread.messages = [
    { id: "question", role: "user", content: "Check inventory" },
  ];
  await showCandidate(page, thread, locale);
  await expect(page.locator("textarea")).toBeVisible();
  await page.waitForFunction(
    () => typeof window.emitActivityEvent === "function",
  );
}

export async function route(page: Page, destination: string) {
  await page.evaluate((path) => {
    window.location.hash = path;
  }, destination);
}

export function desktopSwitch(page: Page) {
  return page.getByRole("switch", { name: "Desktop notifications", exact: true });
}

export async function openPreferences(page: Page) {
  const trigger = page.locator(".preferencesTrigger");
  await expect(trigger).toBeVisible();
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
  await expect(page.locator(".preferencesPanel")).toBeVisible();
}

export async function enable(page: Page) {
  await openPreferences(page);
  await desktopSwitch(page).click();
  await expect(desktopSwitch(page)).toBeChecked();
  await route(page, "/chat/control-fixture");
  await expect(
    page.getByRole("textbox", { name: "Message Bookstore" }),
  ).toBeVisible();
}

export async function attention(page: Page, focused: boolean, visible = true) {
  await page.evaluate(
    ({ focused, visible }) => {
      const wasVisible = window.desktopFixture.visible;
      Object.assign(window.desktopFixture, { focused, visible });
      window.dispatchEvent(new Event(focused ? "focus" : "blur"));
      if (wasVisible !== visible)
        document.dispatchEvent(new Event("visibilitychange"));
    },
    { focused, visible },
  );
}

export async function notices(page: Page) {
  return page.evaluate(() => window.desktopFixture.notices.length);
}
