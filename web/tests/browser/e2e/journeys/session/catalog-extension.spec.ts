import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("a catalog-defined agent uses its own chat endpoint and generic section renderer", async ({
  page,
}) => {
  const base = process.env.VITE_CORE_URL ?? "http://localhost:9000";
  const endpoint = base + "/v1/reports/chat/completions";
  const agent = {
    id: "reports",
    name: "Reports",
    icon: "analytics",
    names: { en: "Reports", he: "דוחות" },
    description: "Organizational reporting",
    descriptions: { en: "Organizational reporting", he: "דיווח ארגוני" },
    available: true,
    capabilities: ["chat"],
    endpoint,
  };
  await page.route("**/v1/agents", (r) =>
    r.fulfill({ json: { agents: [agent] } }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (r) => r.fulfill({ json: { threads: [] } }),
  );
  await page.route("**/v1/threads/*", (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1);
    return r.fulfill({
      json: {
        id,
        title: "Latest counts",
        agent_id: agent.id,
        archived: false,
        bookmarks: [],
        last_message_at: 1764162000000,
        queue_revision: 0,
        queue: [],
        cursor: 0,
        run: null,
        messages: [
          { id: "question", role: "user", content: "Latest counts" },
          {
            id: "answer",
            role: "assistant",
            content: "",
            result: {
              sections: [
                { order: 2, content: "Quarterly count: 12", evidences: [] },
                { order: 1, content: "Summary", evidences: [] },
              ],
              unresolved: [],
            },
          },
        ],
      },
    });
  });
  await page.route(endpoint, (r) =>
    r.fulfill({ contentType: "text/event-stream", body: "data: [DONE]\n\n" }),
  );
  const app = new Workspace(page);
  await app.open();
  await page.getByRole("button", { name: /^Single agent/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Reports/ })
    .click();
  await expect(page.locator(".agentIdentity")).toHaveText(agent.name);
  await expect(page.locator(".agentIdentity svg")).toHaveClass(
    /lucide-chart-no-axes-column/,
  );
  await expect(app.editor).toHaveAccessibleName("Message Reports");
  const outbound = page.waitForRequest(
    (r) => r.url() === endpoint && r.method() === "POST",
  );
  await app.send("Latest counts");
  expect((await outbound).postDataJSON()).toMatchObject({
    model: "reports",
    stream: true,
    messages: [{ role: "user", content: "Latest counts" }],
  });
  await expect(page.locator(".transcript .answer")).toHaveText([
    "Summary",
    "Quarterly count: 12",
  ]);
});
