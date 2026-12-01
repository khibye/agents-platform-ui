import React from 'react';
import { BookOpen, ArrowUpRight } from 'lucide-react';
import { sourceLink } from '../../../services/chat/schema/result';
import { services } from '../../../services/config';
import { useLocale } from '../../../i18n';
export function Citation({ item }) {
  const { t, dir, formatPercent } = useLocale();
  const href = sourceLink(item.link, services.evidenceOrigins);
  const title = href ? (
    <a dir="auto" href={href} target="_blank" rel="noopener noreferrer">
      <BookOpen />
      {item.title}
      <ArrowUpRight />
    </a>
  ) : (
    <span dir="auto">{item.title}</span>
  );
  return (
    <div className="citation" dir="ltr">
      {title}
      <span dir={dir}>
        {t('chat:response.confidence', { value: formatPercent(item.confidence_score) })}
      </span>
    </div>
  );
}
