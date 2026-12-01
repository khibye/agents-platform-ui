import { ShieldCheck, ShieldX } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function ToolDecisionReceipt({ decision, tool }) {
  const { t } = useLocale();
  const approved = decision === 'approved';
  const Icon = approved ? ShieldCheck : ShieldX;

  return (
    <div className="activityDecision">
      <Icon aria-hidden="true" />
      <span>
        {t(approved ? 'chat:approval.approved' : 'chat:approval.rejected')}
        {tool && <> · <bdi>{t(`chat:activity.tools.${tool}`, { defaultValue: tool.replace(/[_-]+/g, ' ') })}</bdi></>}
      </span>
    </div>
  );
}
