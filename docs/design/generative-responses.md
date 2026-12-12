# Rich agent responses

Exploration as of 12 December 2026. The goal is to give Tact’s agent replies the visual clarity of a well-edited report inside a conversation. Prose, headings and lists still have a place. An inventory answer could add a compact availability card and a branch table. A business briefing could put key figures above a trend chart and attach evidence to the relevant claims. A pronunciation control could play supplied audio or use a separately configured speech service.

Tact already has a React conversation UI, a streamed run lifecycle, and a structured answer with evidence. The local Bookstore Core exercises this with Python Deep Agents and LangGraph. Production Agent Core is a separate system. Any exploration starts from those boundaries and the existing [Core behavior](../../services/core/README.md) and [production integration notes](../release/integration.md).

## Reading the supplied comparison

The supplied research favored CopilotKit with AG-UI for Deep Agents integration, OpenUI for model-composed layouts, and A2UI for a shared UI specification. Those are judgments about different jobs. The comparison contains no head-to-head benchmark, visual quality evaluation, or evidence that one option fits Tact best. The examples below illustrate each option’s role and have not been run against Tact.

| Layer | What it supplies | Options in the comparison |
| --- | --- | --- |
| Agent runtime | Executes tools, manages state and produces answers | Python Deep Agents and LangGraph |
| Agent-to-client communication | Carries messages, progress, state and interactions | AG-UI, LangChain `useStream`, Tact’s existing stream |
| Response composition | Describes which components to show and what data they receive | OpenUI, A2UI, or application-defined blocks |
| Components and chat UI | Renders messages and supplies frontend building blocks | assistant-ui, AI Elements and shadcn/ui, or the existing Tact UI |
| Python-hosted UI | Presents a conversation or data app in its own frontend | Chainlit, Streamlit |
| Tool-supplied widgets | Associates a tool with an interface rendered by a compatible host | MCP Apps and the OpenAI Apps SDK |

The pasted proposal combines several layers in one example stack. FastAPI, Next.js, PostgreSQL and LangSmith represent serving, frontend hosting, persistence and observability choices in that example. They are independent of the question of how to render richer answers. AG-UI can carry UI payloads, and a renderer can also consume UI payloads over an existing transport when its embedding API supports that.

## Options and integration sketches

### CopilotKit with AG-UI

