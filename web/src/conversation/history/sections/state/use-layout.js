import { useEffect, useRef, useState } from "react";
import {
  initialLayout,
  readLayout,
  resizeLayout,
  toggleSection,
} from "./policy";

function load(key) {
  try {
    return readLayout(localStorage.getItem(key));
  } catch {
    return initialLayout();
  }
}
export function useHistoryLayout(subject) {
  const key = `tact:history-layout:v1:${encodeURIComponent(subject)}`;
  const [saved, setSaved] = useState(() => ({ key, layout: load(key) }));
  const layout = saved.key === key ? saved.layout : load(key);
  const current = useRef(layout);
  current.current = layout;
  useEffect(() => {
    function sync(event) {
      if (event.key === key) setSaved({ key, layout: load(key) });
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  function persist(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Browser preferences can be unavailable. */
    }
  }
  function save(next, commit = true) {
    current.current = next;
    setSaved({ key, layout: next });
    if (commit) persist(next);
  }
  function resize(base, index, delta, heights, commit, capacities) {
    const next = resizeLayout(base, index, delta, heights, capacities);
    if (next.weights !== current.current.weights)
      save({ ...next, collapsed: current.current.collapsed }, commit);
    return next !== base;
  }

  return {
    layout,
    toggle: (index) => save(toggleSection(current.current, index)),
    expand: (index) => {
      if (current.current.collapsed[index])
        save(toggleSection(current.current, index));
    },
    commit: () => persist(current.current),
    resize,
  };
}
