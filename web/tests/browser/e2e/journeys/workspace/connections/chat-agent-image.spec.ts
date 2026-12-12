import { expect, test } from "../../../../../coverage/fixture";

test("chat rows use the matching agent image at chat scale", async ({ page }) => {
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==";
  await page.route("**/v1/agents", async route => {
    const response = await route.fetch();
    const catalog = await response.json();
    await route.fulfill({ response, json: {
      agents: catalog.agents.map((agent: { id: string }) => agent.id === "bookstore" ? { ...agent, image } : agent),
    } });
  });
  await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({ json: {
    folders: [{ id: "work", name: "Work", parent_id: null, revision: 0 }],
    threads: [{
      id: "books", title: "Books report", agent_id: "bookstore", folder_id: "work", archived: false,
      bookmarks: [], messages: [], queue: [], last_message_at: 1764162000000, queue_revision: 0, cursor: 0, run: null,
    }],
  } }));
  await page.goto("/#/workspace");
  const recent = page.locator(".recentWork").getByRole("button", { name: /Books report/ });
  await expect(recent.getByRole("img", { name: "Bookstore" })).toHaveCSS("width", "16px");
  await page.evaluate(() => { window.location.hash = "/workspace?history=1"; });
  const history = page.getByRole("complementary", { name: "History" });
  await history.getByRole("button", { name: "Work", exact: true }).click();
  await expect(history.getByRole("button", { name: /Books report/ }).getByRole("img", { name: "Bookstore" }))
    .toHaveCSS("width", "14px");
});
