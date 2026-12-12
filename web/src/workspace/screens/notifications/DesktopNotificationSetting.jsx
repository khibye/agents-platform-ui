import { useId } from "react";
import { Bell } from "lucide-react";
import { useLocale } from "../../../i18n";
import { useWorkspace } from "../../../shell/state/context";
import "./notification-setting.css";

export function DesktopNotificationSetting() {
  const { t } = useLocale();
  const { notifications } = useWorkspace();
  const { supported, permission, enabled, busy, error, enable, disable, refresh } = notifications;
  const id = useId();
  const blocked = permission === "denied";
  const detail = !supported ? "unavailable" : blocked ? "blocked" : "description";

  return (
    <div className="platformRow desktopNotificationSetting">
      <span className="glyph"><Bell aria-hidden="true" /></span>
      <div>
        <strong id={id}>{t("notifications:title")}</strong>
        <small id={`${id}-detail`} role="status">{t(`notifications:${detail}`)}</small>
        {error && <small className="notificationError" role="alert">{t(`notifications:${error}`)}</small>}
      </div>
      {supported && (blocked ? (
        <button type="button" className="notificationRecheck" aria-describedby={`${id}-detail`} onClick={refresh}>
          {t("notifications:checkPermission")}
        </button>
      ) : (
        <button
          type="button"
          className="notificationSwitch"
          role="switch"
          aria-labelledby={id}
          aria-describedby={`${id}-detail`}
          aria-checked={enabled}
          aria-busy={busy}
          aria-disabled={busy}
          onClick={() => { if (!busy) (enabled ? disable : enable)(); }}
        >
          <span className="notificationTrack" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
