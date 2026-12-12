import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../../../src/", import.meta.url));
const entry = resolve(source, "ui/theme/styles.js");

function filesIn(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((file) => {
    const path = resolve(folder, file.name);
    return file.isDirectory() ? filesIn(path) : [path];
  });
}

const files = filesIn(source);
const css = files.filter((path) => path.endsWith(".css"));
const palette = (file) =>
  file.startsWith(resolve(source, "ui/theme/tokens") + "/");
const read = (path) => readFileSync(path, "utf8");
const importsOf = (path) =>
  [...read(path).matchAll(/(?:@?import)\s+["']([^"']+\.css)["']/g)].map(
    ([, child]) => resolve(dirname(path), child),
  );

test("every CSS module belongs to the theme or a UI entry point", () => {
  const reachable = new Set();
  function visit(path) {
    if (reachable.has(path)) return;
    reachable.add(path);
    importsOf(path).forEach(visit);
  }
  visit(entry);
  files
    .filter((file) => /\.(?:js|jsx|ts|tsx)$/.test(file))
    .flatMap(importsOf)
    .forEach(visit);
  assert.deepEqual(
    css
      .filter((file) => !reachable.has(file))
      .map((file) => relative(source, file)),
    [],
  );
});

test("component styles consume the shared palettes", () => {
  const fixedColor =
    /#[a-f\d]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklch|oklab)a?\(/i;
  for (const file of css.filter((file) => !palette(file))) {
    assert.doesNotMatch(read(file), fixedColor, relative(source, file));
  }
});

test("the theme defines only tokens used by its styles or view code", () => {
  const views = files
    .filter((file) => /\.(?:css|js|jsx|ts|tsx)$/.test(file))
    .map(read)
    .join("\n");
  const declarations = new Set(
    css
      .filter(palette)
      .flatMap((file) =>
        [...read(file).matchAll(/^\s*(--[\w-]+):/gm)].map(([, name]) => name),
      ),
  );
  const references = new Set(
    [...views.matchAll(/var\((--[\w-]+)/g)].map(([, name]) => name),
  );
  assert.deepEqual(
    [...declarations].filter((token) => !references.has(token)),
    [],
  );
});

test("each self-hosted typeface has a dedicated font-face rule", () => {
  const fontSheet = read(resolve(source, "ui/theme/base/typefaces.css"));
  const faces = [...fontSheet.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(
    ([, rule]) => rule,
  );
  assert.equal(faces.length, 2);
  for (const face of faces) {
    assert.equal(face.match(/font-family:/g)?.length, 1);
    assert.equal(face.match(/src:/g)?.length, 1);
  }
});

test("every referenced custom property has a stylesheet or view owner", () => {
  const styleText = css.map(read).join("\n");
  const viewText = files
    .filter((file) => /\.(?:js|jsx|ts|tsx)$/.test(file))
    .map(read)
    .join("\n");
  const declared = [...styleText.matchAll(/^\s*(--[\w-]+):/gm)].map(
    ([, name]) => name,
  );
  const measured = [...viewText.matchAll(/["'](--[\w-]+)["']/g)].map(
    ([, name]) => name,
  );
  // Radix measures this origin from the trigger and collision placement.
  const libraryOwned = [
    "--radix-dropdown-menu-content-available-height",
    "--radix-dropdown-menu-content-available-width",
    "--radix-dropdown-menu-content-transform-origin",
  ];
  const owners = new Set([...declared, ...measured, ...libraryOwned]);
  const used = new Set(
    [...styleText.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name]) => name),
  );
  assert.deepEqual(
    [...used].filter((name) => !owners.has(name)),
    [],
  );
});
