import { AlignLeft, Search } from "lucide-react";
import { useLocale } from "../../../../../i18n";

export function JsonToolbar({ label, format, find, invalid, readOnly }) {
  const { t } = useLocale();
  return (
    <div className="jsonToolbar">
      <span className="jsonToolbarLabel">{label}</span>
      <div className="jsonTools">
        {!readOnly && (
          <button type="button" disabled={invalid} onClick={format}>
            <AlignLeft aria-hidden="true" />
            {t("chat:approval.formatJson")}
          </button>
        )}
        <button
          type="button"
          aria-label={t("chat:approval.findJson")}
          onClick={find}
        >
          <Search aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
