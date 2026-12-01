import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter } from "@codemirror/lint";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

const colors = HighlightStyle.define([
  { tag: tags.propertyName, class: "jsonKey" },
  { tag: tags.string, class: "jsonString" },
  { tag: tags.number, class: "jsonNumber" },
  { tag: tags.bool, class: "jsonBoolean" },
  { tag: tags.null, class: "jsonNull" },
  { tag: tags.punctuation, class: "jsonPunctuation" },
]);

export const jsonExtensions = [
  json(),
  linter(jsonParseLinter()),
  syntaxHighlighting(colors),
];
