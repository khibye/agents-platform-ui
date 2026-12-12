import { LoaderCircle } from "lucide-react";
import "./feedback.css";

export function DecisionIcon({ pending, icon: Icon }) {
  return pending ? (
    <LoaderCircle className="approvalPendingIcon" aria-hidden="true" />
  ) : (
    Icon && <Icon aria-hidden="true" />
  );
}

export function DecisionAnnouncement({ pending, t }) {
  return (
    <span role="status" className="approvalAnnouncement">
      {pending && t("chat:approval.acknowledgementSending")}
    </span>
  );
}