CopilotKit documents a Python Deep Agents integration. At a high level, an adapter exposes agent events and a frontend connects to that stream and renders registered components. The route is relevant if shared state, progress and approval interactions should be part of the UI integration. AG-UI supplies the event vocabulary. Component design and theme fit are separate work. CopilotKit documents a limit for Deep Agents on its open generative UI page, where the sandboxed HTML demo is unavailable for that integration. Check which features are included in the intended deployment and edition. [Deep Agents quickstart](https://docs.copilotkit.ai/deepagents/quickstart), [Open Generative UI](https://docs.copilotkit.ai/deepagents/generative-ui/open-generative-ui), [AG-UI protocol](https://github.com/ag-ui-protocol/ag-ui).

An example text event. A UI component would require separate data and rendering support.

```json
{"type":"TEXT_MESSAGE_CONTENT","messageId":"answer-1","delta":"Inventory is available."}
```

### OpenUI

OpenUI supports model-composed layouts from a shared component library. Its published examples include cards, tables, charts, callouts and follow-up controls. The agent needs instructions for the supported component language and the React renderer needs the matching library. The renderer can be embedded inside an existing chat shell. Evaluate malformed or partial output, styling control, and the compatibility of any optional gateway pieces separately from the renderer. [UI generation](https://www.openui.com/docs/build-agents/ui-generation), [Custom chat UI](https://www.openui.com/docs/build-agents/custom-chat-ui), [Component example](https://www.openui.com/cookbooks/document-comparison).

```jsx
import { Renderer } from "@openuidev/react-lang";

<Renderer response={generatedLayout} library={componentLibrary} isStreaming={pending} />
```

### A2UI

A2UI specifies declarative surfaces, component catalogs and updates. The backend produces messages for a shared catalog and the frontend needs a compatible renderer. Common controls come from the basic catalog. Confirm what the target renderer supports and whether charts, richer tables or other specialized components need extensions. Its value depends in part on whether multiple clients need the same descriptions. [Messages](https://a2ui.org/concepts/messages/), [Basic catalog](https://a2ui.org/reference/components/), [Client integration](https://a2ui.org/guides/client-integration/).

```json
{
  "version": "1.0",
  "createSurface": {
    "surfaceId": "inventory",
    "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
    "components": [{"id":"root","component":"Text","text":"Inventory is available."}]
  }
}
```

### assistant-ui

assistant-ui provides React chat primitives and a LangGraph runtime integration. A graph can associate structured UI data with an assistant message and the frontend maps the data to a registered view. This suits predictable displays such as inventory cards and order summaries. Broader composition needs its own description format and renderer. Evaluate fit with the existing transcript, especially message actions and scroll behavior. [LangGraph generative UI](https://www.assistant-ui.com/docs/runtimes/langgraph/generative-ui), [Tool UI](https://www.assistant-ui.com/docs/tools/tool-ui).

```python
from langgraph.graph.ui import push_ui_message

push_ui_message("inventory", {"available": 42}, message=assistant_message)
```

### AI Elements and shadcn/ui

The React components can supply polished message, source and tool presentations. The agent still needs to return usable facts or structured results. The frontend owns the mapping and can use individual components. Using AI SDK runtime hooks as well would require matching their expected stream. The AI Elements docs announce a move to shadcn/ui and give November 2026 as the planned deprecation date for the original project. Verify the maintained package or registry before adopting it. [AI Elements message component](https://elements.ai-sdk.dev/components/message), [AI Elements sources](https://elements.ai-sdk.dev/components/sources).

```jsx
// MessageResponse is a component installed into the frontend.
<MessageResponse>{answerMarkdown}</MessageResponse>
```

### Chainlit

Chainlit can host a Python chat UI connected to LangChain or LangGraph. That makes it useful for exploring what an agent can return with a short Python prototype. Bringing a promising design back into Tact would involve implementing the experience in React or deciding how to host the separate app and carry over chat behavior. [Chainlit LangChain integration](https://docs.chainlit.io/integrations/langchain).

```python
import chainlit as cl

await cl.Message(content=answer).send()  # Inside a message handler
```

### Streamlit

Streamlit supplies Python chat containers and data visualization components. It can prototype the information design of a chart or table directly from agent results. It runs its own UI, so a prototype gives evidence about which displays help users and limited evidence about how they will feel inside Tact’s transcript. [Streamlit API](https://docs.streamlit.io/develop/api-reference).

```python
import streamlit as st

with st.chat_message("assistant"):
    st.markdown(answer)
    st.line_chart(weekly_totals)
```

### LangChain’s native frontend SDK

The documented `useStream` path connects React to a compatible LangGraph Agent Server and exposes messages, values and subagent activity. It can supply data for viewing progress and delegation. Tact would still need components and rules for choosing their presentation. Introducing this client would require evaluating how its lifecycle matches Tact’s existing run behavior. [Deep Agents frontend overview](https://docs.langchain.com/oss/python/deepagents/frontend/overview).

```jsx
import { useStream } from "@langchain/react";

const run = useStream({ apiUrl: agentServerUrl, assistantId: "inventory" });
```

### OpenAI Apps SDK and MCP Apps

The public Apps SDK describes how ChatGPT hosts tool-associated MCP Apps widgets. Its optional React kit supplies UI components for those apps. The public docs do not establish which rendering stack ChatGPT uses for its own native replies. Ordinary MCP tool calls can return data for Tact to render. To render a tool’s MCP App itself, Tact would need a compatible host with an isolated iframe, resource loading, a widget bridge and authorization for allowed tool actions. [Build a ChatGPT UI](https://developers.openai.com/plugins/build/chatgpt-ui), [Apps SDK quickstart](https://developers.openai.com/plugins/build/app-quickstart).

```json
{"_meta":{"ui":{"resourceUri":"ui://inventory/summary"}}}
```

### Existing Tact transcript with typed blocks

A bounded option from the earlier discussion is to extend structured answers with a few typed blocks and render them with React components owned by the app. The agent can populate fields or select among known blocks, and the frontend controls their composition and styling. This keeps the scope small for known use cases and requires custom work for each new block or interaction. The shape below is illustrative. [LangChain structured output](https://docs.langchain.com/oss/python/langchain/structured-output).

```jsx
// Illustrative dispatch after validating the block.
if (block.kind === "inventory") return <InventoryCard data={block.data} />;
```

## What would need to work in Tact

1. **Answer content and data.** Identify which answers warrant a richer display. Give components validated facts, units, labels and evidence from the agent or underlying tools. Decide later whether the agent composes a layout or Tact chooses one based on the result.
2. **Rendering and streaming.** Keep readable text and sources available if a block is unknown, incomplete or fails. Verify first usable content, partial rendering, stable scroll and layout, final answer reconciliation, and how the display replays from saved history. Include older text-only chats, stopped runs, reconnects and regeneration in the evaluation.
3. **Visual and interaction quality.** Compare the same answers in English and Hebrew RTL, light and dark themes, and narrow and wide layouts. Try keyboard and screen reader access, chart equivalents, text selection, and reduced motion. Actual production-style examples will reveal more than component gallery screenshots.
4. **Actions and operations.** Read-only reports mainly need validated data and frontend rendering. Forms and actions introduce authenticated callbacks, authorization, approval and error handling. Evaluate what a dependency needs to run, including licensing, telemetry, hosting and version support, then confirm behavior with the real Core in staging before making any integration claims.

There is no selected framework or protocol. The main scope question is whether the initial product needs a few dependable response layouts, flexible model-generated composition, tool-provided widgets, or richer shared workflow state. Each involves a different amount of backend and frontend work.
