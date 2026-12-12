import { useLayoutEffect, useRef, useState } from 'react';
import { Check, MoreHorizontal, Pencil } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function OptionPreview({ kind }) {
  const { t } = useLocale();
  const [text, setText] = useState(null);
  const [draft, setDraft] = useState('');
  const [editing, edit] = useState(false);
  const [revealed, reveal] = useState(false);
  const [saved, setSaved] = useState(false);
  const opener = useRef(null);
  const field = useRef(null);
  useLayoutEffect(() => {
    if (editing) field.current?.focus({ preventScroll: true });
  }, [editing]);
  const value = text ?? t('messageDesign:sample');
  function finish() { edit(false); requestAnimationFrame(() => opener.current?.focus()); }
  function begin() { setDraft(value); edit(true); setSaved(false); }
  return (
    <div className="designPreview">
      <div className="designMessage" data-actions-visible={revealed || editing || undefined}>
        {editing ? (
          <form className="designEditor" onSubmit={event => { event.preventDefault(); if (draft.trim()) { setText(draft); setSaved(true); finish(); } }}>
            <textarea ref={field} aria-label={t('messageDesign:field')} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Escape' && !event.nativeEvent.isComposing) { event.preventDefault(); finish(); } }} />
            <div><button type="button" onClick={finish}>{t('messageDesign:cancel')}</button><button data-demo-save type="submit" disabled={!draft.trim()}><Check size={14} aria-hidden="true" />{t('messageDesign:save')}</button></div>
          </form>
        ) : (
          <>
            <p className="designMessageText" dir="auto">{value}</p>
            <div className="designMessageActions">
              <button ref={opener} data-demo-edit aria-label={t('messageDesign:edit')} onClick={begin}><Pencil size={14} aria-hidden="true" />{t('common:actions.edit')}</button>
            </div>
            <button className="designReveal" aria-label={t('messageDesign:' + (revealed ? 'hide' : 'show'))} aria-expanded={revealed} onClick={() => reveal(!revealed)}><MoreHorizontal size={17} aria-hidden="true" /></button>
          </>
        )}
      </div>
      <p className="designPreviewSaved" role="status">{saved && t('messageDesign:saved')}</p>
      <div className="designReply"><small>{t('messageDesign:agent')}</small><p>{t('messageDesign:reply')}</p></div>
    </div>
  );
}
