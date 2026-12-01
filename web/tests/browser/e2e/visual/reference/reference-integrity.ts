import { repositoryPath } from "../../../paths";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

const assets = {
  "app.css": "988645ed9fe656319b4a95da9cbbd69628a7c0c020cfda53bcc81d7bf46e13ac",
  "app.js": "3e60581e3eae86407c63674f79a0774e28d5ab6e924d29b7f3b3749340e237c1",
  "index.html":
    "0ffd1831691c565bfb491d392be5f81b17c1104f12329b88258e63101a5d8c9a",
};

export async function verifyApprovedPreview() {
  for (const [file, expected] of Object.entries(assets)) {
    const content = await readFile(repositoryPath("preview", file));
    expect(
      createHash("sha256").update(content).digest("hex"),
      `Approved preview asset: ${file}`,
    ).toBe(expected);
  }
}
