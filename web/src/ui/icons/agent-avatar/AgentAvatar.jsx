import { useState } from 'react';
import { Plug } from 'lucide-react';
import { agentImage } from './source';
import './agent-avatar.css';

export function AgentAvatar({ image, fallback = <Plug aria-hidden="true" />, name }) {
  const source = agentImage(image);
  const [failed, setFailed] = useState(null);
  if (!source || failed === source) return fallback;
  return <img className="agentAvatar" src={source} alt={name ?? ''} draggable={false}
    onError={() => setFailed(source)} />;
}
