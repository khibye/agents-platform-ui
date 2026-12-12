import { writeFile } from "node:fs/promises";
import { expect, test } from "../../../../../coverage/fixture";
import type { Route } from "@playwright/test";
import { atBottom, position, populatedChat, readOlder } from "./geometry";
import { showCandidate, snapshot } from "../../../support/control-snapshot";

test("local send from an old marker glides to the physical bottom before network acknowledgement through final rendering", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const chat = await populatedChat(page);
  await readOlder(page);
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
  await chat.editor.fill(prompt);
  const frames = await chat.editor.evaluate(async (editor: HTMLTextAreaElement) => {
    const pane = document.querySelector(".transcript")!;
    const readingAnchor = pane.querySelector(".question")!;
    const before = pane.scrollHeight - pane.clientHeight - pane.scrollTop;
    const firstTop = readingAnchor.getBoundingClientRect().top;
    editor.form!.requestSubmit();
    const samples: { gap: number; anchorTravel: number }[] = [];
    for (let frame = 0; frame < 40; frame++) {
      await new Promise(requestAnimationFrame);
      samples.push({
        gap: pane.scrollHeight - pane.clientHeight - pane.scrollTop,
        anchorTravel: firstTop - readingAnchor.getBoundingClientRect().top,
      });
    }
    return { before, samples };
  });
  const request = await held.promise;
  try {
    const traversing = frames.samples.filter(({ gap }) => gap > 2 && gap < frames.before - 2);
    expect(traversing.length).toBeGreaterThanOrEqual(4);
    expect(traversing.every(({ anchorTravel }) => anchorTravel > 0)).toBe(true);
    expect(frames.samples.at(-1)!.gap).toBeLessThanOrEqual(2);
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

test("with reduced motion a local send settles on the first paint", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const chat = await populatedChat(page);
  await readOlder(page);
  await chat.editor.fill("Check Piranesi at West branch");
  const held = Promise.withResolvers<Route>();
  await page.route("**/v1/chat/completions", (route) => held.resolve(route), { times: 1 });
  const firstPaintGap = await chat.editor.evaluate(async (editor: HTMLTextAreaElement) => {
    editor.form!.requestSubmit();
    await new Promise(requestAnimationFrame);
    const pane = document.querySelector(".transcript")!;
    return pane.scrollHeight - pane.clientHeight - pane.scrollTop;
  });
  const request = await held.promise;
  try {
    expect(firstPaintGap).toBeLessThanOrEqual(2);
  } finally {
    await request.continue();
  }
});

test("the new message comes into view during a continuous send glide", async ({ page }) => {
  const thread = {
    ...snapshot("stopped", null),
    queue: [],
    messages: Array.from({ length: 18 }, (_, index) => ([
      { id: `prompt-${index}`, role: "user", content: `Previous question ${index}` },
      { id: `answer-${index}`, role: "assistant", content: "An earlier answer in this conversation." },
    ])).flat(),
  };
  await showCandidate(page, thread, undefined, "no-preference");
  const pane = page.locator(".transcript");
  const editor = page.locator(".writingDesk textarea");
  const prompt = Array.from({ length: 12 }, (_, index) =>
    `Follow up while the conversation moves. Note ${index + 1}.`,
  ).join("\n");
  const held = Promise.withResolvers<Route>();
  await page.route("**/v1/chat/completions", (route) => held.resolve(route), { times: 1 });
  await editor.fill(prompt);
  await pane.evaluate((node) => { node.scrollTop = node.scrollHeight - node.clientHeight - 550; });
  await expect.poll(async () => (await position(page)).gap).toBeGreaterThan(500);
  await editor.evaluate((input: HTMLTextAreaElement) => {
    const pane = document.querySelector(".transcript")!;
    const original = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop")!;
    let writes = 0;
    Object.defineProperty(pane, "scrollTop", {
      configurable: true,
      get: () => original.get!.call(pane),
      set(top: number) {
        writes++;
        original.set!.call(pane, top);
      },
    });
    const samples: {
      top: number; max: number; inView: boolean; opacity: number;
      writes: number; height: number; accepted: boolean;
    }[] = [];
    const probe = { frames: samples, done: false };
    Object.assign(window, { sendGlide: probe });
    input.form!.requestSubmit();
    function sample() {
      const message = pane.querySelector('[data-turn-anchor="next"]');
      const inView = Boolean(message &&
        message.getBoundingClientRect().top < pane.getBoundingClientRect().bottom - 2);
      samples.push({
        top: pane.scrollTop,
        max: pane.scrollHeight - pane.clientHeight,
        inView,
        opacity: message ? Number(getComputedStyle(message).opacity) : 0,
        writes,
        height: input.getBoundingClientRect().height,
        accepted: message !== null,
      });
      writes = 0;
      if (samples.length < 55) requestAnimationFrame(sample);
      else {
        Reflect.deleteProperty(pane, "scrollTop");
        probe.done = true;
      }
    }
    requestAnimationFrame(sample);
  });
  const request = await held.promise;
  await expect.poll(async () => (await position(page)).gap).toBeLessThan(460);
  await page.route("**/v1/threads/control-fixture", (state) =>
    state.fulfill({ json: {
      ...thread,
      revision: 1,
      messages: [...thread.messages, { id: "next", role: "user", content: prompt }],
    }}),
  );
  await request.fulfill({ contentType: "text/event-stream", body: "data: [DONE]\n\n" });
  await expect(pane.locator('[data-turn-anchor="next"]')).toBeVisible();
  await page.waitForFunction(() => Reflect.get(window, "sendGlide").done);
  const frames = await page.evaluate(() => {
    const { frames } = Reflect.get(window, "sendGlide") as {
      frames: {
        top: number; max: number; inView: boolean; opacity: number;
        writes: number; height: number; accepted: boolean;
      }[];
    };
    return frames;
  });
  const entering = frames.filter(({ inView, opacity, top, max }) =>
    inView && opacity > 0.08 && opacity < 0.96 && max - top > 8,
  );
  expect(entering.length).toBeGreaterThanOrEqual(2);
  expect(entering.at(-1)!.top).toBeGreaterThan(entering[0]!.top);
  const collapsing = frames.filter((frame, index) =>
    frame.accepted && frame.max - frame.top > 8 &&
    index > 0 && frames[index - 1].height - frame.height > 1,
  );
  expect(collapsing.length).toBeGreaterThanOrEqual(2);
  expect(Math.max(...collapsing.map(frame => frame.writes))).toBeLessThanOrEqual(1);
  await atBottom(page);
});

test("an acknowledged send moves existing rows when a short transcript has no scroll range", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1000 });
  const thread = {
    ...snapshot("stopped", null),
    queue: [],
    messages: [
      { id: "previous", role: "user", content: "The previous question." },
      { id: "answer", role: "assistant", content: "The previous answer." },
    ],
  };
  await showCandidate(page, thread, undefined, "no-preference");
  const editor = page.locator(".writingDesk textarea");
  const prompt = "Follow up on that.";
  await page.route("**/v1/chat/completions", async (route) => {
    await page.route("**/v1/threads/control-fixture", (state) =>
      state.fulfill({ json: {
        ...thread,
        revision: 1,
        messages: [...thread.messages, { id: "next", role: "user", content: prompt }],
      }}),
    );
    await route.fulfill({ contentType: "text/event-stream", body: "data: [DONE]\n\n" });
  }, { times: 1 });
  await editor.fill(prompt);
  const distance = await position(page);
  expect(distance.gap).toBe(0);
  const frames = await editor.evaluate(async (input: HTMLTextAreaElement) => {
    const previous = document.querySelector('[data-turn-anchor="previous"]')!;
    const before = previous.getBoundingClientRect().top;
    input.form!.requestSubmit();
    const samples = [];
    for (let frame = 0; frame < 45; frame++) {
      await new Promise(requestAnimationFrame);
      samples.push({
        top: previous.getBoundingClientRect().top,
        accepted: document.querySelector('[data-turn-anchor="next"]') !== null,
      });
    }
    return { before, samples };
  });
  await expect(page.locator('[data-turn-anchor="next"]')).toBeVisible();
  const after = frames.samples.at(-1)!.top;
  expect(frames.before - after).toBeGreaterThan(20);
  expect(frames.samples.filter(({ top, accepted }) =>
    accepted && top < frames.before - 2 && top > after + 2,
  ).length).toBeGreaterThanOrEqual(4);
});

