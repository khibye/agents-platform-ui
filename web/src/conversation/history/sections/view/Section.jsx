import { ScrollRegion } from "../../../../ui/controls/scroll/ScrollRegion";
import { SectionHeading } from "./SectionHeading";

export function Section({ id, section, collapsed, toggle, drop }) {
  return (
    <section
      className="historySection"
      data-section={section.key}
      aria-labelledby={`${id}-label`}
    >
      <SectionHeading
        id={id}
        label={section.label}
        collapsed={collapsed}
        toggle={toggle}
        drop={drop}
      />
      <ScrollRegion
        className="historySectionScroll"
        hidden={collapsed}
        viewportClassName={`historySectionBody ${section.key === "folders" ? "historyFolders" : ""}`}
        viewportProps={{ id: `${id}-body` }}
      >
        <div className="historySectionContent">{section.content}</div>
      </ScrollRegion>
    </section>
  );
}
