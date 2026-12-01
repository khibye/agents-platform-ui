import { fileURLToPath } from "node:url";
import path from "node:path";

export const repositoryRoot = fileURLToPath(
  new URL("../../../", import.meta.url),
);
export const repositoryPath = (...parts: string[]) =>
  path.resolve(repositoryRoot, ...parts);
