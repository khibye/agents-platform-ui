import React from 'react';
export function Icon({ icon: Symbol, label, click, current }) {
  return (
    <button
      className="ico"
      type="button"
      aria-current={current}
      data-hint={label}
      aria-label={label}
      onClick={click}
    >
      <Symbol />
    </button>
  );
}