test("early reply layout growth keeps following through the last part of a send", async ({ page }) => {
  const thread = {
    ...snapshot("stopped", null),
    queue: [],
    messages: Array.from({ length: 15 }, (_, index) => ([
      { id: `question-${index}`, role: "user", content: `Earlier message ${index}` },
      { id: `answer-${index}`, role: "assistant", content: "A previous reply." },
    ])).flat(),
  };
  await showCandidate(page, thread, undefined, "no-preference");
  await atBottom(page);
  const editor = page.locator(".writingDesk textarea");
  const pane = page.locator(".transcript");
  await page.route("**/v1/chat/completions", async (route) => {
    await page.route("**/v1/threads/control-fixture", (state) => state.fulfill({ json: {
      ...thread,
      revision: 1,
      messages: [...thread.messages, { id: "next", role: "user", content: "A follow-up." }],
    }}));
    await route.fulfill({ contentType: "text/event-stream", body: "data: [DONE]\n\n" });
  }, { times: 1 });
  await editor.fill("A follow-up.");
  await editor.evaluate((input: HTMLTextAreaElement) => input.form!.requestSubmit());
  await expect(pane.locator('[data-turn-anchor="next"]')).toBeVisible();
  const samples = await pane.evaluate(async (node) => {
    const edge = () => node.scrollHeight - node.clientHeight;
    // Let the temporary edge settle, then simulate a new block of reply
    // content changing the scroll range in its own layout commit.
    for (let frame = 0; frame < 40 && edge() - node.scrollTop > 1; frame++)
      await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const from = node.scrollTop;
    const reply = document.createElement("div");
    reply.style.height = "180px";
    node.append(reply);
    const target = edge();
    const travel = [];
    for (let frame = 0; frame < 24; frame++) {
      await new Promise(requestAnimationFrame);
      travel.push(node.scrollTop - from);
    }
    reply.remove();
    return { travel, distance: target - from };
  });
  expect(samples.distance).toBeCloseTo(180, 0);
  expect(samples.travel.filter((travel) => travel > 2 && travel < samples.distance - 2).length)
    .toBeGreaterThanOrEqual(5);
  expect(samples.travel[0]).toBeLessThan(18);
  expect(samples.travel.at(-1)).toBeCloseTo(samples.distance, 0);
});

test("returning to older messages during generation holds the reading position through the final answer", async ({
  page,
}) => {
  const chat = await populatedChat(page);
  await atBottom(page);
  await chat.send("Check Piranesi at West branch");
  await expect(page.locator(".live").last()).toBeVisible();
  await atBottom(page);
  await readOlder(page);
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
  await readOlder(page);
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
  await page.getByRole("button", { name: "Stop chat" }).click();
  await expect(
    page.getByRole("button", { name: "Continue chat" }),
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
