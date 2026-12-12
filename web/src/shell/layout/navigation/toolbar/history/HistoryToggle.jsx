import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useWorkspace } from "../../../../state/context";

export function HistoryToggle() {
  const {
    route,
    appearance: { t },
  } = useWorkspace();
  if (!route.chatPage && !route.historyAtWorkspace) return null;
  const label = t(
    route.side
      ? "common:navigation.collapseSidebar"
      : "common:navigation.openSidebar",
  );
  const Symbol = route.side ? PanelLeftClose : PanelLeftOpen;
  return (
    <button
      type="button"
      className="ico historyToggle"
      aria-label={label}
      data-hint={label}
      aria-expanded={route.side}
      aria-controls="workspace-history"
      onClick={() => route.sidebar(!route.side)}
    >
      <Symbol aria-hidden="true" />
    </button>
  );
}
