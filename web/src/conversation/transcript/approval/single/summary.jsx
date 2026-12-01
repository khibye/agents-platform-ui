import { ApprovalStatus } from "../status/label";
import { useLocale } from "../../../../i18n";
import { ApprovalFacts } from "../fields/display/facts";

export function ApprovalSummary({
  action,
  account,
  consequence,
  editing = false,
}) {
  const { t } = useLocale();
  return (
    <div className="request">
      <ApprovalStatus />
      <strong dir="auto">{action.title}</strong>
      <small dir="auto">
        {[
          action.subtitle,
          account?.name &&
            t("chat:approval.requestedFor", { name: account.name }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
      {!editing && <ApprovalFacts action={action} />}
      {consequence && (
        <small className="approvalConsequence" dir="auto">
          {consequence}
        </small>
      )}
    </div>
  );
}
