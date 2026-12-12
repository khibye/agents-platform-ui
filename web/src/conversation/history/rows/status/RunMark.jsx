import { useEffect, useState } from "react";
import { rowTransition } from "./transition";
import "./status.css";

const descriptions = {
  running: "chat:history.working",
  approval: "chat:approval.required",
  completed: "chat:run.completed",
};

export function useRowStatus(chat, t) {
  const [previous, setPrevious] = useState(() => rowTransition(null, chat));
  const current = rowTransition(previous, chat);
  // Update in the same render so the ring can fade from its current angle.
  if (current !== previous) setPrevious(current);

  useEffect(() => {
    if (!current.ready) return;
    const timer = setTimeout(() => {
      setPrevious((row) => (row === current ? { ...row, ready: false } : row));
    }, 1800);
    return () => clearTimeout(timer);
  }, [current]);

  if (
    current.ready ||
    current.state === "running" ||
    current.state === "approval"
  )
    return t(descriptions[current.state]);
}

export function RunMark({ state }) {
  if (state === "approval") return <i />;
  const done = state === "completed";
  return (
    <svg
      aria-hidden="true"
      className={done ? "historyCompleted" : "historyWorking"}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="historyRing">
        <path
          d="M8 2a6 6 0 1 1-6 6"
          pathLength="6.01"
          strokeDasharray="0.01 0.99"
        />
      </g>
      {done && <path pathLength="1" d="m2.5 8.2 3.6 3.6 7.3-7.6" />}
    </svg>
  );
}
