import { ChevronRight, Clock3, ShieldX } from "lucide-react";
import { useLocale } from "../../../../i18n";
import { LiveStatus } from "../status/LiveStatus";
import "./decision-label.css";

function DecisionLabel({ expanded, live, activity, decision }) {
  return (
    <span className={live ? "decisionLabel liveHint" : "decisionLabel"}>
      <span aria-hidden={expanded}>
        {!live && <ShieldX aria-hidden="true" />}
        {decision}
      </span>
      <span aria-hidden={!expanded}>
        {!live && <Clock3 aria-hidden="true" />}
        {activity}
      </span>
    </span>
  );
}

export function ActivityToggle({ disclosure, regionId, message, rejected }) {
  const { t } = useLocale();
  const activity = t("chat:run.activity");
  const accessible = message
    ? t("chat:run.liveActivity", { message })
    : activity;
  const summary =
    rejected && !disclosure.expanded && t("chat:approval.rejected");

  return (
    <button
      type="button"
      className={message ? "activityToggle live liveStatus" : "activityToggle"}
      aria-label={summary ? [accessible, summary].join(" · ") : accessible}
      onClick={disclosure.toggle}
      aria-expanded={disclosure.expanded}
      aria-controls={regionId}
    >
      {message && <LiveStatus message={message} />}
      {rejected ? (
        <DecisionLabel
          expanded={disclosure.expanded}
          live={Boolean(message)}
          activity={activity}
          decision={t(
            message ? "chat:approval.rejected" : "chat:approval.rejectedShort",
          )}
        />
      ) : (
        <>
          {!message && <Clock3 aria-hidden="true" />}
          <span className={message ? "liveHint" : undefined}>{activity}</span>
        </>
      )}
      <ChevronRight aria-hidden="true" />
    </button>
  );
}
