import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { useWorkspace } from '../../../shell/state/context';
import { OptionPreview } from './OptionPreview';
import './styles.css';

export function MessageActionsLab() {
  const { t } = useLocale();
  const { route } = useWorkspace();
  const [chosen, choose] = useState(null);
  return (
    <main className="messageDesign">
      <button className="designBack" onClick={() => route.nav('Workspace')}><ArrowLeft size={15} aria-hidden="true" />{t('messageDesign:back')}</button>
      <p className="designEyebrow">{t('messageDesign:temporary')}</p>
      <h1>{t('messageDesign:title')}</h1>
      <p className="designIntro">{t('messageDesign:intro')}</p>
      <div className="designOptions">
        {['margin', 'shelf', 'footer'].map((kind, index) => (
          <section key={kind} className={'designOption designOption-' + kind} aria-labelledby={'option-' + kind}>
            <div className="designOptionHeading">
              <span className="designNumber" aria-hidden="true">0{index + 1}</span>
              <div><h2 id={'option-' + kind}>{t('messageDesign:' + kind + '.name')}</h2><p>{t('messageDesign:' + kind + '.detail')}</p></div>
              <button data-demo-choose aria-pressed={chosen === kind} onClick={() => choose(kind)}>{t('messageDesign:' + (chosen === kind ? 'chosen' : 'choose'))}</button>
            </div>
            <OptionPreview kind={kind} />
          </section>
        ))}
      </div>
      <p className="designChoiceStatus" role="status">{chosen && t('messageDesign:selection', { name: t('messageDesign:' + chosen + '.name') })}</p>
    </main>
  );
}
