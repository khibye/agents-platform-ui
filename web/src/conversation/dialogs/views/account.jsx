import React from 'react';
export function Account({ account, t, signOut }) {
  return (
    <>
      <p>
        {account.name} · {account.upn}
      </p>
      <button className="option" onClick={signOut}>
        {t('common:account.signOut')}
      </button>
    </>
  );
}
