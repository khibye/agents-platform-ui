import { flip, offset, shift } from "@floating-ui/dom";

function preferredSide(hint, dir) {
  const side = hint.button.dataset.hintSide;
  if (side === "top" || side === "right") return side;
  if (side === "inline-end")
    return dir === "rtl" ? "left" : "right";
  if (!hint.full || !hint.button.matches(".thread")) return "bottom";
  return dir === "rtl" ? "left" : "right";
}

export function hintPlacement(hint, dir) {
  // A title hint must clear the sibling More action, including in RTL.
  const row = hint.full && hint.button.closest(".historyItem");
  return {
    anchor: row || hint.button,
    options: {
      placement: preferredSide(hint, dir),
      strategy: "fixed",
      middleware: [
        offset(row ? 8 : 7),
        flip(row ? { fallbackAxisSideDirection: "end" } : {}),
        shift({ padding: 10 }),
      ],
    },
  };
}
