import { Bell } from "lucide-react";
import { useLocale } from "../../../i18n";
import { useWorkspace } from "../../../shell/state/context";
import { NotificationControls } from "./NotificationControls";
import "./notifications.css";

export function Notifications() {
  const { t } = useLocale();
  const { notifications } = useWorkspace();
  const { supported, permission, enabled, error } = notifications;
  const status = !supported
    ? "unsupported"
    : permission === "denied"
      ? "denied"
      : enabled
        ? "enabled"
        : "disabled";
  return (
    <section
      className="notificationSettings"
      aria-labelledby="desktop-notifications-title"
    >
      <div className="notificationHeading">
        <span className="glyph">
          <Bell aria-hidden="true" />
        </span>
        <h2 id="desktop-notifications-title">{t("notifications:title")}</h2>
      </div>
      <p>{t("notifications:description")}</p>
      <p className="notificationStatus" role="status">
        {t(`notifications:status.${status}`)}
      </p>
      {permission === "denied" && supported && (
        <p>{t("notifications:deniedGuidance")}</p>
      )}
      {!supported && <p>{t("notifications:unsupportedGuidance")}</p>}
      {supported && <NotificationControls />}
      {error && (
        <p className="notificationError" role="alert">
          {t(`notifications:${error}`)}
        </p>
      )}
      <p className="notificationScope">{t("notifications:scope")}</p>
      <p>{t("notifications:openConversation")}</p>
    </section>
  );
}
