import React from 'react';
export function TextAnswer({ turn }) {
  if (!turn.answer) return null;
  return (
    <p className="answer" dir="auto">
      {turn.answer}
    </p>
  );
}
