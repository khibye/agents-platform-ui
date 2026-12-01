import { ArrowUpRight } from 'lucide-react';

export function ModeCard({ icon: Icon, name, description, onSelect }) {
  return (
    <button onClick={onSelect}>
      <Icon />
      <strong>{name}</strong>
      <small>{description}</small>
      <ArrowUpRight />
    </button>
  );
}
