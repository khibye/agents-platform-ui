import { lazy, Suspense, useState } from "react";
import { useLocale } from "../../../../../i18n";

const JsonEditor = lazy(() => import("../code/editor"));

export function NestedArgument({ value }) {
  const { t } = useLocale();
  const [opened, setOpened] = useState(false);
  const array = Array.isArray(value);
  const count = array ? value.length : Object.keys(value).length;
  return (
    <details
      className="approvalNested"
      onToggle={(event) => setOpened(event.currentTarget.open)}
    >
      <summary>
        {t(array ? "chat:approval.arrayItems" : "chat:approval.objectFields", {
          count,
        })}
      </summary>
      {opened && (
        <Suspense fallback={<span>{t("chat:approval.loadingEditor")}</span>}>
          <JsonEditor
            text={JSON.stringify(value, null, 2)}
            label={t("chat:approval.arguments")}
            readOnly
          />
        </Suspense>
      )}
    </details>
  );
}
