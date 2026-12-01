import { useLocale } from "../../../../../i18n";
import { argumentText } from "./value";
import { NestedArgument } from "./nested";

function FactList({ entries }) {
  const { t } = useLocale();
  return (
    <dl className="approvalFacts">
      {entries.map(({ key, label, value }) => (
        <div className="approvalFact" key={key}>
          <dt>{label}</dt>
          <dd dir="auto">
            {value !== null && typeof value === "object" ? (
              <NestedArgument value={value} />
            ) : typeof value === "boolean" ? (
              t(value ? "chat:approval.yes" : "chat:approval.no")
            ) : (
              argumentText(value)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ApprovalFacts({ action }) {
  const { t } = useLocale();
  const visible = action.details.slice(0, 6);
  const remaining = action.details.slice(6);
  return (
    <div className="approvalFactsSummary">
      <FactList entries={visible} />
      {remaining.length > 0 && (
        <details className="approvalMore">
          <summary>
            {t("chat:approval.viewAllArguments", {
              count: action.details.length,
            })}
          </summary>
          <FactList entries={remaining} />
        </details>
      )}
    </div>
  );
}
