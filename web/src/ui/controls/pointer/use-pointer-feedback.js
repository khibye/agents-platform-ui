import { useEffect } from "react";
import { PointerFeedback } from "./pointer-feedback";

export function usePointerFeedback() {
  useEffect(() => new PointerFeedback().connect(), []);
}
