import { services } from "../../config";
import { completionAddress } from "../../transport/address/endpoints";
import { HttpClient, ServiceError } from "../../transport/http/client";
import { FolderApi } from "../folders/api";
import { HistoryPages } from './history/pages';
import { readEvents } from "../../transport/parse/sse";
import { CommandIds } from "./commands";
import { historyIndex } from "../folders/domain/index";
import { snapshot, type Conversation } from "../schema/snapshot";

export class ChatApi {
  private commands = new CommandIds();
  private http = new HttpClient(services.core);
  readonly folders = new FolderApi(this.http);
  readonly history = new HistoryPages(this.http);

  private path(id: string) {
    return "/v1/threads/" + encodeURIComponent(id);
  }
  async index(tag?: string, signal?: AbortSignal) {
    const result = await this.http.conditionalJson(
      "/v1/threads?view=summary",
      tag,
      signal,
    );
    if (!result) return null;
    return { ...historyIndex(result.data), tag: result.tag };
  }
  async get(id: string, signal?: AbortSignal) {
    return snapshot(
      await this.http.json(this.path(id), "GET", undefined, signal),
    );
  }
  async metadata(c: Conversation, changes: object) {
    await this.patchMetadata(c, changes);
    return this.get(c.id);
  }
  patchMetadata(c: Conversation, changes: object) {
    return this.http.json(this.path(c.id), "PATCH", {
      revision: c.metadataRevision,
      ...changes,
    });
  }
  async delete(c: Conversation) {
    await this.http.json(
      this.path(c.id) + "?revision=" + c.metadataRevision,
      "DELETE",
    );
  }
  private change(c: Conversation, path: string, payload: object) {
    if (c.needsSnapshot || c.needsRevision > c.revision)
      throw new ServiceError(409);
    const url = this.path(c.id) + "/" + path;
    return this.commands.execute(url, payload, async (id) =>
      snapshot(
        await this.http.json(url, "POST", { request_id: id, ...payload }),
      ),
    );
  }
  enqueue(c: Conversation, data: object) {
    return this.change(c, "queue", { revision: c.queueRevision, ...data });
  }
  editMessage(
    c: Conversation,
    messageId: string,
    text: string,
    locale: string,
  ) {
    return this.change(
      c,
      "messages/" + encodeURIComponent(messageId) + "/edit",
      {
        text,
        locale,
        expected_revision: c.revision,
        run_id: c.runId,
        expected_run_version: c.runVersion,
      },
    );
  }
  control(c: Conversation, data: { action: string; queue_id?: string }) {
    return this.change(c, "control", {
      run_id: c.runId,
      ...(c.runVersion === null ? {} : { expected_run_version: c.runVersion }),
      ...(data.action === "steer" && data.queue_id
        ? { expected_queue_revision: c.queueRevision }
        : {}),
      ...data,
    });
  }
  async start(
    id: string,
    agent: { id: string; endpoint: string },
    text: string,
    locale: string,
    requestId: string,
    signal: AbortSignal,
  ) {
    const endpoint = completionAddress(
      agent.endpoint,
      services.core,
      services.agentOrigins,
      location.origin,
    );
    const client = new HttpClient(endpoint);
    const response = await client.stream(
      "",
      "POST",
      {
        thread_id: id,
        model: agent.id,
        messages: [{ role: "user", content: text }],
        stream: true,
        request_id: requestId,
        locale,
      },
      signal,
    );
    return this.events(response);
  }
  async watch(c: Conversation, signal: AbortSignal) {
    const query = new URLSearchParams({
      after: String(c.cursor),
      run_id: c.runId || "",
    });
    const response = await this.http.stream(
      this.path(c.id) + "/events?" + query,
      "GET",
      undefined,
      signal,
    );
    return this.events(response);
  }
  private events(response: Response) {
    if (
      !response.body ||
      !response.headers.get("content-type")?.includes("text/event-stream")
    )
      throw new Error("The agent returned an invalid stream.");
    return readEvents(response.body);
  }
}
