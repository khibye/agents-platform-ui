import { Section } from "../Section";
import { Separator } from "../Separator";

export function SectionTrack({ id, section, next, drop, toggle, separator, t }) {
  return (
    <>
      <Section
        id={id}
        section={section}
        collapsed={separator.layout.collapsed[separator.index]}
        toggle={toggle}
        drop={drop}
      />
      {next && (
        <Separator
          {...separator}
          label={t("chat:history.resizeSections", {
            before: section.label,
            after: next.label,
          })}
          controls={`${id}-body ${next.id}-body`}
        />
      )}
    </>
  );
}
