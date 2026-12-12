import { useId, useRef } from "react";
import { useEditorReveal } from "./motion/use-editor-reveal";
import { useHistoryReveal } from "./motion/use-history-reveal";
import { useSectionSearch } from "./state/use-section-search";
import { useHistoryLayout } from "./state/use-layout";
import { useSectionMotion } from "./motion/use-section-motion";
import { allocateSections } from "./sizing/allocate";
import { useCapacity } from "./sizing/use-capacity";
import { sectionTracks } from "./sizing/track/template";
import { SectionTrack } from "./view/grid/SectionTrack";
import "./sections.css";

export function HistorySections({
  subject,
  sections,
  searching,
  drag,
  t,
  editor,
  historyTarget,
  targetSection,
}) {
  const state = useHistoryLayout(subject);
  const root = useRef(null),
    prefix = useId();
  useEditorReveal(root, editor, state.layout.collapsed[0], state.expand);
  useHistoryReveal(root, historyTarget, targetSection, searching, state.expand);
  const search = useSectionSearch(state.layout, searching, state.toggle);
  const { layout } = search;
  const capacity = useCapacity(root, sections);
  const heights = capacity
    ? allocateSections(layout, capacity.available, capacity.capacities)
    : null;
  function toggle(index) {
    captureMotion();
    search.toggle(index);
  }
  function measure() {
    return (
      heights ??
      Array.from(root.current.querySelectorAll(".historySection"), (row) =>
        row.getBoundingClientRect().height,
      )
    );
  }
  const rows = sectionTracks(layout, heights);
  const captureMotion = useSectionMotion(root, rows);
  const separator = {
    layout,
    measure,
    capacities: capacity?.capacities,
    resize: state.resize,
    commit: state.commit,
  };
  const nextTrack = (index) => {
    const next = sections[index + 1];
    return next && { id: `${prefix}-${index + 1}`, label: next.label };
  };
  return (
    <div
      ref={root}
      className="historySections"
      style={{ gridTemplateRows: rows }}
    >
      {sections.map((section, index) => (
        <SectionTrack
          key={section.key}
          id={`${prefix}-${index}`}
          section={section}
          next={nextTrack(index)}
          toggle={() => toggle(index)}
          drop={
            (index === 0 && drag.activeFolder) ||
            (index === 1 && drag.active && drag.canUnfile)
          }
          separator={{ ...separator, index }}
          t={t}
        />
      ))}
    </div>
  );
}
