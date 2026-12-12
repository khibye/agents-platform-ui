import React from 'react';
export function Icon({ icon: Symbol, label, click, current, disabled }) {
  return (
    <button
      className="ico"
      type="button"
      aria-current={current}
      aria-disabled={disabled}
      data-hint={label}
      aria-label={label}
      onClick={click}
    >
      <Symbol />
    </button>
  );
}
