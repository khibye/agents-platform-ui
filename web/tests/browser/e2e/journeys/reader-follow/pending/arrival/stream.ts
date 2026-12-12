import type { Page } from "@playwright/test";

declare global {
  interface Window {
    emitActivityEvent?: (value: object) => void;
  }
}

/** Keep just this browser's fixture connection open between timed SSE records. */
export async function holdReply(page: Page) {
  await page.addInitScript(() => {
    const fetch = window.fetch.bind(window);
    window.fetch = (input, options) => {
      const url = input instanceof Request ? input.url : String(input);
      if (!url.includes("/v1/threads/control-fixture/events?"))
        return fetch(input, options);
      const body = new ReadableStream({
        start(controller) {
          window.emitActivityEvent = (value) =>
            controller.enqueue(
              new TextEncoder().encode(
                "data: " + JSON.stringify(value) + "\n\n",
              ),
            );
        },
      });
      return Promise.resolve(
        new Response(body, {
          headers: { "Content-Type": "text/event-stream" },
        }),
      );
    };
  });
}

export async function deliver(
  page: Page,
  type: "delta" | "final",
  text: string,
  sentAt?: number,
) {
  const payload = {
    sections: [{ order: 1, content: text, evidences: [] }],
    unresolved: [],
  };
  await page.evaluate((value) => window.emitActivityEvent!(value), {
    choices: [{ delta: { content: text } }],
    x_tact: {
      version: 1,
      type,
      thread_id: "control-fixture",
      run_id: "run-fixture",
      cursor: type === "final" ? 2 : 1,
      sent_at: sentAt,
      payload,
    },
  });
}
