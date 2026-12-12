import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { Folders } from "./folders";
import { openSecondTab } from "../../concurrent/tabs";

test("nested folders keep the moved chat searchable and preserve its URL", async ({
  page,
}, info) => {
  const workspace = new Workspace(page);
  const folders = new Folders(page);
  await workspace.open();
  await workspace.newConversation();
  const title = "Folder journey " + Date.now();
  await workspace.send(title);
  await expect(page).toHaveURL(/#\/chat\/(?!draft).+/);
  const url = page.url();
  const parent = "Reading " + Date.now();
  const child = "Orders";
  const peer = await openSecondTab(page);
  await expect(peer.editor).toBeVisible();
  await folders.create(parent);
  await folders.create(child, parent);
  await folders.moveChat(parent + " / " + child);
  await peer.page.bringToFront();
  const peerFolders = new Folders(peer.page);
  await expect(peerFolders.toggle(parent)).toBeVisible({ timeout: 20_000 });
  await peerFolders.expand(parent);
  await peerFolders.expand(child);
  await peerFolders.toggle(child).click();
  await expect(peerFolders.toggle(title)).toBeHidden();
  await peer.page.close();
  await expect(page).toHaveURL(url);
  await page.reload();
  const history = folders.history;
  await folders.expand(parent);
  await folders.expand(child);
  await expect(
    history.getByRole("button", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Chat options" })
    .click();
  await page
    .getByRole("menuitem", { name: "Move to folder", exact: true })
    .press("Enter");
  const filedPicker = page.getByRole("dialog", { name: "Move to folder" });
  await expect(filedPicker).toBeVisible();
  await expect(
    filedPicker.getByRole("button", { name: "Unfiled", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(filedPicker).toBeHidden();
  await info.attach("expanded-history", {
    body: await history.screenshot(),
    contentType: "image/png",
  });
  await folders.toggle(parent).click();
  await expect(
    history.getByRole("button", { name: title, exact: true }),
  ).toBeHidden();
  await history.getByRole("button", { name: "Search", exact: true }).click();
  await history.getByRole("textbox").fill(title);
  await expect(
    history.getByRole("button", { name: title, exact: true }),
  ).toBeVisible();
  await history.getByRole("textbox").press("Escape");
  await page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Chat options" })
    .click();
  const unfile = page.getByRole("menuitem", { name: "Remove from folder", exact: true });
  await expect(unfile.locator("svg.lucide-folder-output")).toHaveAttribute("aria-hidden", "true");
  await unfile.click();
  await page.reload();
  if ((await folders.toggle(parent).getAttribute("aria-expanded")) === "true")
    await folders.toggle(parent).click();
  await expect(
    history.getByRole("button", { name: title, exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(url);
  await expect(workspace.questions).toContainText(title);
});
