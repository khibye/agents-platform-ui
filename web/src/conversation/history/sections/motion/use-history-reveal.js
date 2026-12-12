import { useEffect, useEffectEvent, useRef } from "react";

function rowFor(root, { kind, id }) {
  const marker = kind === "folder" ? "data-folder-id" : "data-history-chat";
  return root.querySelector(`[${marker}="${CSS.escape(id)}"]`);
}

function isRepositioning(row, viewport) {
  if (row.getAnimations().some((motion) =>
    motion.effect?.getKeyframes?.().some((frame) => frame.translate !== undefined),
  )) return true;
  for (let parent = row.parentElement; parent && parent !== viewport; parent = parent.parentElement) {
    if (parent.matches(".folderReveal") && parent.getAnimations().some(
      (motion) => motion.transitionProperty === "grid-template-rows",
    )) return true;
  }
  return false;
}

function revealRow(row) {
  const viewport = row?.closest(".historySectionBody");
  if (!viewport || row.closest("[inert]") || !viewport.clientHeight || isRepositioning(row, viewport)) return false;
  const item = row.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  if (item.top < bounds.top + 4 || item.bottom > bounds.bottom - 4) {
    const offset = item.top - bounds.top - (bounds.height - item.height) / 2;
    viewport.scrollTo({
      top: viewport.scrollTop + offset,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return true;
}

export function useHistoryReveal(root, target, section, searching, expand) {
  const openSection = useEffectEvent(expand);
  const settled = useRef(null);
  useEffect(() => {
    if (!target || section == null || searching || !root.current) return;
    if (settled.current?.target === target && settled.current.section === section) return;
    openSection(section);
    const host = root.current;
    const stopAt = performance.now() + 650;
    let frame = requestAnimationFrame(find);
    function find(now) {
      if (revealRow(rowFor(host, target))) {
        settled.current = { target, section };
      } else if (now < stopAt) frame = requestAnimationFrame(find);
    }
    return () => cancelAnimationFrame(frame);
  }, [root, target, section, searching]);
}
