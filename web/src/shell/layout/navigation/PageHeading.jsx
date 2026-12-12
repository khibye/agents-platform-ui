import { ChevronRight } from "lucide-react";
import { workspaceName } from "../../../workspace/destinations";
import { useWorkspace } from "../../state/context";

export function PageHeading() {
  const {
    route,
    appearance: { t },
  } = useWorkspace();
  if (["Workspace", "Message design"].includes(route.area))
    return null;
  if (route.chatPage)
    return (
      <section
        className="pageHeading"
        aria-label={t("common:navigation.singleAgent")}
      >
        <strong>{t("common:navigation.singleAgent")}</strong>
      </section>
    );
  return (
    <section className="pageHeading" aria-label={workspaceName(route.area, t)}>
      <button onClick={() => route.nav("Workspace")}>
        {t("common:navigation.workspace")}
        <ChevronRight />
        {workspaceName(route.area, t)}
      </button>
    </section>
  );
}
