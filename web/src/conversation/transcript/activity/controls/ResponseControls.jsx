import { UnresolvedDialog } from "../../response/unresolved/dialog";
import { LiveStatus } from "../status/LiveStatus";
import { ActivityToggle } from "./ActivityToggle";

export function ResponseControls({
  hasActivity,
  rejected,
  disclosure,
  regionId,
  points,
  message,
}) {
  if (!hasActivity && !points.length && !message) return null;
  return (
    <div className={message ? "liveTools" : "responseTools"}>
      {hasActivity && (
        <ActivityToggle
          disclosure={disclosure}
          regionId={regionId}
          message={message}
          rejected={rejected}
        />
      )}
      {message && !hasActivity && (
        <small className="live liveStatus">
          <LiveStatus message={message} />
        </small>
      )}
      {points.length > 0 && <UnresolvedDialog points={points} />}
    </div>
  );
}
