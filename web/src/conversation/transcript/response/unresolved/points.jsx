export function UnresolvedPoints({ points }) {
  return (
    <dl className="unresolvedPoints" tabIndex={0}>
      {points.map(({ point, why_it_matters }, index) => (
        <div key={index}>
          <dt dir="auto">{point}</dt>
          <dd dir="auto">{why_it_matters}</dd>
        </div>
      ))}
    </dl>
  );
}
