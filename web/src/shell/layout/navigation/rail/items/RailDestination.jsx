import { Link } from 'react-router-dom';
import { icons } from './destinations';

function navigate(event, visit) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  visit();
}

export function RailDestination({ area, destination, showHint }) {
  const Icon = icons[area];
  const { current, label, path, visit } = destination;
  const props = {
    className: 'railDestination',
    'aria-current': current ? 'page' : undefined,
    'aria-label': label,
    'data-hint': showHint ? label : undefined,
    'data-hint-side': 'inline-end',
  };
  const content = (
    <>
      <Icon aria-hidden="true" />
      <span className="railLabel">{label}</span>
    </>
  );
  if (!path)
    return (
      <button {...props} type="button" onClick={visit}>
        {content}
      </button>
    );
  return (
    <Link {...props} to={path} onClick={(event) => navigate(event, visit)}>
      {content}
    </Link>
  );
}
