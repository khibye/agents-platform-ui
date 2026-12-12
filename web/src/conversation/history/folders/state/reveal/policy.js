export function settledExpansion(saved, index, destination) {
  return new Set([...saved, ...index.ancestors(destination)]);
}
