import * as ScrollArea from "@radix-ui/react-scroll-area";
import { useLocale } from "../../../i18n";
import "./scroll-region.css";

export function ScrollRegion({
  children,
  className = "",
  viewportClassName = "",
  viewportProps = {},
  hidden = false,
}) {
  const { dir } = useLocale();
  return (
    <ScrollArea.Root
      className={`scrollRegion ${className}`}
      type="hover"
      scrollHideDelay={600}
      dir={dir}
      hidden={hidden}
      inert={hidden ? true : undefined}
    >
      <ScrollArea.Viewport
        className={`scrollViewport ${viewportClassName}`}
        tabIndex={0}
        hidden={hidden}
        {...viewportProps}
      >
        {children}
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar className="overlayScrollbar" orientation="vertical">
        <ScrollArea.Thumb className="overlayScrollThumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
