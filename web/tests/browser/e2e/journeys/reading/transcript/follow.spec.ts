import { writeFile } from "node:fs/promises";
import { expect, test } from "../../../../../coverage/fixture";
import type { Route } from "@playwright/test";
import { atBottom, position, populatedChat } from "./geometry";

test("local send from an old marker follows the physical bottom before network acknowledgement through final rendering", async ({
  page,
}) => {
  const chat = await populatedChat(page);
  await page.locator(".turnMarks button").first().click();
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toBeVisible();
  const old = await position(page);
  expect(old.gap).toBeGreaterThan(150);
  const held = Promise.withResolvers<Route>();
  await page.route("**/v1/chat/completions", (route) => held.resolve(route), {
    times: 1,
  });
  const prompt =
    "Check Piranesi at West branch\n" +
    "Please use the current inventory.\n".repeat(14);
  await chat.send(prompt);
  const request = await held.promise;
  try {
    await atBottom(page);
  } finally {
    await request.continue();
  }
  await expect(chat.questions.last()).toHaveText(prompt.trim());
  await expect(page.locator(".live").last()).toBeVisible();
  await atBottom(page);
  await expect(page.locator(".streamingAnswer")).toBeVisible();
  await atBottom(page);
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/west\/piranesi/,
  );
  await atBottom(page);
});

test("returning to older messages during generation holds the reading position through the final answer", async ({
  page,
}) => {
  const chat = await populatedChat(page);
  await atBottom(page);
  await chat.send("Check Piranesi at West branch");
  await expect(page.locator(".live").last()).toBeVisible();
  await atBottom(page);
  await page.locator(".turnMarks button").first().click();
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toBeVisible();
  const earlier = await position(page);
  expect(earlier.gap).toBeGreaterThan(150);
  await expect(page.locator(".streamingAnswer")).toBeAttached();
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/west\/piranesi/,
  );
  const finished = await position(page);
  expect(Math.abs(finished.top - earlier.top)).toBeLessThanOrEqual(2);
  expect(Math.abs(finished.anchor - earlier.anchor)).toBeLessThanOrEqual(2);
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toBeVisible();
});

test("queueing and editing retain an older reading anchor while explicit steering follows delivery immediately", async ({
  page,
}) => {
  const chat = await populatedChat(page);
  await chat.send("Check Piranesi at West branch");
  await page.locator(".turnMarks button").first().click();
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toBeVisible();
  const older = await position(page);
  const original = "Check the West branch again";
  await chat.send(original);
  await expect(page.locator(".queue")).toContainText(original);
  expect(
    Math.abs((await position(page)).anchor - older.anchor),
  ).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Stop conversation" }).click();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit queued message" }).click();
  await expect(chat.editor).toHaveValue(original);
  const revised = "Check Piranesi at North branch instead";
  await chat.send(revised);
  await expect(page.locator(".queue")).toContainText(revised);
  expect(
    Math.abs((await position(page)).anchor - older.anchor),
  ).toBeLessThanOrEqual(2);
  const held = Promise.withResolvers<Route>();
  await page.route("**/v1/threads/*/control", (route) => held.resolve(route), {
    times: 1,
  });
  await page.getByRole("button", { name: "Steer now" }).click();
  const request = await held.promise;
  try {
    await atBottom(page);
  } finally {
    await request.continue();
  }
  await expect(chat.questions.last()).toHaveText(revised);
  await expect(page.locator(".streamingAnswer")).toBeVisible();
  await atBottom(page);
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/north\/piranesi/,
  );
  await atBottom(page);
});

test("near the bottom, sending hi follows the clarification text without leaving a jump button", async ({
  page,
}, info) => {
  const chat = await populatedChat(page);
  await page.locator(".transcript").evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight - 20;
  });
  await expect.poll(async () => (await position(page)).gap).toBeGreaterThan(8);
  await chat.send("hi");
  await expect(chat.questions.last()).toHaveText("hi");
  await atBottom(page);
  const answer = page.locator(".transcript .answer").last();
  await expect(answer).toHaveText("Which book would you like me to look up?");
  await atBottom(page);
  const dock = await page.locator(".writingDesk").boundingBox(),
    reply = await answer.boundingBox();
  expect(reply!.y + reply!.height).toBeLessThanOrEqual(dock!.y + 1);
  const screenshot = info.outputPath("clarification-at-bottom.png");
  await page.screenshot({
    path: screenshot,
    animations: "disabled",
    caret: "hide",
  });
  await info.attach("clarification-at-bottom", {
    path: screenshot,
    contentType: "image/png",
  });
  const geometry = info.outputPath("clarification-geometry.json");
  await writeFile(
    geometry,
    JSON.stringify(
      { ...(await position(page)), answer: reply, composer: dock },
      null,
      2,
    ),
  );
  await info.attach("clarification-geometry", {
    path: geometry,
    contentType: "application/json",
  });
});
