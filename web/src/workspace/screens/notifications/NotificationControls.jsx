import { useLocale } from "../../../i18n";
import { useWorkspace } from "../../../shell/state/context";

export function NotificationControls() {
  const { t } = useLocale();
  const {
    notifications: { enabled, permission, busy, enable, disable, refresh },
  } = useWorkspace();
  if (permission === "denied") {
    return (
      <button
        type="button"
        className="notificationAction"
        disabled={busy}
        onClick={refresh}
      >
        {t("notifications:checkPermission")}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="notificationAction"
      disabled={busy}
      aria-busy={busy}
      onClick={enabled ? disable : enable}
    >
      {t(`notifications:${busy ? "enabling" : enabled ? "disable" : "enable"}`)}
    </button>
  );
}
