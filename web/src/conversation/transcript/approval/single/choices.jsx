import React from "react";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useLocale } from "../../../../i18n";
export function DecisionButtons({ action, decide, edit }) {
  const { t } = useLocale();
  return (
    <div className="buttons">
      <button
        className="approve"
        disabled={!action.allowed.includes("approve")}
        onClick={() => decide("approve")}
      >
        <Check />
        {t("chat:approval.approve")}
      </button>
      <button
        data-review-edit=""
        disabled={!action.allowed.includes("edit")}
        onClick={edit}
      >
        <SlidersHorizontal />
        {t("common:actions.edit")}
      </button>
      <button
        disabled={!action.allowed.includes("reject")}
        onClick={() => decide("reject")}
      >
        <X aria-hidden="true" />
        {t("chat:approval.reject")}
      </button>
    </div>
  );
}
