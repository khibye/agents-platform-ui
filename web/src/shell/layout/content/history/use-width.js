import { useEffect, useRef, useState } from "react";
import { clampWidth } from "./policy";

function load(key) {
  try {
    return Number(localStorage.getItem(key)) || 267;
  } catch {
    return 267;
  }
}
export function useHistoryWidth(subject) {
  const key = `tact:history-width:v1:${encodeURIComponent(subject)}`;
  const [saved, save] = useState(() => ({
    key,
    width: clampWidth(load(key), innerWidth),
  }));
  const current = useRef(saved.width);
  const width =
    saved.key === key ? saved.width : clampWidth(load(key), innerWidth);
  current.current = width;
  function preview(next) {
    const bounded = clampWidth(next, innerWidth);
    current.current = bounded;
    save({ key, width: bounded });
  }
  function commit() {
    try {
      localStorage.setItem(key, String(current.current));
    } catch {
      /* Keep session resizing available. */
    }
  }
  useEffect(() => {
    const resize = () => preview(current.current);
    const sync = (event) => {
      if (event.key === key) preview(load(key));
    };
    window.addEventListener("resize", resize);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  return { width, preview, commit };
}
