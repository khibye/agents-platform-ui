import type { Page } from "@playwright/test";

export type Action = {
  name: string;
  description: string;
  args: Record<string, unknown>;
  display?: { title: string; subtitle?: string; fields?: object[] };
};
export type Review = {
  id: string;
  revision: number;
  action_requests: Action[];
  review_configs: { action_name: string; allowed_decisions: string[] }[];
};

const id = "control-fixture";
const queued = [
  "Check the North branch",
  "Check weekend pickup",
  "Show me another edition",
];

export function snapshot(
  state: "approval" | "stopped" | "running",
  interrupt: Review | null,
) {
  return {
    id,
    title: "Review request",
    agent_id: "bookstore",
    archived: false,
    bookmarks: [],
    last_message_at: 1764162000000,
    metadataRevision: 0,
    messages: [] as { id: string; role: string; content: string }[],
    queue_revision: 0,
    cursor: 0,
    queue:
      state === "stopped"
        ? queued.map((text, index) => ({
            id: "q" + index,
            text,
            editing: false,
          }))
        : [],
    run: {
      id: "run-fixture",
      status: state,
      partial: "",
      progress: [] as string[],
      interrupt,
      error: null,
    },
  };
}

export async function showCandidate(
  page: Page,
  conversation: ReturnType<typeof snapshot>,
  locale = { language: "en", appearance: "light" },
  reducedMotion: "reduce" | "no-preference" = "reduce",
) {
  await page.emulateMedia({ reducedMotion });
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (r) => r.fulfill({ json: { threads: [conversation] } }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads/" + id,
    (r) => r.fulfill({ json: conversation }),
  );
  await page.route("**/v1/preferences", (r) =>
    r.fulfill({ json: { ...locale, revision: 0 } }),
  );
  await page.goto("/#chat/" + id);
}

export function review(actions: Action[]): Review {
  return {
    id: "int-fixture",
    revision: 3,
    action_requests: actions,
    review_configs: actions.map(({ name }) => ({
      action_name: name,
      allowed_decisions: ["approve", "edit", "reject"],
    })),
  };
}
