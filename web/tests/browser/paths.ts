import { fileURLToPath } from "node:url";
import path from "node:path";

const repositoryRoot = fileURLToPath(
  new URL("../../../", import.meta.url),
);
export const repositoryPath = (...parts: string[]) =>
  path.resolve(repositoryRoot, ...parts);

export const approvedPreviewPath = (...parts: string[]) =>
  repositoryPath("web", "tests", "browser", "fixtures", "approved-preview", ...parts);
