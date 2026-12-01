import { record, list, string, integer } from '../../transport/parse/validation.ts';

function evidence(value: unknown) {
  const item = record(value),
    score = item.confidence_score;
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1)
    throw new Error('Invalid evidence confidence.');
  return { title: string(item.title), link: string(item.link), confidence_score: score };
}
export function parseResult(value: unknown) {
  const answer = record(value);
  const sections = list(answer.sections)
    .map((section) => {
      const item = record(section);
      return {
        order: integer(item.order),
        content: string(item.content),
        evidences: list(item.evidences).map(evidence),
      };
    })
    .sort((a, b) => a.order - b.order);
  const unresolved = list(answer.unresolved).map((entry) => {
    const item = record(entry);
    return { point: string(item.point), why_it_matters: string(item.why_it_matters) };
  });
  return { sections, unresolved };
}
export function sourceLink(raw: string, origins: readonly string[]): string | null {
  try {
    const url = new URL(raw);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      !origins.includes(url.origin)
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}
export type Answer = ReturnType<typeof parseResult>;
