import { ChevronRight } from "lucide-react";

export function SectionHeading({ id, label, collapsed, toggle, drop }) {
  return (
    <button
      id={`${id}-label`}
      className="historySectionHeading"
      aria-expanded={!collapsed}
      aria-controls={`${id}-body`}
      onClick={toggle}
      data-folder-drop={drop ? "" : undefined}
      data-root-drop={drop || undefined}
    >
      <ChevronRight aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
