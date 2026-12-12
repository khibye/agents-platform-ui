import { useEffect, useState } from "react";

export function useSectionSearch(layout, searching, toggleSaved) {
  const [collapsed, setCollapsed] = useState([false, false, false]);
  useEffect(() => {
    if (!searching) setCollapsed([false, false, false]);
  }, [searching]);
  return {
    layout: searching ? { ...layout, collapsed } : layout,
    toggle: (index) =>
      searching
        ? setCollapsed((previous) =>
            previous.map((value, position) =>
              position === index ? !value : value,
            ),
          )
        : toggleSaved(index),
  };
}
