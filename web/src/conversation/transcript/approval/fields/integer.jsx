import { useLocale } from '../../../../i18n';
export function IntegerArgument({ field, amount, onChange }) {
  const { t, locale } = useLocale();
  return (
    <div className="stepper">
      <button
        type="button"
        aria-label={t('chat:approval.decrease', {
          field: field.label.toLocaleLowerCase(locale),
        })}
        data-hint={field.label}
        disabled={amount <= field.min}
        onClick={() => onChange(amount - 1)}
      >
        −
      </button>
      <output aria-live="polite" aria-label={field.label}>
        {amount}
      </output>
      <button
        type="button"
        aria-label={t('chat:approval.increase', {
          field: field.label.toLocaleLowerCase(locale),
        })}
        data-hint={field.label}
        disabled={amount >= field.max}
        onClick={() => onChange(amount + 1)}
      >
        +
      </button>
    </div>
  );
}
