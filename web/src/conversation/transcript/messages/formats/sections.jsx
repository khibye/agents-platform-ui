import React from 'react';
import { useLocale } from '../../../../i18n';
import { Citation } from '../citation';
export function SectionsAnswer({ turn }) {
  const { t } = useLocale();
  if (!turn.result.sections.length && turn.result.unresolved.length) {
    return <p className="answer" dir="auto">{turn.answer || t('workspace:reader.unresolved')}</p>;
  }
  return (
    <>
      {turn.result.sections.map((section, index) => (
        <div key={index}>
          <p className="answer" dir="auto">
            {section.content}
          </p>
          {section.evidences.map((item, n) => (
            <Citation key={n} item={item} />
          ))}
        </div>
      ))}
    </>
  );
}
