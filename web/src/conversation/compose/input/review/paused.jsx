import { useId } from "react";
import { LockKeyhole } from "lucide-react";

export function PausedInput({
  agent,
  text,
  he,
  t,
  reason = "chat:composer.pendingReview",
}) {
  const hint = useId();
  const name = agent.names?.[he ? "he" : "en"] || agent.name;
  return (
    <div className="pausedDesk">
      <textarea
        rows={1}
        disabled
        value={text}
        dir={text.trim() ? "auto" : he ? "rtl" : "ltr"}
        placeholder={t("chat:composer.messagePlaceholder", { name })}
        aria-label={t("chat:composer.messageAgent", { name })}
        aria-describedby={hint}
      />
      <small id={hint}>
        <LockKeyhole aria-hidden="true" size={13} />
        {t(reason)}
      </small>
    </div>
  );
}
