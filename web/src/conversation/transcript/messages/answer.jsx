import React from 'react';
import { SectionsAnswer } from './formats/sections';
import { TextAnswer } from './formats/text';

const renderers = { sections: SectionsAnswer, text: TextAnswer };

export function Answer({ turn }) {
  const Renderer = renderers[turn.format] ?? TextAnswer;
  return <Renderer turn={turn} />;
}
