import './region.css';

export function DisclosureRegion({ disclosure, id, children }) {
  return (
    <div
      id={id}
      ref={disclosure.region}
      className="activityDisclosure"
      data-phase={disclosure.phase}
      aria-hidden={!disclosure.expanded}
      inert={!disclosure.expanded}
    >
      <div className="activityClip">{disclosure.phase !== 'closed' && children}</div>
    </div>
  );
}
