import React from "react";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useLocale } from "../../../../i18n";
import { DecisionIcon } from "../status/feedback";

export function DecisionButtons({ action, decide, edit, pending }) {
  const { t } = useLocale();
  return (
    <div className="buttons">
      <button
        className="approve"
        disabled={!action.allowed.includes("approve") || (!!pending && pending !== "approve")}
        aria-disabled={pending === "approve" || undefined}
        onClick={() => decide("approve")}
      >
        <DecisionIcon pending={pending === "approve"} icon={Check} />
        {t("chat:approval.approve")}
      </button>
      <button
        data-review-edit=""
        disabled={!!pending || !action.allowed.includes("edit")}
        onClick={edit}
      >
        <SlidersHorizontal />
        {t("common:actions.edit")}
      </button>
      <button
        disabled={!action.allowed.includes("reject") || (!!pending && pending !== "reject")}
        aria-disabled={pending === "reject" || undefined}
        onClick={() => decide("reject")}
      >
        <DecisionIcon pending={pending === "reject"} icon={X} />
        {t("chat:approval.reject")}
      </button>
    </div>
  );
}
