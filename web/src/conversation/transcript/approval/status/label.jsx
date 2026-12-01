import { ShieldCheck } from "lucide-react";
import { useLocale } from "../../../../i18n";

export function ApprovalStatus() {
  const { t } = useLocale();
  return (
    <div className="status">
      <ShieldCheck aria-hidden="true" />
      {t("chat:approval.required")}
    </div>
  );
}
