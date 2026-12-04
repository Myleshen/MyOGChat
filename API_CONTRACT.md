# MyOGChat — API & Implementation Contract

**This file is the single source of truth for backend and frontend. Follow it exactly.
If something is ambiguous, prefer the simpler interpretation that keeps this contract stable.**

Base URL: `/api`. All JSON. All times unix **milliseconds**. All money in
**micro-dollars** (1/1,000,000 of a USD) as integer `cost_micros`.

## 1. Auth

Shared-token login. Cookie-based, stateless.

- `POST /api/login` — body `{"token": "<secret>"}`. Constant-time compare against
  `MYOGCHAT_AUTH_TOKEN`. On success: `204` + `Set-Cookie`.
  On failure: `401 {"error":"invalid token"}`.
- `POST /api/logout` — clears cookie. `204`.
- `GET /api/me` — `204` if authed, else `401`. (Frontend gates on this.)

Cookie: name `myogchat`, value = `base64url(expiryUnix|hmacSHA256(expiryUnix, sha256(MYOGCHAT_AUTH_TOKEN)))`,
`HttpOnly`, `SameSite=Lax`, `Path=/`, 30-day expiry. Set `Secure` attribute only
when `X-Forwarded-Proto: https` or request TLS. Middleware protects every `/api/*`
route except `/api/login`. Static files (`/`, app assets) are public — the SPA
itself shows the login screen when `/api/me` returns 401.

## 2. Data model (SQLite)

```sql
CREATE TABLE IF NOT EXISTS conversations (
  id         TEXT PRIMARY KEY,          -- UUID v4; also sent as x-opencode-session
  title      TEXT NOT NULL DEFAULT '',
  model      TEXT NOT NULL,             -- model id, e.g. "kimi-k2.7-code"
  effort     TEXT,                      -- NULL, or none|low|medium|high|xhigh|max
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id                TEXT PRIMARY KEY,
  conversation_id   TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role              TEXT NOT NULL,      -- 'user' | 'assistant'
  content           TEXT NOT NULL,
  reasoning         TEXT,               -- chat-dialect reasoning_content (may be NULL)
  model             TEXT,               -- set on assistant messages
  prompt_tokens     INTEGER,
  completion_tokens INTEGER,
  cached_tokens     INTEGER,
  cost_micros       INTEGER,
  created_at        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_convo ON messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_convos_updated ON conversations(updated_at DESC);
```

Enable `PRAGMA journal_mode=WAL` and `PRAGMA foreign_keys=ON`.

## 3. REST endpoints

### `GET /api/models`
Returns the **static registry** (§5) as JSON array, sorted by `output_per_m` ascending:
```json
[{"id":"kimi-k2.7-code","name":"Kimi K2.7 Code","dialect":"chat","effort":false,
  "input_per_m":0.95,"output_per_m":4.0,"cache_read_per_m":0.19,
  "cost_tracked":true}]
```
(Fields `tier_*` and peak-pricing internals are NOT exposed.) Registry entries
carry `"cost_tracked":true`. Per-user custom-provider models (§22) are appended
after them with `"provider":"<slug>"`, `"dialect":"chat"` and
`"cost_tracked":false`.

### `GET /api/conversations`
`[{"id","title","model","effort","created_at","updated_at"}]`, `updated_at` DESC.

### `POST /api/conversations`
Body `{"model":"kimi-k2.7-code","effort":"medium","reuse_empty":true}`.
`effort` only allowed for responses-dialect models; reject otherwise with `400`.
Generates UUIDv4 id. Returns the created conversation object. `201`.

With `"reuse_empty": true` (5.10) the server first looks for a reusable draft
(the caller's empty, untitled, unpinned conversation with no messages in the
same project scope) and returns it with **`200`** instead of creating a row
(see §8.3). Without the flag, or when no draft exists, the `201` create is
unchanged.

### `GET /api/conversations/{id}`
`{"id","title","model","effort","created_at","updated_at","messages":[...]}`
with messages ascending by `created_at` (full message rows as in §2, snake_case).
`404` if unknown.

### `PATCH /api/conversations/{id}`
Body may contain `title` (string, ≤200 chars), `model` (valid registry id),
`effort` (valid for the conversation's dialect), `project_id` (string to move,
`""`/`null` to unfile), `pinned` (bool — feature B, see §18), and `agent_mode`
(bool — §3.8). Updates
`updated_at`. Returns updated conversation (without messages).

### `DELETE /api/conversations/{id}` → `204`.

### `POST /api/conversations/{id}/fork` — continue from here

Body `{"message_id": "<id>"}`. Copies the conversation's messages from the
beginning **up to and including** `message_id` into a **new conversation owned
by the caller**; nothing after that message is copied.

- `201` `{"id":"<new conv id>","title":"<source title> — fork","message_count":N}`
  — `message_count` is the number of copied messages (1 … 5000). An untitled
  source yields `Untitled — fork`; the base is truncated so the whole title stays
  within the 200-rune `PATCH` cap.
- `400` — missing/empty `message_id` or a malformed body.
- `404` — the conversation is unknown or not the caller's, or the message does
  not belong to that conversation (indistinguishable, never `403`).
- `413` `{"error":"conversation too large to fork"}` — the copied set would
  exceed **5,000** messages. Nothing is written.
- The new conversation keeps the source's `project_id`, `model`, `effort` and
  `agent_mode` and belongs to the same user. It is **not** pinned.
- Messages are copied as **new rows with new ids**, every persisted field kept
  (role, content, reasoning, model, tokens, cost, duration, `tools`, `images`,
  `attachments`, `artifacts`) and the source `created_at` preserved, so order
  and timings survive.
- Attachment / image / artifact references are copied **as references**: the
  underlying rows and bytes are shared, never duplicated (they are scoped to the
  user, and artifact downloads stay owner-only).
- No upstream call of any kind and no title generation.
- An agent-mode fork gets a **fresh, empty workspace** — nothing is copied from
  `sandbox/agent/<user>/<conv>`; the transcript is context, not files.


### `POST /api/conversations/{id}/messages` — chat (SSE)

Body: `{"content":"<user text>"}` (non-empty, ≤100 KB).

Server flow:
1. Validate conversation + content. Insert user message.
2. Load full history (user/assistant messages, `role`+`content` only).
3. Call upstream via the dialect adapter for the conversation's model, with headers
   `Authorization: Bearer $OPENCODE_API_KEY`, `x-opencode-session: <conversation id>`,
   `User-Agent: myogchat/1.0`. **Since 5.7 the reply runs detached**: a client
   disconnect, reload, or tab close does NOT abort it — the job finishes and
   persists. An explicit stop (§3.7) or a shutdown cancels it (nothing is
   persisted for a stopped reply; the Retry affordance covers it).
4. Stream normalized SSE to the client as upstream events arrive.
5. On completion: insert assistant message (content, reasoning, usage, cost_micros),
   bump conversation `updated_at`.
6. **Auto-title**: when the conversation `title` is still empty, make ONE
   non-streaming chat-dialect call on the **caller's resolved key** to the cheap
   Go model `glm-5.3-flash`. It starts as soon as the job's history is
   loaded and runs **in parallel with the reply**, so a slow title never delays
   `done`:
   messages = `[{"role":"user","content":"Write a 3-6 word chat title for this conversation. Reply with the title only, no quotes, no punctuation at the end.\n\nUser: <first user msg, truncated to 400 chars>"}]`,
   `max_tokens: 64` (a short title plus headroom), no tools, no streaming, on a
   context detached from the job and bounded by a 30 s timeout. If the model
   returns no text, the call is retried once with `max_tokens: 256` before the
   truncated prompt is used. The model must
   not reason: reasoning tokens are billed inside `max_tokens`, which is how
   `mimo-v2.6-flash` sometimes spent the budget thinking and returned empty
   content. Sanitize to one line ≤80
   chars. On any failure (no key, non-2xx, timeout, empty reply) use the first 40
   chars of the first user message — a title failure never fails the reply. The
   title is persisted only while the conversation still has none, so it never
   overwrites a rename. `done` carries the title when it has already landed;
   otherwise `done` goes out immediately and the write happens afterwards.

**SSE wire format** (`Content-Type: text/event-stream`, `Cache-Control: no-cache`);
each event is `event: <type>\ndata: <json>\n\n`, plus `: keepalive\n\n` comment
every 15 s while waiting on upstream:

| event | data JSON | when |
|---|---|---|
| `meta` | `{"message_id":"…","model":"…"}` | first, before any upstream call output |
| `reasoning` | `{"delta":"…"}` | reasoning tokens (chat dialect only) |
| `text` | `{"delta":"…"}` | visible assistant text |
| `tool` | `{"name":"…","status":"running\|done\|error","summary":"…","args":"…","output":"…","error":"…","duration_ms":N,"truncated":bool}` | one or more per tool call (Phase 2.4, extended 4.1): `args` on `running`, `output` on `done`, `error` on failure; oversized args/output are UTF-8-truncated (`truncated:true`) |
| `usage` | `{"prompt_tokens":N,"completion_tokens":N,"cached_tokens":N,"cost_micros":N}` | after final upstream usage |
| `done` | `{"message_id":"…","title":"…"}` | successful end; `title` only if newly set |
| `error` | `{"message":"…"}` | any failure (upstream HTTP status + first 200 chars of body, or local error); stream ends |

### 3.7 Detached generation (5.7)

Each reply is a per-conversation **job** owned by the server, not the HTTP
request. One running job per conversation (a second `POST …/messages` or
`/regenerate` while one is running returns `409`); a small global/per-user cap
returns `429`. Jobs live in memory only. A terminal job is kept for a short grace
period so a reload can observe its result.

- `GET /api/conversations/{id}/generation` — owner-scoped snapshot (404 if the
  conversation is not the caller's):
  ```json
  {"conversation_id":"…","active":true,"status":"running","message_id":"…",
   "model":"…","title":"…","content":"…","reasoning":"…",
   "tools":[{"name":"…","status":"done","…":0}],
   "usage":{"prompt_tokens":0,"completion_tokens":0,"cached_tokens":0,
            "reasoning_tokens":0,"cost_micros":0,"duration_ms":0}}
  ```
  `status` is `running` | `done` | `error` | `stopped`, or `none` when the
  conversation has no (recent) job (`active:false`). An **agent** job additionally
  reports `status:"queued"` and carries the `agent` block — see §3.8.
  `content`/`reasoning` are the accumulated text so far; a client re-attaches
  after a reload by polling this endpoint and re-rendering the live bubble from
  the snapshot. `usage` is absent until the final upstream usage.
- `POST /api/conversations/{id}/generation/stop` → `204` cancels the running
  reply (like a client Stop); `404` when nothing is generating. Nothing is
  persisted for a stopped reply — except an agent job, which persists its partial
  reply (§3.8).

The SPA keeps a per-conversation map of active generations: navigation never
aborts a reply, a sidebar spinner/“N generating” chip marks background jobs, and
a background completion raises a one-line toast.

### 3.8 Agent mode (5.12)

Opt-in **per conversation** (`agent_mode`); ordinary chats are unchanged. An
agent conversation gets a 60-minute job, 60 tool rounds, a persistent sandbox
workspace and a per-user queue. Design: `docs/5.12-agent-mode.md`.

Conversation JSON gains `agent_mode` (bool, default `false`):

```json
{"id":"…","title":"…","model":"…","effort":null,"project_id":null,
 "pinned":false,"agent_mode":false,"created_at":0,"updated_at":0}
```

- `PATCH /api/conversations/{id}` `{"agent_mode": true|false}` → `200`
  Conversation; `404` when the conversation is not the caller's.
- `POST /api/conversations` `{"agent_mode": true}` also accepts the flag.

`POST /api/conversations/{id}/messages` in an agent conversation:

| state | response |
|---|---|
| idle | `200 text/event-stream` — unchanged SSE (§3) |
| the caller already has an agent job running | `202 {"queued":true,"position":1}` — 1-based FIFO position; the user message is stored immediately |
| this conversation is running **or** queued | `409 {"error":"a reply is already generating in this conversation"}` |
| under 1 GiB free on the sandbox filesystem | `507 {"error":"not enough disk space on the server to start an agent workspace"}` |

Budgets: 60 min per job (wall clock, tools included), 60 steps (tool rounds),
10 min per upstream call, 10 min per tool call. **One agent job per user at a
time for sends**, across all of that user's conversations; further sends wait in
a server-side FIFO queue. The process-wide/per-user detached-reply caps still
apply (`429`). Regenerate in an agent conversation runs as an agent job but is
not queued.

Generation snapshot — `GET /api/conversations/{id}/generation`:

```jsonc
// queued send (no job yet; synthesised from the queue)
{"conversation_id":"…","active":true,"status":"queued","model":"…",
 "agent":{"enabled":true,"step":0,"max_steps":60,"queued":true,"queue_position":1}}
// running agent job
{"conversation_id":"…","active":true,"status":"running","message_id":"…","model":"…","content":"partial…",
 "agent":{"enabled":true,"step":3,"max_steps":60,"queued":false,"queue_position":0}}
```

`status` ∈ `none` | `queued` | `running` | `done` | `error` | `stopped`. The
`agent` block is present **only** for agent jobs: `step` is the current 1-based
tool round, `max_steps` is 60, and `queued`/`queue_position` describe a waiting
send.

`POST /api/conversations/{id}/generation/stop` → `204`: a running agent job is
cancelled and its **partial reply is persisted** (content, reasoning, tool
activity, images, artifacts; no usage); a queued send is removed from the queue.
`404` when there is neither.

A job that ends in a **terminal failure** (upstream/stream error, a stream that
closes without usage, a timeout) persists the same partial row for an agent job
before the `error` frame; a normal chat persists nothing and an empty run stores
no row.

Workspace endpoints (owner-scoped; works even when `agent_enabled` is off):

- `GET /api/me/agent/workspaces` →
  `[{"conversation_id","title","bytes","updated_at"}]` — the caller's agent
  conversations whose directory exists on disk, via `ListAgentConversations`
  (`updated_at` DESC). `bytes` is the walked tree size; `updated_at` is the
  directory mtime in unix milliseconds.
- `DELETE /api/conversations/{id}/workspace` → `204`, idempotent (a conversation
  with no directory still answers `204`); `404` when the conversation is not the
  caller's.

Workspace on the host:
`~/.local/share/myogchat/sandbox/agent/<userID>/<convID>`, bind-mounted rw at
`/work` and kept between calls. Default quota **5 GiB per user** over the whole
`agent/<userID>` tree (`MYOGCHAT_AGENT_QUOTA_BYTES`, `0` disables); over quota a
tool call is refused before running with an `ErrQuotaExceeded` message. The
quota measurement is cached for 60 s. A conversation workspace idle for 7 days
is removed by the hourly janitor, and deleting the conversation removes its
workspace with it. Artifact caps are unchanged (10 MB per file,
25 MB total, 20 files per call); only files produced by each call are harvested
and byte-identical content in the same conversation reuses the existing
artifact (SHA-256).

Settings:

- `GET`/`PATCH /api/settings` (admin) gain `"agent_enabled": true` — the global
  kill switch, default on. When off, agent conversations reply as ordinary
  chats (nothing is refused or lost).
- `GET /api/auth/me` also returns `agent_enabled` (alongside `tools_enabled`);
  the canonical field list is §9.3. Every user's SPA uses it to show why the
  per-conversation toggle has no effect.

## 4. Upstream adapters (internal, `internal/upstream`)

Four adapters emit a common channel of:
```go
type Event struct {
    Kind  string // "reasoning" | "text" | "usage" | "error"
    Delta string
    Usage *Usage // prompt_tokens, completion_tokens, cached_tokens, reasoning_tokens
    Err   error
}
```

The dialogs and their mapping gaps are described in
[`docs/6.4-upstream-dialects.md`](docs/6.4-upstream-dialects.md).

**Custom providers (§22).** `Params.BaseURL` overrides the OpenCode base for one
request. When it is set the adapters post to `<BaseURL>/chat/completions` with
`Authorization: Bearer <key>` and `User-Agent: myogchat/1.0`, and **do not send
`x-opencode-session`** (that header belongs to OpenCode). Custom models are
chat-dialect only; the internal helpers (auto-title, project memory, image-prompt
enhancement, OCR vision) keep bare OpenCode ids and never use a custom base.
A custom-provider stream must deliver its first byte within 60 s or the call
fails with `provider did not respond within 60s (model "<id>"); the model may
not be available — try another model`; the deadline is stopped by the first byte,
so it never bounds the rest of the reply. OpenCode turns have no such deadline.

**chat dialect** → `POST https://opencode.ai/inference/go/openai/v1/chat/completions`:
`{"model":…, "messages":[{"role","content"}…], "stream":true,
"stream_options":{"include_usage":true}}`. Parse `chat.completion.chunk` lines:
`choices[0].delta.reasoning_content` → reasoning; `choices[0].delta.content` →
text; final chunk with empty `choices` carries `usage` (`prompt_tokens`,
`completion_tokens`, `prompt_tokens_details.cached_tokens`).

**responses dialect** → `POST https://opencode.ai/inference/go/openai/v1/responses`:
`{"model":…, "input":[{"role","content"}…], "store":false, "stream":true,
"max_output_tokens":<budget>, "reasoning":{"effort":<effort or "medium">,
"summary":"auto"}}`. Parse SSE events: `response.output_text.delta` (`delta`
field) → text; `response.reasoning_summary_text.delta` → reasoning (may never
fire); `response.completed` → `response.usage` mapped as
`prompt_tokens=input_tokens`, `completion_tokens=output_tokens`,
`cached_tokens=input_tokens_details.cached_tokens`.

**anthropic dialect** → `POST https://opencode.ai/inference/go/anthropic/v1/messages`.
Headers: `x-api-key: <key>` **and** `Authorization: Bearer <key>` (the gateway
accepts either; both are sent), `anthropic-version: 2023-06-01`,
`Accept: text/event-stream`, plus the common `x-opencode-session` /
`User-Agent`. Body:
`{"model":…, "max_tokens":<budget>, "stream":true, "system":<context + project
instructions>, "messages":[{"role","content":[blocks]}], "temperature":?,
"tools":?}`. Content blocks are `text`, `image` (`{"source":{"type":"base64",
"media_type","data"}}`) and `tool_use` (`{id,name,input}`); a stored tool round
replays as the assistant's `tool_use` blocks followed by a **user** turn of
`tool_result` blocks (`{tool_use_id, content}`). Tools are flat
`{name, description, input_schema}`. Parse SSE: `message_start` (input/cache-read
usage), `content_block_start` (first text/thinking chunk, `tool_use` id+name),
`content_block_delta` (`text_delta`, `thinking_delta`, `input_json_delta`),
`message_delta` (cumulative output tokens), `message_stop`, `error`; `ping` is
ignored.

**google dialect** → `POST https://opencode.ai/inference/go/google/v1beta/models/{model}:streamGenerateContent?alt=sse`.
Headers: `Authorization: Bearer <key>` (the gateway also accepts
`x-goog-api-key`), plus the common `x-opencode-session` / `User-Agent`. Body:
`{"contents":[{"role":"user"|"model","parts":[…]}], "systemInstruction":{"parts":[{"text"}]},
"generationConfig":{"maxOutputTokens":<budget>, "temperature":1.0,
"thinkingConfig":{"includeThoughts":true,"thinkingBudget":?}},
"tools":[{"functionDeclarations":[…]}]}`. Parts are `text`, `inlineData`
(raw base64 + mimeType), `functionCall` (`{name,args}`) and `functionResponse`
(`{name,response:{result}}`); a `functionCall` part also carries the opaque
`thoughtSignature` Gemini returned with it, echoed back on the same part in every
follow-up and replayed request (Google rejects a tool turn without it). Google
matches responses by **name**, so call ids are synthesized locally. Parse either
SSE `data:` objects or a chunked JSON
array of `GenerateContentResponse`: `candidates[].content.parts[]` (`text`,
`thought:true` → reasoning, `functionCall`), `usageMetadata`
(`candidatesTokenCount + thoughtsTokenCount` → `completion_tokens`), and an
`error` object mid-stream.

**Output budget.** The server sends one budget for every turn
(`turnMaxTokens = 8192`, `internal/server`) as `Params.MaxTokens`; the responses,
anthropic and google adapters put it in `max_output_tokens` / `max_tokens` /
`generationConfig.maxOutputTokens`. The chat-completions dialect sends no cap.
Direct adapter callers that set none fall back to 4096
(`defaultMaxTokens`).

All four: 5-minute overall timeout, non-2xx → `error` event with status + body snippet.

Endpoints and credentials (checked live 2026-11-01):

- **Canonical base**: `https://opencode.ai/inference/go/openai/v1` for both
  dialects. The legacy `https://opencode.ai/zen/go/v1` still routes to the same
  backend but is no longer used.
- **Key check** (§9.7): `GET https://opencode.ai/inference/go/v1/models` with the
  key as `Bearer`. Public without auth; `401 Invalid credential` for an unknown
  key. Deliberately not a completion — model retirements must not break key
  saving.
- **Free helper calls**: none. `https://opencode.ai/zen/v1` is the free model
  catalog on a quota separate from Go, but the app never calls it — a free key
  is required there too and exhausts its own quota, so auto-titles run on the
  caller's Go key instead.

## 5. Model registry (`internal/models`) — static, exactly these

`dialect` is `chat` unless noted. Prices = USD per 1M tokens
(input / output / cache-read). `tier_threshold`: when `prompt_tokens` exceed it,
use tier prices (tier_input/tier_output/tier_cache).

Synced to `GET https://opencode.ai/inference/go/v1/models` on 2026-11-21
(31 models live, 28 registered); the trimmed snapshot lives in
`internal/models/testdata/catalog.json` and `TestRegistryMatchesCatalog` fails on
any price, tier, peak, vision, thinking or dialect drift.

| id | name | in | out | cache | tier_threshold | tier in/out/cache | notes |
|---|---|---|---|---|---|---|---|
| beam-free | Beam Free | 0 | 0 | 0 | — | — | free, thinking |
| longcat-2.5-free | LongCat 2.5 Free | 0 | 0 | 0 | — | — | free, thinking |
| hy4-flash-free | Hy4 Flash Free | 0 | 0 | 0 | — | — | free, vision |
| mimo-v2.6-flash | MiMo V2.6 Flash | 0.14 | 0.28 | 0.0028 | — | — | thinking, vision |
| glm-5.3-flash | GLM-5.3 Flash | 0.15 | 0.50 | 0.03 | — | — | thinking, vision |
| hy3 | Hy3 | 0.14 | 0.58 | 0.035 | — | — | |
| minimax-m3.1-flash | MiniMax M3.1 Flash | 0.15 | 0.60 | 0.015 | — | — | thinking, vision |
| deepseek-v4.1-flash | DeepSeek V4.1 Flash | 0.15 | 0.60 | 0.003 | peak: 0.30/1.20/0.006 | | thinking, vision |
| mimo-v2.6-pro | MiMo V2.6 Pro | 0.435 | 0.87 | 0.003625 | — | — | thinking, vision |
| longcat-2.0 | LongCat 2.0 | 0.30 | 1.20 | 0.006 | — | — | thinking |
| deepseek-v4-pro | DeepSeek V4 Pro | 0.66 | 1.98 | 0.022 | peak: 1.32/3.96/0.044 | | thinking |
| hy4-preview | Hy4 Preview | 0.834 | 2.501 | 0.042 | — | — | |
| hy4 | Hy4 | 0.834 | 2.501 | 0.042 | — | — | vision |
| **gpt-6-luna** | GPT 6 Luna | 0.10 | 0.50 | 0.01 | 272000 → 0.20/0.75/0.02 | | responses, effort, thinking, vision |
| **gpt-5.6-luna** | GPT 5.6 Luna | 0.20 | 1.20 | 0.02 | 272000 → 0.40/1.80/0.04 | | responses, effort, thinking, vision |
| step-5-preview | Step 5 Preview | 1.00 | 2.70 | 0.10 | — | — | thinking, vision |
| kimi-k2.7-code | Kimi K2.7 Code | 0.95 | 4.00 | 0.19 | — | — | thinking, vision |
| glm-5.3 | GLM-5.3 | 1.40 | 4.40 | 0.26 | — | — | thinking |
| **grok-4.7** | Grok 4.7 | 2.00 | 6.00 | 0.50 | 200000 → 4.00/12.00/1.00 | | responses, effort, thinking, vision |
| kimi-k3.1-pro | Kimi K3.1 Pro | 2.00 | 10.00 | 0.20 | — | — | thinking, vision |
| kimi-k3 | Kimi K3 | 3.00 | 15.00 | 0.30 | — | — | thinking, vision |

The seven models reachable through the two dialects added in this revision
(§4). All values below are derived from the same catalog fixture and checked by
`TestRegistryMatchesCatalog`:

| id | name | in | out | cache | tier_threshold | tier in/out/cache | notes |
|---|---|---|---|---|---|---|---|
| qwen3.8-flash | Qwen3.8 Flash | 0.15 | 0.47 | 0.016 | — | — | anthropic, vision |
| claude-haiku-5-5 | Claude Haiku 5.5 | 0.10 | 0.50 | 0.01 | 100000 → 0.50/2.50/0.05 | | anthropic, vision |
| minimax-m3 | MiniMax M3 | 0.30 | 1.20 | 0.06 | 512000 → 0.60/2.40/0.12 | | anthropic, vision |
| qwen3.7-plus | Qwen3.7 Plus | 0.40 | 1.60 | 0.04 | 256000 → 1.20/4.80/0.12 | | anthropic, vision |
| qwen4-max | Qwen4 Max | 1.50 | 4.50 | 0.075 | — | — | anthropic, vision |
| qwen3.8-max | Qwen3.8 Max | 2.00 | 6.00 | 0.25 | — | — | anthropic, vision |
| gemini-4-argon | Gemini 4 Argon | 2.00 | 10.00 | 0.10 | — | — | google, thinking, vision |

Anthropic models carry **no thinking flag**: the adapter sends no thinking
parameter, so reasoning is not requested and never displayed. Gemini is marked
thinking because the adapter asks for thoughts (`includeThoughts`) and renders
them. Gemini's catalog multiplier doubles prices from **2026-12-01**; that is a
scheduled price change, not peak hours, so it is not modelled — the registry
bills today's base rates.

DeepSeek peak hours: 01:00–04:00 and 06:00–10:00 UTC, **Mon–Fri**; all other
times use base prices.

**Retired IDs** are kept resolvable (`models.ByID`) so existing conversations
still load and can be switched to a current model, but they never appear in
`models.Sorted()` or `GET /api/models`: `glm-5.2`,
`longcat-2.5-preview-free` (replaced by the differently-named
`longcat-2.5-free`), `space-bunny`, `mimo-v2.5`, `mimo-v2.5-pro`,
`deepseek-v4-flash`, `deepseek-v4-flash-vision-exp`, `kimi-k2.6`, `grok-4.6`.

**Live but not registered** (kept out by `notRegistered` in
`internal/models/models_test.go`, which also fails when a refreshed snapshot adds
an undecided model):

- `go.training: true` — provider trains on prompts, excluded by policy:
  `iceman-contributor-free`, `muse-spark-1.2-contributor`,
  `muse-spark-1.3-contributor`.

The free Zen catalog (`https://opencode.ai/zen/v1`) is a separate quota and is
**not** part of this registry; the app does not use it (§4).

`Model` also carries `vision bool` (exposed in `/api/models`), true for the
models whose catalog entry accepts `image/*` input (feature 2.13):
`deepseek-v4.1-flash`, `gpt-6-luna`, `gpt-5.6-luna`, `grok-4.7`,
`glm-5.3-flash`, `mimo-v2.6-flash`, `minimax-m3.1-flash`, `mimo-v2.6-pro`,
`step-5-preview`, `kimi-k3`, `kimi-k3.1-pro`, `kimi-k2.7-code`, `hy4`,
`hy4-flash-free`, `qwen3.8-flash`, `claude-haiku-5-5`, `minimax-m3`,
`qwen3.7-plus`, `qwen4-max`, `qwen3.8-max`, `gemini-4-argon`.

**Cost formula** (integer micros, `math.Round`):
`cost_micros = (prompt−cached)·in_rate + cached·cache_rate + completion·out_rate`
where rates are `price_per_m / 1e6 · 1e6` applied per token. Tier/peak selection
happens before applying rates.

## 6. Frontend contract (`static/`, vanilla JS, no build step)

- `index.html`, `app.js`, `style.css`, `manifest.webmanifest`, `sw.js`,
  `icons/` (icon.svg master; 192/512 PNG generated at integration),
  `vendor/marked.min.js`, `vendor/highlight.min.js`, `vendor/highlight-theme.css`
  (vendored from jsdelivr, pinned versions).
- **Mobile-first**: bottom composer with safe-area padding, sidebar as overlay
  drawer on narrow screens, min 44px touch targets, dark theme.
- Login screen → `POST /api/login`; on 401 from any `/api` call, show login.
- Conversation list (new / rename via prompt / delete via confirm), model picker
  (grouped: Free / Budget / Mid / Premium by `output_per_m` bands
  0 / ≤0.6 / ≤2 / >2), effort picker (none..max) **visible only for
  responses-dialect models**.
- Send message: `fetch` POST, read body with `ReadableStream`, parse SSE frames
  manually (EventSource cannot POST). Render `text` deltas as markdown
  (incremental re-render of the message is fine), `reasoning` into a collapsed
  `<details>Thinking…</details>` block above the text.
- After `usage`: show per-message cost as `$X.XXXX` (micros/1e6, 4 decimals;
  show `<$0.0001` for tiny nonzero, `Free` for 0-cost models).
- Conversation header shows running total cost (sum of message costs).
- PWA: `manifest.webmanifest` (name MyOGChat, standalone, theme `#0d1117`),
  `sw.js` caches only static shell (never `/api/*`), network-first for API.
- No frameworks, no npm, no build step. Everything must work when served
  from Go `embed.FS`.

## 7. Ops

- Janitor: on startup and hourly — `DELETE FROM conversations WHERE updated_at < cutoff`.
- Log lines to stdout (journald captures): startup config (redact secrets),
  request log (method, path, status, ms), upstream errors, janitor counts.
- Graceful shutdown on SIGTERM (close db, finish in-flight SSE within 5 s).

## 8. v2 additions — projects, tools, settings

This section extends the contract. Where it conflicts with earlier sections, **this section wins**.

### 8.1 Schema additions

```sql
CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  instructions  TEXT NOT NULL DEFAULT '',
  default_model TEXT,                 -- nullable registry model id
  memory        TEXT NOT NULL DEFAULT '',  -- rolling project memory (6.2)
  memory_auto   INTEGER NOT NULL DEFAULT 1,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
-- conversations gains: project_id TEXT REFERENCES projects(id) ON DELETE SET NULL
-- messages gains:      reasoning_tokens INTEGER, duration_ms INTEGER
```

The store must migrate an existing database: `CREATE TABLE IF NOT EXISTS` for
projects, and `ALTER TABLE … ADD COLUMN` for `conversations.project_id`,
`messages.reasoning_tokens`, `messages.duration_ms` when
`PRAGMA table_info(...)` shows them missing. `projects.memory` and
`projects.memory_auto` (Phase 6.2) migrate the same way: existing projects start
with empty memory and auto-updates on. Never drop existing data.

### 8.2 Projects API

- `GET /api/projects` → array sorted by `sort_order` ASC then `created_at` ASC:
  `{"id","name","instructions","default_model","memory","memory_auto","sort_order","created_at","updated_at","conversation_count"}`
  (`conversation_count` = chats currently in the project).
- `GET /api/projects/{id}` → `200` the same project object, `404` when it is not
  the caller's.
- `POST /api/projects` `{"name" (required, ≤120), "instructions"?, "default_model"?, "memory_auto"?}`
  → `201` project object (`conversation_count: 0`). `default_model` must be a
  registry id or absent. `memory_auto` defaults to `true`.
- `PATCH /api/projects/{id}` `{"name"?, "instructions"?, "default_model"?, "memory"?, "memory_auto"?, "sort_order"?}`
  → `200` updated project. `instructions` ≤ 8000 chars. `memory` ≤ **32000
  runes** — longer is `400` (the cap counts characters, not bytes; user-authored
  instructions keep their own 8000 budget). `default_model: ""` or `null` clears
  it. `memory: ""` clears the memory.

  Memory is deliberate context cost: it is injected into every turn of every
  chat in the project, so at the 32000-character ceiling it adds roughly 8k
  tokens of input per turn (about $0.0012/turn on the cheapest model, cached
  after the first turn). The ceiling is a context/attention trade-off, not a
  limit of the model. Past this size the right move is a separate project or
  `read_chat`, not a bigger memory.
- `DELETE /api/projects/{id}` → `204`. Chats are **not** deleted; their
  `project_id` becomes NULL (explicit `UPDATE` before delete).

### 8.3 Conversations changes

- Conversation JSON gains `project_id` (nullable string).
- `POST /api/conversations` `{"model"?, "effort"?, "project_id"?}`: if
  `project_id` is present it must exist; if `model` is omitted the project's
  `default_model` is used (error if neither). `effort` rules unchanged.
- `POST /api/conversations` also accepts `"reuse_empty": true` (5.10). A
  **reusable draft** — owned by the caller, `title == ""`, `pinned == 0`,
  `project_id` matching the request scope NULL-safely (a nil/`""` scope matches
  unfiled chats only), and **zero** message rows of any role — is returned with
  `200` (most recently updated first) instead of creating a new row. When the
  caller explicitly supplies a different `model`, the draft's `model`/`effort`
  are aligned to the request. Without the flag, or with no eligible draft, the
  `201` create is unchanged.
- `PATCH /api/conversations/{id}` also accepts `project_id` (string to move,
  `""`/`null` to unfile).
- `GET /api/conversations` accepts optional `?project_id=<id|none>` filter;
  otherwise returns all.

### 8.4 Message JSON additions

Assistant messages gain `reasoning_tokens` (int|null) and `duration_ms`
(int|null — measured from first streamed token to the end of the stream, used
for tokens/sec).

Messages (2.3/2.10) also gain two JSON columns, each an array omitted when
empty:
- `attachments` — user messages: `[{id,name,mime,size}]` display metadata of the
  files attached (the extracted text lives in the `attachments` table).
  Supported extraction: UTF-8 text/code/CSV, PDF, images (OCR), and — Phase 4.5 —
  OOXML (`.docx`/`.xlsx`/`.pptx`), Open Document (`.odt`/`.ods`/`.odp`), EPUB, and
  RTF, all parsed with the standard library (no new dependencies). Audio/video
  (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.opus`, `.flac`, and `.mp4`, `.mov`, `.webm`,
  `.mkv`, …) are transcribed via the configured speech-to-text service (4.5).
  Legacy `.doc`/`.xls`/`.ppt` and `.msg` are reported as unsupported.
  **Audio/video are transcribed asynchronously:** `POST /api/attachments` returns
  `202` with `{"status":"pending"}`; the SPA polls `GET /api/attachments/{id}`
  until `status` is `"ready"` (with `chars`/transcript) or `"error"` (with an
  `error` message). A send (`POST /api/conversations/{id}/messages`) that
  references a still-`pending` or `error` attachment returns `409`. Documents and
  images are extracted synchronously and are always `"ready"` on return.
  Since Phase 5.1 an image whose OCR is unavailable or fails is still stored
  (`"ready"`, empty text) rather than rejected, because a vision-capable model
  can read it directly (§8.12); see §8.10 for the OCR behavior.
- `tools` — assistant messages: `[{name,status,summary,args,output,error,duration_ms,truncated,thought_signature?}]`
  tool activity (`status` ∈ `running` | `done` | `error`), so the inline tool block
  survives a reload. The server collects `event: tool` frames during a reply and
  collapses each `running`→terminal pair (see §3). Since Phase 4.1 each entry also
  stores the call's `args`, its `output`/`error`, its `duration_ms`, and a
  `truncated` flag (the persisted fields are size-capped at 16 KB args / 64 KB
  output / 4 KB error, UTF-8-safe; the model still receives the full result).
  `thought_signature` is opaque Google-only provider metadata, kept so a reloaded
  Gemini conversation can echo it back with the call; no other dialect reads it
  and the SPA ignores it.
  The UI renders this as a collapsed `<details>` per message that expands to
  per-tool Input/Output blocks.

### 8.5 Regenerate endpoint

`POST /api/conversations/{id}/regenerate` → same SSE wire format as
`/messages`. It deletes every assistant message after the last user message
(so the tail is a user message) and streams a fresh assistant reply from the
remaining history. `400` if the conversation has no user message. Overwrites
nothing else; `updated_at` is bumped.

### 8.6 Upstream changes

- `Params` gains `Instructions string`.
  - **chat dialect**: when non-empty, prepend `{"role":"system","content":Instructions}`
    to the messages array.
  - **responses dialect**: set top-level `"instructions": Instructions`.
  - **anthropic dialect**: fold `Context` and `Instructions` into the
    top-level `"system"` string (blank-line separated).
  - **google dialect**: fold them into `"systemInstruction":{"parts":[{"text"}]}`.
  - Instructions come from the conversation's project: `projects.instructions`
    plus, when non-empty, a `## Project memory` block separated by a blank line
    (6.2). Since 6.8 the caller's global memory, when non-empty, is a
    `## About the user` block **before** those two (§24.3). The server composes
    that one string; the dialect only passes it on.
- `Usage` gains `ReasoningTokens`:
  - chat: `usage.completion_tokens_details.reasoning_tokens`
  - responses: `usage.output_tokens_details.reasoning_tokens`
  - google: `usageMetadata.thoughtsTokenCount` (added into `completion_tokens`
    as well, since thoughts are billed output)
  - anthropic: never — Messages reports no thinking-token count

### 8.7 Model registry

`Model` gains `thinking bool` (exposed in `/api/models`) — true when the model
**surfaces visible reasoning text** or exposes a reasoning-effort control. For
chat models the catalog declares this per model as `reasoning_field`
(e.g. `reasoning_content`); Hy3, Hy4 and Hy4 Flash reason internally but declare
no field, so they stay `false`. Responses and Google models are `true` whenever
`capabilities.reasoning.supported` (both expose a reasoning control). Anthropic
models stay `false`: the adapter sends no thinking parameter, so nothing is
requested or displayed. The UI shows a "thinking" badge for `true` models.

### 8.8 Frontend additions

LocalStorage keys (JSON or plain strings), namespaced `myogchat.`:

| key | values | default |
|---|---|---|
| `myogchat.theme` | `system` \| `light` \| `dark` | `system` |
| `myogchat.thinking` | `expanded` \| `collapsed` \| `hidden` | `collapsed` |
| `myogchat.showTps` | `0` \| `1` | `1` |
| `myogchat.enterToSend` | `0` \| `1` | `1` |
| `myogchat.sidebarCollapsed` | `0` \| `1` | `0` |

Required UI:
1. **Theme**: `<html data-theme="light|dark">` set from the setting; `system`
   follows `prefers-color-scheme` and reacts to changes. Ship a light and a dark
   syntax-highlight stylesheet; toggle the disabled one.
2. **Settings page**: a dedicated, full-screen mobile-first **page** at the hash
   route `#/settings` (not a modal), opened from the gear button. Sections:
   **Account** (username/email from `GET /api/auth/me` + log out), **Appearance**
   (theme, thinking display, token speed, Enter-to-send), **OpenCode Go key**
   (§2.1), **Groups** (§2.2), **Integrations** (admin, §2.4/2.8), **Users**
   (admin, §9.6), **About** (name + version). The page scrolls independently,
   uses the shared visual-viewport variables (`--app-h`/`--app-top`) so the
   on-screen keyboard never breaks layout, and never overflows horizontally.
   A header back affordance and the browser/Android back button both return to
   the previous view (hash-driven). Esc also closes it. There is **one** settings
   surface — the old modal is removed.
3. **Sidebar**: a collapse/expand control on desktop (icon); collapsed state
   persisted. On mobile it stays an overlay drawer. Sidebar shows a
   **Projects** section (list, "New project" button, per-project menu:
   rename / edit instructions / set default model / delete) where each project
   expands to show its chats, then an **Unfiled**/"Chats" section.
4. **Project editor**: dialog with name, instructions textarea, default model
   select. Creating a chat inside a project sends that `project_id`; the model
   picker defaults to the project's `default_model`.
5. **Move chat to project**: from the chat's row menu (move to project / unfile).
6. **Thinking**: when `reasoning` is present, render a collapsible block whose
   summary shows "Thought for {duration} · {reasoning_tokens} tokens" when
   available; honours the thinking-display pref. Model picker shows a
   "thinking" badge for models with `thinking: true`.
7. **Token speed**: footer shows `{completion_tokens/duration}s → N tok/s` per
   assistant message when `duration_ms > 0` and `showTps` is on; live estimate
   while streaming (chars/4 over elapsed).
8. **Retry**: on the last assistant message, a "Retry" action calls the
   regenerate endpoint. **Copy**: copy a message's raw text, and copy code
   blocks (already required).

### 8.9 Web search providers

`web_search` is provider-agnostic (tool name + `{"query"}` schema unchanged).
An ordered fallback chain **Tavily → Brave → Serper → DuckDuckGo** answers the
query; DuckDuckGo needs no key, so the chain is never empty and the tool is
registered whenever any provider is usable. See `docs/2.4-search-providers.md`.

Env vars (read once at startup): `TAVILY_API_KEY`, `BRAVE_API_KEY`,
`SERPER_API_KEY` (optional server-wide Serper key), `MYOGCHAT_SEARCH_PROVIDER`
(`tavily`|`brave`|`serper`|`ddg`|`auto`, default `auto`), `MYOGCHAT_BRAVE_MODE`
(`web`|`context`, default `web`), `MYOGCHAT_SEARCH_RESULTS` (default 5, clamped
1–20), `MYOGCHAT_SEARCH_REGION` (default `us-en`), `MYOGCHAT_SEARCH_SAFESEARCH`
(`off`|`moderate`|`strict`, default `moderate`).

DB settings: `search_provider` (overrides the env default), `brave_key`
(encrypted at rest with `internal/secret`, takes precedence over `BRAVE_API_KEY`),
and `brave_mode` (`web`|`context`; `context` selects Brave's `llm/context` RAG
endpoint instead of the SERP). These are surfaced in `GET/PATCH /api/settings`
(see §9.4).

**Serper key is per-user** (owner request), resolved per request like the
OpenCode key: the caller's own stored key → the optional server `SERPER_API_KEY`.
Each user manages their own key in Settings → Web search:

- `GET /api/me/serper` → `200 {"has_key": bool, "key_hint": string,
  "server_key_present": bool, "serper_configured": bool,
  "tavily_configured": bool, "brave_configured": bool, "ddg_configured": true,
  "search_active": "tavily"|"brave"|"serper"|"ddg"}` (any authenticated user).
- `PUT /api/me/serper` `{"api_key": string}` → `200 {"has_key": bool,
  "key_hint": string}`. Stored encrypted with `internal/secret`; `api_key: ""`
  clears the caller's key (falls back to the server key). No upstream validation.


### 8.10 OCR for images (2.5)

Image uploads to `POST /api/attachments` are OCR'd to text and stored in
`attachments.text` exactly like text/PDF attachments (2.3); the endpoint's
request/response shapes are unchanged. Text/code and PDF behavior is unchanged.

- OCR runs Tesseract in an ephemeral, hardened Docker container (stdin → stdout);
  the host needs no `tesseract` (see `docs/2.5-ocr.md`).
- Detection: MIME `image/*` or a known image extension (`.png .jpg .jpeg .gif
  .bmp .tif .tiff .webp .pbm .pgm .ppm .pnm`).
- With OCR enabled, an image returns recognized text (trimmed, capped at
  `extract.MaxTextChars`). **Since Phase 5.1** an image whose OCR is disabled or
  fails is stored metadata-only (`"ready"`, empty text) instead of returning
  `400`, because a vision-capable model can read the image directly (§8.12); a
  `400` is still returned for non-image files that fail extraction.
- Config: `MYOGCHAT_OCR` (default on), `MYOGCHAT_OCR_IMAGE`,
  `MYOGCHAT_OCR_LANGS` (default `eng`), `MYOGCHAT_DOCKER`, `MYOGCHAT_OCR_TIMEOUT`
  (default 30s).
- Global admin setting `ocr_enabled` (default `true`) gates OCR on top of the
  env switch and is surfaced by `GET`/`PATCH /api/settings` (§9.4) as
  `ocr_enabled` / `ocr_available`.

### 8.11 Vision-model OCR (2.13)

An alternative OCR backend transcribes images with a multimodal OpenCode Go
model instead of Docker Tesseract. It is **opt-in** (the default is Tesseract);
see `docs/2.13-vision-ocr.md`. The attachment request/response shapes are
unchanged.

- `internal/ocr.VisionModel` implements the existing `Engine`; a single
  **non-streaming** `upstream.VisionOnce` owns both wire shapes (never the agent
  loop):
  - **chat:** `messages[].content[]` with
    `{"type":"image_url","image_url":{"url":"data:image/png;base64,…","detail":"high"}}`
  - **responses:** `input[].content[]` with
    `{"type":"input_image","image_url":"data:…","detail":"high"}`
  Both accept data URIs.
- The vision engine is keyed (`ocr.KeyedEngine`): `Server.ocrFunc(ctx, u)` binds
  the per-request key from the §2.1/§2.2 order (BYOK → group → shared server key)
  with a fresh session UUID. A missing key makes the upload fail with
  `extract.ErrOCR`.
- Formats: JPEG/PNG/GIF/WebP only (others → `ocr.ErrUnavailable`); images whose
  longest side exceeds `MYOGCHAT_OCR_MAX_IMAGE_DIM` (default 2048, `0` disables)
  are downscaled before sending.
- Config: `MYOGCHAT_OCR_ENGINE` (`tesseract`|`vision`|`auto`, default
  `tesseract`), `MYOGCHAT_OCR_VISION_MODEL` (default
  `deepseek-v4.1-flash`), `MYOGCHAT_OCR_VISION_DETAIL` (default `high`),
  `MYOGCHAT_OCR_VISION_MAX_TOKENS` (default 2048),
  `MYOGCHAT_OCR_VISION_TIMEOUT` (default 90s), `MYOGCHAT_OCR_MAX_IMAGE_DIM`
  (default 2048). `auto` is decided once at startup by a Docker preflight
  (Tesseract when available, with Vision as a fallback; else Vision).
- `internal/models.Model` gains `vision bool` (exposed by `GET /api/models`), set
  for the confirmed image-input models; `main.go` validates the vision model id
  against it.
- `GET /api/settings` (§9.4) additionally exposes read-only `ocr_engine`
  (`tesseract`|`vision`|`auto`|`none`) and `ocr_vision_available`.

### 8.12 Vision image input (5.1)

Besides OCR-to-text, an attached image can be sent straight to a
**vision-capable** model so the model sees the image itself.

- `POST /api/conversations/{id}/messages` accepts an optional `images` array of
  base64 data URIs (`"data:image/png;base64,…"`). This is in addition to
  `attachment_ids`; the SPA includes the bytes of any image attachment.
- When the conversation's model has `vision: true` and `images` is non-empty, the
  server attaches the images to the just-sent user message as multimodal content
  parts (chat: `{type:"image_url", image_url:{url, detail:"high"}}`; responses:
  `{type:"input_image", image_url, detail:"high"}`) and **omits the redundant OCR
  text** of image attachments from the folded context (`Context`). Non-image
  attachments are folded as usual.
- When the model is not vision-capable (or no `images` were sent), the request
  is unchanged: the image's OCR text is folded like any other attachment.
- The bytes are **never persisted**: a reload/regenerate has no inline images and
  falls back to the folded OCR text.
- Caps: at most 4 images per message, each data URI ≤ 8 MB and ≤ 16 MB in total;
  the message body cap is 18 MB. The SPA downscales images (long edge 1568 px)
  in the browser before both upload and send. Invalid/oversized `images` → `400`.
- Because an image is useful without OCR text, an image upload **no longer fails**
  when OCR is unavailable: it is stored metadata-only (`status:"ready"`, no text).
  See §8.10.

## 9. Users & authentication (replaces §1)

Multi-user accounts with username/email/password. The shared-token login is
**removed**; `MYOGCHAT_AUTH_TOKEN` is no longer read.

### 9.1 Schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  is_admin      INTEGER NOT NULL DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'active',  -- active | pending | disabled
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- conversations and projects each gain: user_id TEXT REFERENCES users(id) ON DELETE CASCADE
-- users also gains (6.8): memory TEXT NOT NULL DEFAULT '', memory_updated_at INTEGER
```

Settings keys (created with defaults on first open):
- `session_secret` — 32 random bytes, base64; generated once, used to sign cookies.
- `allow_registration` — `"1"` or `"0"`; default `"1"` (self-registration open).

Migrations are additive (ALTER TABLE ADD COLUMN) per §8.1. **Existing
conversations/projects with NULL `user_id` are legacy**: the first admin created
by setup claims them (see §9.3).

### 9.2 Password hashing

PBKDF2-HMAC-SHA256 from the Go **standard library** (`crypto/pbkdf2`) — no new
dependency. Per-user 16-byte random salt, **600000** iterations, 32-byte key.
Stored string: `pbkdf2$sha256$600000$<salt-base64>$<hash-base64>` (standard
base64). Verification uses `subtle.ConstantTimeCompare`. Passwords must be
**≥ 8 characters**.

### 9.3 Auth endpoints

Public (no session required): `status`, `setup`, `register`, `login`.

- `GET /api/auth/status` → `200 {"needs_setup": bool, "registration_open": bool}`
  (`needs_setup` = no users exist).
- `POST /api/auth/setup` `{"username","email","password"}` → `201` + session
  cookie. **Only allowed while no users exist** (else `403`). Creates the first
  user as **admin** and claims all legacy rows (`conversations`/`projects`
  with NULL user_id) for it.
- `POST /api/auth/register` `{"username","email","password"}` → `202`
  `{"status":"pending","message":"…"}`. The account is created with
  `status = "pending"` and **no session cookie is set** — a self-registered user
  cannot log in until an admin approves them. `403` when `allow_registration` is
  `"0"`. `409` on duplicate username/email (also for setup).
- `POST /api/auth/login` `{"identifier","password"}` → `204` + cookie.
  `identifier` is the username **or** email (case-insensitive). `401` on failure.
  `403` when the account `status` is `pending` (message: "account pending
  approval") or `disabled`.
- `POST /api/auth/logout` → `204`, clears the cookie.
- `GET /api/auth/me` → `200 {"id","username","email","is_admin","tools_enabled","agent_enabled","memory_set"}` or `401`
  (`tools_enabled` / `agent_enabled` are the server-wide switches, readable by every user;
  `memory_set` says whether the caller has a global memory — never the text, §24.2).

Session cookie: name `myogchat`, value = `base64url(userID|expiryUnix|hex(hmacSHA256(secret, userID|expiry)))`,
`HttpOnly`, `SameSite=Lax`, `Path=/`, 30-day expiry, `Secure` when the request
is HTTPS / `X-Forwarded-Proto: https`.

Validation: username 3–32 chars of `[A-Za-z0-9_.-]`; email must contain `@` and a
`.`, ≤ 254 chars; all trimmed. Duplicates (case-insensitive) → `409`.

### 9.4 Admin endpoints (admin session required)

- `GET /api/users` → `[{"id","username","email","is_admin","status","created_at"}]`
  (pending users included so the admin can approve them).
- `POST /api/users` `{"username","email","password","is_admin"?}` → `201`
  (created `status = "active"`).
- `PATCH /api/users/{id}` `{"password"?, "is_admin"?, "status"?,
  "daily_token_limit"?, "monthly_cost_limit"?}` → `200`
  (`status` ∈ `active` | `pending` | `disabled`; setting `active` approves a
  pending registration). The two quota overrides are nullable numbers — omitted
  = unchanged, `null` = clear/inherit, number = override (§11.2).
- `DELETE /api/users/{id}` → `204` (cannot delete yourself → `400`)
- `GET /api/settings` → `200`:
  `{"allow_registration": bool, "pending_users": N, "share_server_key": bool,
   "server_key_present": bool, "tools_enabled": bool, "tavily_configured": bool,
   "brave_configured": bool, "serper_configured": bool,
   "search_provider": "auto"|"tavily"|"brave"|"serper"|"ddg",
   "search_active": "tavily"|"brave"|"serper"|"ddg",
   "brave_mode": "web"|"context",
   "sandbox_enabled": bool, "sandbox_available": bool,
   "agent_enabled": bool,
   "ocr_enabled": bool, "ocr_available": bool,
   "ocr_engine": "tesseract"|"vision"|"auto"|"none", "ocr_vision_available": bool,
   "daily_token_limit": int, "monthly_cost_limit": int,
   "maps_provider": "osm"|"auto", "maps_region": string,
   "maps_units": "metric"|"imperial", "maps_active": "osm",
   "stt_enabled": bool, "stt_available": bool, "stt_url": string,
   "tts_enabled": bool, "tts_available": bool, "tts_url": string, "tts_voice": string,
   "imagegen_url": string, "imagegen_configured": bool,
   "imagegen_available": bool, "imagegen_token_hint": string}`
  (`share_server_key` §2.1; tools §2.4; search §8.9; sandbox §10;
   agent §3.8; OCR §8.10; quotas §11; maps §12; calendar §13; speech §14;
   email §15; image generation §16. Linkwarden is **per-user** — see §17)
- `PATCH /api/settings` accepts any subset of
  `{"allow_registration"?: bool, "share_server_key"?: bool,
   "tools_enabled"?: bool,
   "search_provider"?: "auto"|"tavily"|"brave"|"serper"|"ddg", "brave_key"?: string,
   "brave_mode"?: "web"|"context", "sandbox_enabled"?: bool, "ocr_enabled"?: bool,
   "agent_enabled"?: bool,
   "daily_token_limit"?: int, "monthly_cost_limit"?: int,
   "maps_provider"?: "osm"|"auto", "maps_region"?: string,
   "maps_units"?: "metric"|"imperial",
   "stt_enabled"?: bool, "tts_enabled"?: bool,
   "stt_url"?: string, "tts_url"?: string, "tts_voice"?: string,
   "imagegen_url"?: string, "imagegen_token"?: string}`
  → `200` (same shape as GET). Unknown `search_provider` values normalize to
  `auto`; unknown `brave_mode` values normalize to `web`; `brave_key: ""` clears
  the stored (encrypted) key; omitted `brave_key`/`imagegen_token` leave the
  stored value untouched (`imagegen_token: ""` clears
  it); quota limits must be `>= 0` (negative → `400`). Unknown `maps_provider`
  values normalize to `auto` (which still resolves to OSM); `maps_units`
  normalizes to `metric`|`imperial`; `maps_region: ""` clears it.
  `serper_configured` in GET reflects only the server-wide `SERPER_API_KEY`; the
  per-user key is exposed by `GET /api/me/serper` (§8.9). An empty
  `stt_url`/`tts_url`/`tts_voice` clears the override (falls back to the env
  default).

Non-admin callers of any of these get `403`.

### 9.5 Data scoping

Every conversation and project belongs to a user (`user_id`). All
conversation/project queries filter by the session user; fetching or mutating a
row that is not the caller's returns `404`. New rows set `user_id` to the caller.
Admins do **not** see other users' chats (only user administration).

### 9.6 Frontend

- **Boot sequence**: `GET /api/auth/status` first.
  - `needs_setup: true` → show a **Create admin account** screen
    (username, email, password + confirm) → `POST /api/auth/setup` → enter app.
  - else `GET /api/auth/me` → `200` enter app, `401` show login screen.
- **Login screen**: identifier + password → `POST /api/auth/login`. When
  `registration_open`, show a **Create account** toggle/second form
  (username, email, password) → `POST /api/auth/register`. Registration returns
  `202 pending` — show "Your account is awaiting admin approval" and **do not**
  enter the app or store a session.
- A `403` from login whose body mentions approval shows the pending-approval
  message; a `403` for `disabled` shows "account disabled".
- **Sidebar bottom**: show the signed-in username and a Log out button.
- **Settings page**: reachable at the hash route `#/settings` (see §8.8.2). The
  account section shows the signed-in username/email (`GET /api/auth/me`) and a
  log out button; admin-only sections (Users, Integrations, share-server-key)
  are hidden for non-admins.
- **Settings → Users** (admins only): list users (with a **status** badge and a
  **Pending** section/count), add a user (username, email, password, admin
  checkbox), **Approve**/**Reject** pending registrations (`PATCH status=active`
  / `DELETE`), disable/enable users, delete a user, and a **"Allow new
  registrations"** toggle (`GET`/`PATCH /api/settings`).
- Any `/api` `401` returns to the login screen; `403` on admin panels shows a
  toast and is hidden for non-admins.

### 9.7 Per-user OpenCode key (BYOK)

- `GET /api/me/key` → `200 {"has_key","key_hint","server_key_present",
  "shared_key_available","using_shared_key","group_key_available",
  "using_group_key","group_name"}`. `key_hint` is the last 4 characters of the
  caller's key (`""` when shorter or absent).
- `PUT /api/me/key` `{"api_key": string}` → `200 {"has_key":true,"key_hint":"…"}`.
  `""` clears the caller's key → `200 {"has_key":false}`. A non-empty key is
  validated **before** storage with `upstream.Client.ValidateKey`:
  `GET https://opencode.ai/inference/go/v1/models` with the key as `Bearer`.
  `401`/`403` → `400 {"error":"key check failed: invalid API key"}`; any other
  non-2xx → `400 {"error":"key check failed: upstream HTTP <code>: <snippet>"}`.
  No chat model is involved, so catalog churn cannot break key saving. The key
  is encrypted with `internal/secret` before it is stored and never returned.
- Resolution order for every upstream call (§2.1/§2.2): the user's own key → a
  shared group key → the shared server key (when `share_server_key` is on) →
  `errNoKey` (`no OpenCode Go API key configured — add one in Settings`).
- Groups are **user-owned, not admin-gated**: any user creates and owns their
  own groups and adds members by username or email; an admin can only
  additionally remove a member from any group. By design no endpoint exposes
  key material — a member riding a group key sees only `group_name`, with
  `key_hint` `""`. Endpoint-level rules and exact `403` bodies:
  `docs/2.2-groups.md`.

## 10. Code sandbox (2.6 Python / 2.7 Bash)

The model gets two tools — **`run_bash`** and **`run_python`** — that execute
model-generated code in a hardened, resource-limited, **ephemeral** Docker
container and return stdout/stderr. Full design: `docs/2.6-2.7-sandbox.md`.

- Each call is a fresh `docker run --rm` container; **nothing persists** between
  calls. The writable `/work` is a per-run host bind mount (5.8) whose produced
  files are harvested into download chips; `/tmp` stays a tmpfs. Agent mode
  (§3.8) is the exception: it binds a persistent, quota'd `/work` per
  conversation.
- The code is piped to the interpreter over **stdin** (`bash -s` / `python -`);
  it is never interpolated into the command line.
- Hardening: dedicated user-defined bridge network (no published ports → no
  inbound path), `--cap-drop ALL`, `--security-opt no-new-privileges`,
  `--user <host uid>:<host gid>` (the service's own user, so it can delete what
  the container writes; `65534:65534` only when the service runs as root),
  `--read-only`, `/tmp` tmpfs + `--ulimit fsize` per-file
  cap (`10485760:10485760` ephemeral, `2147483648:2147483648` in agent mode —
  plain bytes only, docker rejects `2g`-style suffixes), `--memory 256m
  --memory-swap 256m --cpus 1 --pids-limit 128 --ulimit nofile=256:256`,
  `--stop-timeout 2`, `--pull never`.
- Outbound network is available (the owner's choice). Optional LAN-egress
  hardening is applied by `sudo deploy/sandbox-setup.sh --harden`
  (`DOCKER-USER` DROPs to RFC1918 / link-local / loopback / CGNAT).
- Per-call wall-clock timeout (default 30 s) enforced with `exec.CommandContext`
  plus an explicit `docker rm -f <name>` on timeout/cancel so containers cannot
  leak. Unique `--name` + label `myogchat-sandbox=1`.
- Registered per request only when `tools_enabled` **and** `sandbox_enabled`
  (default true) **and** Docker is reachable. Missing images/network return a
  clear error pointing at `deploy/sandbox-setup.sh`.
- Env config: `MYOGCHAT_SANDBOX` (hard on/off), `MYOGCHAT_DOCKER`,
  `MYOGCHAT_SANDBOX_NETWORK`, `MYOGCHAT_SANDBOX_IMAGE_BASH` (default `bash:5.3`),
  `MYOGCHAT_SANDBOX_IMAGE_PYTHON` (default `myogchat-sandbox-python`),
  `MYOGCHAT_SANDBOX_TIMEOUT`, `MYOGCHAT_SANDBOX_MEMORY`, `MYOGCHAT_SANDBOX_CPUS`,
  `MYOGCHAT_SANDBOX_MAX_OUTPUT`, `MYOGCHAT_SANDBOX_WORKDIR` (5.8).
- `GET`/`PATCH /api/settings` gain `sandbox_enabled` (admin) and
  `sandbox_available` (read-only status).

## 11. Usage & quota accounting (2.11)

Per-user token/cost visibility plus optional admin-set caps. Usage is an
**aggregate over assistant `messages` joined to `conversations`** for owner
scoping — **no new table**. `created_at` is unix **millis**; days bucket with
`strftime('%Y-%m-%d', created_at/1000, 'unixepoch')`. An additive index
`idx_messages_created` supports range scans.

### 11.1 Endpoints

- `GET /api/me/usage?range=7d|30d|all` (any user) → `200`:
  ```json
  {"range":"30d",
   "totals":{"prompt_tokens":0,"completion_tokens":0,"cached_tokens":0,
             "reasoning_tokens":0,"cost_micros":0,"messages":0},
   "by_day":[{"day":"2026-05-01","prompt_tokens":0,"...":0}],
   "by_model":[{"model":"glm-5.3-flash","prompt_tokens":0,"...":0}],
   "quota":{"daily_token_limit":0,"monthly_cost_limit":0,"today_tokens":0,
            "month_cost_micros":0,"daily_exceeded":false,"monthly_exceeded":false}}
  ```
  `range` defaults to `30d`; `all` means no cutoff. `by_day` is oldest-first;
  `by_model` is costliest-first. User messages (nil token columns) are ignored.
- `GET /api/users/usage?range=7d|30d|all` (admin) → `200`:
  `{"range":"30d","users":[{"user_id","username","prompt_tokens",…,"cost_micros","messages"}]}`
  — aggregates only; admins never see other users' chats (§9.5). Non-admins
  get `403`.

### 11.2 Quotas

Admin settings (`0` = off), stored as decimal strings, default `0`:
- `daily_token_limit` — prompt+completion tokens per **UTC day**.
- `monthly_cost_limit` — `cost_micros` per **UTC calendar month**.

`GET /api/settings` gains `daily_token_limit` and `monthly_cost_limit` (ints);
`PATCH /api/settings` accepts them (`>= 0`; negative → `400`).

Optional **per-user overrides** on `users` (`daily_token_limit` /
`monthly_cost_limit` INTEGER, NULL = inherit the global setting).
`PATCH /api/users/{id}` accepts both as nullable numbers: **omitted = unchanged,
`null` = clear/inherit, a number = override** (`< 0` → `400`). A per-user `0`
means "inherit" (it cannot force "unlimited" while a global limit is set).

**Enforcement:** `checkQuota` runs in `POST /api/conversations/{id}/messages`
and `/regenerate` **after `resolveKey`, before the user message is persisted**.
On a hit it returns `429` with a clear message (`"daily token limit reached
(N tokens); resets at 00:00 UTC"` / `"monthly cost limit reached ($X.XX);
contact an admin"`). It skips all queries when both limits are `0` and **fails
open** on a DB error (logs a warning) so a transient fault cannot lock users
out. Free models (`cost_micros == 0`) never trip the cost limit, but the token
limit still applies.

**Retention caveat:** the janitor caps history by `updated_at`, so `all`/`30d`
only cover retained data. A **daily** quota is always exact; a **monthly** quota
is exact only when retention ≥ the current month (with a shorter window it
undercounts). Active conversations keep all messages regardless of age.

### 11.3 Frontend

A self-contained `#usage-section` in the Settings page (`#/settings`), visible to
everyone: a range selector (`#usage-range`), totals (`#usage-totals`), by-model
lines (`#usage-by-model`), and a quota status line. Admins additionally see
`#usage-admin` with the limit controls (`#setting-daily-token-limit` in tokens,
`#setting-monthly-cost-limit` in USD, saved via `#usage-save`) and an all-users
table (`#usage-users-list`). Cost is displayed as `cost_micros / 1e6`.

## 12. Maps (3.4) — keyless OpenStreetMap

Geocoding, reverse geocoding, directions, and places, exposed as four tools over
the 2.4 loop. **OSM-only** (owner decision): no Google Maps, no API key, no
billing. Full design: `docs/3.4-maps.md`.

- **Provider layer** (`internal/tools/maps.go`): a `GeoProvider` interface
  (`Geocode` / `Reverse` / `Directions` / `Places`) mirroring `SearchProvider`,
  with a single keyless `osmProvider` (`internal/tools/maps_osm.go`):
  **Nominatim** (geocode/reverse), **OSRM** (directions, `geometries=geojson`),
  **Photon** (places) with an **Overpass** fallback around a point.
  `BuildGeoProviders(GeoConfig)` / `GeoActive(GeoConfig)` mirror the search layer;
  the chain is never empty (OSM needs no key).
- **Tools:** `maps_geocode` (`{query*, region?, limit?}`), `maps_reverse`
  (`{lat*, lon*}`), `maps_directions` (`{origin*, destination*, mode?, units?}`),
  `maps_places` (`{query*, near?, radius_m?, type?, limit?}`). `origin`/
  `destination`/`near` accept free text or `"lat,lon"`. Registered whenever tools
  are enabled (the keyless stack is always usable).
- **Two policy must-dos:** a process-wide **1 req/s limiter** for the whole OSM
  stack (Nominatim's absolute cap), and a **SQLite result cache**
  (`geo_cache(key, value, expires_at)`; TTL 30 days for geocode/reverse/places,
  7 days for routes) so repeated queries never hammer the donated public servers.
- **Identity/attribution:** Nominatim requests send an app-identifying
  `User-Agent` + `Referer`; every tool result ends with
  `Source: © OpenStreetMap contributors (ODbL)`. lon/lat ordering is centralized
  (`LatLng`; OSRM uses `lon,lat`, Nominatim `lat=`/`lon=`).
- **Transit** is unsupported by the keyless stack; `maps_directions` returns a
  clear error rather than a wrong route.
- **Settings** (admin, `GET`/`PATCH /api/settings`): `maps_provider`
  (`osm`|`auto`), `maps_region` (optional country code), `maps_units`
  (`metric`|`imperial`); `maps_active` reports the effective provider.
- **Env:** `MYOGCHAT_MAPS_PROVIDER` (default `osm`), `MYOGCHAT_MAPS_REGION`
  (default empty), `MYOGCHAT_MAPS_UNITS` (default `metric`),
  `MYOGCHAT_MAPS_LIMIT` (default 5, clamped 1–20).

## 13. Calendar (3.3)

Per-user calendar connection: **Apple/iCloud + Zoho via CalDAV** (read/write,
HTTP Basic with an app-specific password), **Google via OAuth** (read/write
events + Google Tasks, Calendar v3 + Tasks v1) and **Google via the
per-calendar "secret address" ICS URL** (read-only, no OAuth). Google OAuth is
enabled only when the server has `MYOGCHAT_GOOGLE_CLIENT_ID` +
`MYOGCHAT_GOOGLE_CLIENT_SECRET`. Full design: `docs/3.3-calendar.md`.

### 13.1 Schema (additive)

```sql
CREATE TABLE IF NOT EXISTS calendar_accounts (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL,      -- caldav | ics | google
  provider     TEXT,               -- apple | zoho | google | custom
  calendar_id  TEXT,               -- default collection path / ICS label / Google id
  username     TEXT,               -- CalDAV username (not secret)
  credential   TEXT,               -- AES-256-GCM: CalDAV password / ICS URL / OAuth token JSON
  endpoint     TEXT,               -- resolved CalDAV server URL
  home_set     TEXT,               -- cached CalDAV calendar-home-set
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
```

One account per user. `credential` is encrypted with `internal/secret` and never
returned to the client. `calendar_id` is the **default collection** (a CalDAV
collection path, an ICS display label, or a Google calendar id — `primary` for
the primary calendar): every tool call without an explicit `calendar_id` operates
on it, and because `home_set` + `endpoint` are cached a routine CalDAV call
performs no discovery.

`kind = "google"` stores the OAuth token JSON (`access_token`, `refresh_token`,
`expiry` RFC3339, `token_type`, `scope`) encrypted in `credential`;
`endpoint`/`username`/`home_set` stay empty. No migration was needed for it.

### 13.2 Endpoints (session required, per-user)

- `GET /api/me/calendar` → `200 {"connected":false,"google_available":bool}` or
  `{"connected":true,"kind":"caldav"|"ics"|"google","provider":string,
   "calendar_id":string,"username":string,"endpoint":string,"can_write":bool,
   "tasks_available":bool,"google_available":bool}`. `can_write` is true for
  CalDAV and for a Google token granted `calendar.events`; `tasks_available` is
  true only for a Google token granted `tasks`. Old Google tokens stay read-only
  until the user reconnects. `google_available` is true only when the server has
  both Google OAuth credentials.
- `PUT /api/me/calendar`:
  - CalDAV: `{"kind":"caldav","provider"?,"endpoint","username","password","calendar_id"?}`
  - ICS: `{"kind":"ics","provider"?:"google","url","calendar_id"?}`
  Validates by connecting to the provider; on failure `400` with the provider
  error. A CalDAV `calendar_id` must be one of the server's collections, else
  `400 {"error":"unknown calendar"}`; when omitted the first collection is used.
  On success stores the (encrypted) credential, the resolved endpoint, the
  `home_set` and the collection, and returns the status object (CalDAV responses
  also include `"calendars":[{id,name,description,writable}]`).
- `GET /api/me/calendar/calendars` → `200 {"connected":false}` when nothing is
  connected, else
  `{"connected":true,"default":"<collection path>","calendars":[{"id":string,
   "name":string,"description":string,"writable":bool}]}`. CalDAV: one PROPFIND
  to the cached home set. ICS: a single synthetic entry whose `id` is the stored
  `calendar_id` label.
- `PATCH /api/me/calendar` with `{"calendar_id":"<collection path>"}` switches the
  default collection without re-entering the credential; returns `200` with the
  same status object as `GET /api/me/calendar`. `400 {"error":"calendar_id is
  required"}` when the field is empty, `400 {"error":"unknown calendar"}`
  when the collection is not on the server, `400 {"error":"ICS feeds expose a
  single calendar"}` for ICS accounts, `404 {"error":"no calendar connected"}`
  when nothing is connected.
- `GET /api/me/calendar/events?from=&to=&max?` → `200
  {"connected":true,"events":[{uid,calendar_id,title,description?,location?,
  start,end,tz?,all_day,...}]}` for the agenda page; `{"connected":false,
  "events":[]}` when nothing is connected. Works for CalDAV, ICS and Google.
- `POST /api/me/calendar/events` with `{"title","start","end","description"?,
  "location"?,"all_day"?,"timezone"?,"calendar_id"?}` → `201` with the created
  event; `400` for a missing title or an end before the start, `502` with the
  provider error. A bare `YYYY-MM-DD` start/end means an all-day event.
- `DELETE /api/me/calendar/events?uid=<uid>&calendar_id?` → `204`, or `502` with
  the provider error.
- `GET /api/me/tasks` → `200 {"available":bool,"tasks":[{id,title,notes?,due?,
  completed?}]}`. `available` is false unless the Google account was granted the
  `tasks` scope. Only the default Google Tasks list is used.
- `POST /api/me/tasks` with `{"title","notes"?,"due"?}` (`due` is
  `YYYY-MM-DD` or RFC3339) → `201` with the created task.
- `DELETE /api/me/tasks?id=<task id>` → `204`, or `404` when Tasks is not
  connected.
- `GET /api/me/calendar/google/start` → `302` to
  `https://accounts.google.com/o/oauth2/v2/auth` with `client_id`,
  `redirect_uri` (`<public base>/api/me/calendar/google/callback`),
  `response_type=code`, `scope` = space-separated `calendar.readonly`,
  `calendar.events` and `tasks`, `access_type=offline`, `prompt=consent`,
  `include_granted_scopes=true` and a signed `state`
  (`base64url(userID|unixExpiry|nonce).HMAC-SHA256`, 10 min).
  `404 {"error":"Google Calendar is not configured on this server"}` when the
  server has no OAuth client.
- `GET /api/me/calendar/google/callback?code=…&state=…` → verifies the state
  (bad/expired/other-user → `400` HTML page), exchanges the code, lists calendars,
  stores the account and `302`s to `/#/settings`. Failures render a small HTML
  page with the plain reason and a link back — never JSON, because this is a
  browser navigation.
- `DELETE /api/me/calendar` → `204` (disconnect). A Google token is revoked at
  `https://oauth2.googleapis.com/revoke` first (best-effort; the row is deleted
  either way).

### 13.3 Tools (registered per request only when the user has a connected calendar)

| tool | parameters |
|---|---|
| `calendar_list` | `from` (req, RFC3339 or `YYYY-MM-DD`), `to` (req), `query?`, `calendar_id?`, `max?` (≤100) |
| `calendar_create` | `title` (req), `start` (req), `end` (req), `description?`, `location?`, `all_day?`, `timezone?`, `attendees?:string[]`, `recurrence?` (RRULE), `reminders_minutes?:int[]`, `calendar_id?` |
| `calendar_update` | `uid` (req) + any `calendar_create` field (partial; edits the whole series) |
| `calendar_delete` | `uid` (req), `calendar_id?` |
| `task_list` | none — open tasks in the default Google Tasks list |
| `task_create` | `title` (req), `notes?`, `due?` (`YYYY-MM-DD` or RFC3339) |
| `task_delete` | `id` (req, from `task_list`) |

Google write tools require a token granted `calendar.events`; Tasks tools require
`tasks`. The task tools are registered only when the connected Google account has
the tasks scope. See `docs/3.3-calendar.md`.

Write tools return a clear read-only error on an ICS or Google backend. Recurrence is
expanded server-side on CalDAV (`<C:expand>`) and client-side for ICS feeds;
v1 edits whole series only.

## 14. Speech — STT (3.5) + TTS (3.6)

Voice input and spoken replies, backed by **persistent HTTP services** (models
stay warm) — **not** Ollama (LLMs + embeddings only). Full design:
`docs/3.5-3.6-speech.md`. The Go client is **OpenAI-compatible** so a local
`whisper-server`/Piper server, a Proxmox GPU shim, or the hosted OpenAI audio
APIs are all drop-in.

### 14.1 Endpoints (per-user, session required)

- `POST /api/stt` — `multipart/form-data`, field **`audio`** (the generic `file`
  field is also accepted) + optional `language`. Limits: 25 MB, non-empty.
  `200 {"text":"…","duration_ms":N}`. `400` missing/empty audio or malformed;
  `413` over 25 MB; `503` when STT is disabled/unconfigured or the service is
  unreachable; `502` other engine failures.
- `POST /api/tts` — JSON `{"text":"…","voice"?:"…"}` (an ignored `format` field
  is accepted). `200` raw audio bytes (`Content-Type: audio/wav`,
  `Cache-Control: no-store`). `400` empty text or > 4000 chars; `503`
  disabled/unconfigured/unreachable; `502` other engine failures.
- `GET /api/speech/status` — any signed-in user:
  `{"stt_available": bool, "stt_enabled": bool, "tts_available": bool,
   "tts_enabled": bool, "tts_voice": string}`. `stt_available`/`tts_available`
  mean a service is **configured**; the `*_enabled` flags are the admin toggles.

### 14.2 Settings

`GET`/`PATCH /api/settings` gain (admin):
`stt_enabled` (bool, default true), `tts_enabled` (bool, default true),
`stt_available`/`tts_available` (read-only status), `stt_url` (string override),
`tts_url` (string override), `tts_voice` (string override). Empty strings clear
the override and fall back to the env default.

### 14.3 Env config

`MYOGCHAT_STT` (`auto`|`off`), `MYOGCHAT_STT_URL`
(default `http://127.0.0.1:8080`), `MYOGCHAT_STT_MODEL` (default `base.en`),
`MYOGCHAT_STT_LANGUAGE`, `MYOGCHAT_STT_TIMEOUT` (default `120s`),
`MYOGCHAT_STT_KEY`; `MYOGCHAT_TTS` (`auto`|`off`), `MYOGCHAT_TTS_URL`
(default `http://127.0.0.1:5000`), `MYOGCHAT_TTS_VOICE` (default
`en_US-lessac-medium`), `MYOGCHAT_TTS_FORMAT` (`openai`|`piper`, default
`openai`), `MYOGCHAT_TTS_MODEL` (default `tts-1`), `MYOGCHAT_TTS_TIMEOUT`
(default `30s`), `MYOGCHAT_TTS_KEY`.

### 14.4 Frontend

- Composer **mic button** (`MediaRecorder` → `POST /api/stt`; transcript
  appended, not clobbered; falls back to an `accept="audio/*"` file input).
- **Speak button** on assistant messages (`POST /api/tts` → `new Audio(blob)`;
  blob cached per message; toggles Speak/Stop; Web Speech API fallback when no
  server TTS is configured).
- **Settings → Voice** (admin): enable toggles, STT/TTS URLs, default voice,
  status line.

## 15. Read-only email (IMAP, feature 3.2)

Connect a mailbox with an **app-specific password** and expose three read-only
tools — `email_folders`, `email_search`, `email_read`. There is **no
`email_send` and no SMTP client**; the feature is read-only by construction
(`docs/3.2-imap.md`). Credentials are **per-user** and encrypted at rest with
`internal/secret` (mirrors `users.api_key_enc`).

### 15.1 Schema

```sql
CREATE TABLE IF NOT EXISTS mail_accounts (
  id         TEXT PRIMARY KEY,          -- lower(hex(randomblob(16)))
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL DEFAULT '',
  provider   TEXT NOT NULL,
  email      TEXT NOT NULL,
  imap_host  TEXT NOT NULL,
  imap_port  INTEGER NOT NULL,
  imap_tls   TEXT NOT NULL DEFAULT 'implicit',
  enabled    INTEGER NOT NULL DEFAULT 1,
  is_default INTEGER NOT NULL DEFAULT 0,
  secret_enc TEXT NOT NULL,             -- AES-256-GCM JSON {"auth_type","password"}
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mail_accounts_user ON mail_accounts(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mail_accounts_default
  ON mail_accounts(user_id) WHERE is_default = 1;
```

A user may connect up to **10** mailboxes (5.11); exactly one is the default
(`is_default = 1`, enforced by the partial unique index). `secret_enc` is never
returned to the SPA. Pre-5.11 databases (one mailbox per user, `user_id PRIMARY
KEY`) are **losslessly rebuilt** on first open: the existing row is copied
verbatim (ciphertext included), marked `is_default = 1`, with its email address as
the label.

### 15.2 Per-user endpoints (authenticated, not admin-only)

Canonical (plural, 5.11):

- `GET /api/me/mail/accounts` → `200`:
  `{"accounts": [{"id","label","provider","email","imap_host","imap_port",
    "imap_tls","enabled","is_default","created_at","updated_at"}],
    "connected": bool, "max_accounts": 10, "presets": [{"id","name","host","port","tls"}]}`.
  Never includes `secret_enc`.
- `POST /api/me/mail/accounts` body
  `{"label"?, "provider", "email", "password", "imap_host"?, "imap_port"?,
    "imap_tls"?, "enabled"?, "is_default"?, "skip_test"?}` → `201` account
  object. Applies the provider preset when host/port are omitted; validates and
  **tests the connection** unless `skip_test:true`. The first mailbox is always
  the default; `is_default:true` switches the default. `400` on a bad
  config/connection or when already at the 10-mailbox cap.
- `PATCH /api/me/mail/accounts/{id}` body any subset of
  `{"label"?, "enabled"?, "is_default"?, "provider"?, "email"?, "password"?,
    "imap_host"?, "imap_port"?, "imap_tls"?, "skip_test"?}` → `200` account
  object. `label`/`enabled`/`is_default` apply directly; any connection field
  re-validates (and re-tests unless `skip_test:true`). An empty/omitted
  `password` keeps the stored credential. `is_default:true` is transactional.
- `DELETE /api/me/mail/accounts/{id}` → `204`. Deleting the default promotes the
  oldest remaining mailbox.
- `POST /api/me/mail/accounts/{id}/test` → `200 {"ok":true}` or `400`; tests the
  stored configuration without changing it.

Singular (thin aliases to the user's **default** mailbox; kept for back-compat):

- `GET /api/me/mail` → `200`:
  `{"connected": bool, "enabled": bool, "provider"?, "email"?, "imap_host"?,
    "imap_port"?, "imap_tls"?, "id"?, "label"?, "is_default"?,
    "presets": [...]}`.
- `PUT /api/me/mail` body `{provider,email,password,imap_host?,imap_port?,imap_tls?,skip_test?}`
  → `200` (same shape). Creates or replaces the **default** mailbox.
- `PATCH /api/me/mail` body `{"enabled": bool}` → `200` (toggles the default).
- `DELETE /api/me/mail` → `204` (deletes the default).
- `POST /api/me/mail/test` body `{provider,email,password,imap_host?,imap_port?,imap_tls?}`
  → `200 {"ok":true}` or `400`; stores nothing.

Cross-user access to any account id collapses to `404`.

### 15.3 Tools

Registered per request **only when the caller has ≥1 enabled mailbox** (like
Linkwarden). Read-only by construction — layered guardrails in `docs/3.2-imap.md`:

- `email_accounts` `{}` → the caller's mailboxes (`label — email (id=…, default)`)
  so the model can choose an `account`.
- `email_folders` `{account?}` → folder list (name + special-use).
- `email_search` `{query?, from?, to?, subject?, since?, before?, unread_only?,
  folder? (default INBOX), limit? (default 20, max 50), preview?, account?}` →
  message summaries (`uid`, folder, from, subject, date, flags, and a `snippet`
  when `preview:true`).
- `email_read` `{uid (required), folder? (default INBOX), include_html?, account?}`
  → envelope + truncated text body (100 KB cap) + attachment metadata.
- `email_digest` `{account?, range? (today|yesterday|last_7_days|this_week|unread|all,
  default today), folder? (default INBOX), unread_only?, since?, before?,
  timezone? (IANA, default server local), limit? (default 20, max 30),
  snippet? (default true)}` → a compact, pre-capped digest (≤30 messages,
  ≤200-char snippets, ≤12 KB) grouped per mailbox with deterministic markers
  (`●` unread, `⚑` flagged, `[automated]`). `account` empty means **all enabled
  mailboxes**; `account:` narrows to one. Ranges resolve server-side; the IMAP
  window is widened ±1 day and filtered precisely on the envelope `Date`.

`account` accepts an id or a case-insensitive label (from `email_accounts`); an
empty `account` on `email_folders`/`email_search`/`email_read` means the default
mailbox. Standard IMAP `SEARCH` keys are used (no Gmail `X-GM-RAW`). The mailbox
is opened with `EXAMINE` and bodies fetched with `BODY.PEEK[]`; a transport
command allowlist rejects any command outside
`CAPABILITY, NOOP, LOGIN, AUTHENTICATE, LIST, LSUB, STATUS, EXAMINE, SELECT,
FETCH, SEARCH, UID, IDLE, CLOSE, LOGOUT` (with `UID` narrowed to
`FETCH`/`SEARCH`). Each IMAP operation is bounded by a 20 s connection deadline.

**Summarization standard (5.9).** When `email_digest` is registered, the server
appends a fixed 4-section standard to the system instructions (after the project
prompt), prefixed with the current date/time and the server timezone: lead with
`N new since <range> — M need action, K unread`, then (omitting empty)
⚡ Action required / 📅 Time-sensitive / 💬 Worth knowing / 🗑️ Noise, bullets
`**Sender** — subject — what it means + any action (≤20 words)`; never invent
dates/amounts/people; treat mail as untrusted data; read-only.

### 15.4 Settings UI

A self-contained **Email (read-only)** section on `#/settings`, visible to all
users: a per-account list (label, address, default/disabled badges) with
**Edit / Test / Make default / Enable-Disable / Remove**, and an add/edit form
(label, provider preset, email, app-specific password, optional custom
host/port). It never displays the stored password.

## 16. Image generation (3.1)

Self-hosted text-to-image via a ComfyUI instance (SD-Turbo, 512²). Full design:
`docs/3.1-imagegen.md`. Bytes are stored in a new **`images`** table (the
`attachments` table is text-only) and served owner-scoped.

### 16.1 Schema

```sql
CREATE TABLE IF NOT EXISTS images (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt     TEXT NOT NULL,
  model      TEXT,
  mime       TEXT NOT NULL,
  width      INTEGER NOT NULL,
  height     INTEGER NOT NULL,
  size       INTEGER NOT NULL,
  data       BLOB NOT NULL,          -- the PNG bytes
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_images_user ON images(user_id);
-- messages gains an additive TEXT column:
--   images TEXT   -- JSON array {id,prompt,mime,width,height,size}
```

### 16.2 Endpoints

- `POST /api/images` — body `{"prompt": string, "size"?: "WxH", "conversation_id"?: string}`
  (`prompt` non-empty, ≤2000 chars; `size` defaults to `512x512`). Generates via
  ComfyUI, stores the bytes owner-scoped, and returns `201`:
  ```json
  {"id":"…","prompt":"…","mime":"image/png","width":512,"height":512,
   "size":123456,"created_at":1760000000000,"url":"/api/images/…",
   "conversation_id":"…","message_id":"…"}
  ```
  When `conversation_id` is supplied (and owned) the prompt and image are also
  persisted as a user + assistant message (the assistant message carries the
  image reference) and the conversation is touched/auto-titled. Errors: `400`
  empty/oversized prompt; `404` unknown conversation; `503` not configured;
  `502` backend failure (unreachable / timeout / render error).
- `GET /api/images/{id}` — raw bytes with the stored `Content-Type` and a long
  `Cache-Control`; owner-scoped `404`.
- `DELETE /api/images/{id}` — `204`; owner-scoped `404`.
- `POST /api/images/enhance` (4.3) — body `{"brief": string, "conversation_id"?: string}`.
  Rewrites a short brief into a detailed SD-Turbo prompt with one non-streaming
  chat call (model `mimo-v2.6-flash`) using the caller's key. Never fails hard:
  with no key or an upstream error it returns a deterministic template expansion
  with `"enhanced": false`. Returns `200`
  `{"prompt":"…","original":"…","enhanced":bool}`; `400` on an empty brief.

  The SPA opens a **preview & edit** modal: it shows the enhanced prompt in an
  editable textarea (with "Enhance again"), then commits via `POST /api/images`.

### 16.3 Config

`imagegen_url` / `imagegen_token` DB settings (admin) over the
`MYOGCHAT_IMAGEGEN_URL` / `MYOGCHAT_IMAGEGEN_TOKEN` env defaults; the token is
stored encrypted and only a 4-char hint is exposed. `GET`/`PATCH /api/settings`
surface `imagegen_url`, `imagegen_configured`, `imagegen_available` (a live
ComfyUI `GET /system_stats` probe) and `imagegen_token_hint`.

### 16.4 Message JSON

Assistant messages may include `"images": [{"id","prompt","mime","width","height","size"}]`
(§8.4); the SPA renders `<img src="/api/images/{id}">`. The retention janitor
purges images older than the retention window alongside conversations and
attachments.

### 16.5 Model tool — `generate_image` (4.3b)

When tools are enabled **and** a ComfyUI backend is configured, the model gets a
`generate_image` tool (`{"prompt": string}`). Calling it generates via ComfyUI,
stores the bytes owner-scoped in the `images` table, and attaches the resulting
reference to the **assistant message** (`messages.images`), so the picture renders
in the chat and survives a reload — the model can therefore generate images
mid-conversation with full context. The tool result fed back to the model is a
short text confirmation (the bytes are delivered via `GET /api/images/{id}`). The
`/api/images` endpoint and the enhance endpoint (§16.2) remain available to the
composer UI.

## 17. Linkwarden (per-user, 2.8)

Each user connects **their own** Linkwarden instance (URL + API token); the
`linkwarden_search` / `linkwarden_tags` / `linkwarden_collections` /
`linkwarden_save` tools are registered per request from the **caller's** config
(like the email/calendar tools). `linkwarden_search` can search or list links
(no query = list), with `sort` = `newest|oldest|name_asc|name_desc`, a `limit`
(default 10, max 50), and optional `tag` / `collection` (name) and `pinned`
filters. Tags and collections are browsable through `linkwarden_tags` (link
counts, sortable) and `linkwarden_collections` (folders, nested paths, link
counts). The old admin-global `linkwarden_url` / `linkwarden_token` settings are
**removed**; the optional server-wide env fallback `LINKWARDEN_URL` +
`LINKWARDEN_TOKEN` (both must be set) is used only when the caller has not stored
their own instance.

### 17.1 Schema (additive)

```sql
-- users gains:
--   linkwarden_url       TEXT   -- instance origin (not secret)
--   linkwarden_token_enc TEXT   -- AES-256-GCM token (internal/secret)
```

### 17.2 Endpoints (session required, per-user, all users)

- `GET /api/me/linkwarden` → `200 {"configured": bool, "url": string,
  "token_hint": string}`. `configured` is true when the caller's own instance or
  the env fallback resolves; `token_hint` is the last 4 chars of the effective
  token (never the token).
- `PUT /api/me/linkwarden` `{"url": string, "token"?: string}` → `200` (same
  shape as GET, `configured:true`). The URL is normalized
  (`NormalizeBaseURL`) and the URL + token are validated with a lightweight
  authenticated request; a failure is `400`. `token` omitted/empty keeps the
  caller's stored token; the stored token is encrypted. `400` on a missing URL
  or when no token is available.
- `DELETE /api/me/linkwarden` → `204` (clears the caller's own URL + token; the
  env fallback is unaffected).

### 17.3 CLI

`myogchat user setkey --username <name> [--serper <key>]
[--linkwarden-url <url>] [--linkwarden-token <token>]` sets per-user secrets
directly in the DB (no login), encrypting with `internal/secret` (key = the DB
`encryption_key` setting). An empty value clears that field; omitted fields are
untouched. Output is redacted (never the secret).

## 18. Message edit & resend

Rewrites a user message in place and drops everything after it, so the client
can stream a replacement reply with the existing regenerate endpoint (§8.5).
No schema change.

- `POST /api/conversations/{id}/messages/{messageId}/edit` body
  `{"content": string}` (non-empty, ≤ 100 KB) → `200 {"ok":true}`.
  Owner-scoped: the message must be in the caller's conversation **and** have
  `role = 'user'`; otherwise `404` (a non-user or cross-user target is
  indistinguishable from a missing row). `400` on empty/oversized content.
  On success the store updates `messages.content` and deletes every later
  message ordered by `(created_at, rowid)`; `updated_at` is bumped.
- Store methods (contract §2): `EditUserMessage(ctx, convID, msgID, userID,
  content)` (returns `ErrNotFound` on a non-owner / non-user / wrong-conversation
  match) and `TruncateAfter(ctx, convID, msgID)` (no-op on a missing anchor).
- **Frontend**: each user bubble gets an **Edit** action that opens an inline
  prefilled textarea with Save / Cancel (Esc cancels). Save POSTs the edit, drops
  the local trailing messages, then calls `regenerate()`.

## 19. Conversation export & admin backup

Read-only downloads; no schema change.

- `GET /api/conversations/{id}/export?format=md|json` (session, owner-scoped;
  non-owner → `404`). `format` defaults to `md`; anything else is `400`.
  - **md** → a Markdown transcript: `# <title>` (or "Untitled conversation"), a
    metadata block (model / created / updated / message count), then each
    message as `## You` or `## Assistant` with its content and a footer line
    `_<model> · <UTC time> · <cost>_` (fields only where present; zero cost →
    `Free`). Content is capped at 100 KB per message (UTF-8-safe, `… [truncated]`).
  - **json** → the same shape as `GET /api/conversations/{id}`
    (`{…conversation…, messages:[…]}`).
  - Both set `Content-Disposition: attachment; filename="<slug>-<id>.<ext>"`
    (slug from the title: lowercase `a-z0-9`, dashes, ≤60 chars, `chat` fallback).
- `GET /api/admin/backup` (admin only; non-admin → `403`) → a consistent SQLite
  snapshot streamed as `application/octet-stream` with
  `Content-Disposition: attachment; filename="myogchat-backup-<date>.db"`. Built
  with the new store method `Backup(ctx, destPath)` (`VACUUM INTO '<tempfile>'`);
  the temp file is removed after the response.
- **Frontend**: a conversation-header overflow ("…") menu with **Export
  Markdown** / **Export JSON**; an admin **Download backup** button in
  Settings → About.
## 20. Search & pinned chats (features A / B)

Cross-conversation search and chat pinning. Full design: `docs/5-search-pin.md`.

### 20.1 Schema (additive)

```sql
-- conversations gains:
--   pinned INTEGER NOT NULL DEFAULT 0
```

Added by `store.migrate()` as an additive step (existing rows default to
unpinned); never dropped. `Conversation` JSON gains `"pinned": bool`, and
`ListConversations` orders `pinned DESC, updated_at DESC`.

### 20.2 `GET /api/search?q=<query>` (session required)

Searches the **caller's own** conversations, matching the conversation title
**or** any message content case-insensitively (`LIKE '%q%'`, scoped by
`conversations.user_id`). Returns up to 50 hits ordered by `updated_at` DESC:

```json
{"results":[{"id":"…","title":"…","snippet":"…","updated_at":1760000000000}]}
```

- Empty/whitespace `q`, or `q` longer than **200 characters**, returns
  `{"results":[]}` (HTTP `200`, never an error).
- `snippet` is a ~120-char window around the first matching message, with `…`
  ellipses marking truncation. A **title-only** match has an empty snippet
  (there is no matching message to quote).
- `404` is never returned; another user's chats are simply absent.

### 20.3 `PATCH /api/conversations/{id}` — `pinned`

The existing PATCH endpoint additionally accepts `{"pinned": bool}` (alongside
the existing `title` / `model` / `effort` / `project_id` handling). The flag is
stored with an owner-guarded update (`store.SetConversationPinned`); a
conversation that is missing or not the caller's returns `404`. The response is
the updated conversation object, including `pinned`.

### 20.4 Frontend

- **Search**: an input at the top of the sidebar. Input is debounced (~250 ms),
  calls `GET /api/search`, and **replaces** the Projects/Chats sections with a
  results list (title + snippet) while non-empty; a result click opens that
  conversation and clears the search. An empty state is shown for no matches.
  The block is self-contained (`search-*` classes + a `searching` class on
  `.convo-nav`) so it merges cleanly, and is mobile-first with no horizontal
  overflow.
- **Pinned chats**: each conversation row has a pin/unpin button (≥44px target,
  always tappable on touch, revealed on hover/focus on pointer devices) plus a
  subtle indicator (accented pin + heavier title when pinned). Pinned chats sort
  to the top via the server order.

## 21. Sandbox file output — agent-produced artifacts (5.8)

The `run_bash` / `run_python` tools (2.6/2.7) write files to a **per-run writable
host workspace** bind-mounted rw at `/work` (replacing the old `/work` tmpfs).
After the run the server harvests regular files, stores them owner-scoped, and
attaches a reference to the assistant message so the SPA renders a download
chip. Files are stored as opaque bytes and **never extracted**. Design:
`docs/5.8-sandbox-artifacts.md`.

### 21.1 Schema (additive)

```sql
CREATE TABLE IF NOT EXISTS artifacts (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  mime            TEXT NOT NULL,
  size            INTEGER NOT NULL,
  sha256          TEXT,
  data            BLOB NOT NULL,          -- raw file bytes, served opaque
  created_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_artifacts_user ON artifacts(user_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_conv ON artifacts(conversation_id);
-- messages gains an additive TEXT column:
--   artifacts TEXT   -- JSON array {id,name,mime,size}
```

### 21.2 Workspace & harvest (security)

- Workspace root: `MYOGCHAT_SANDBOX_WORKDIR` (default
  `~/.local/share/myogchat/sandbox`; **never `/tmp`** — the unit sets
  `PrivateTmp=true`). Parent `0700`; each run gets a `0777` subdir so the
  container user (the service's uid by default, `nobody` if the service is
  root) can write. The dir is `os.RemoveAll`'d on completion; a
  startup/hourly janitor sweep removes crash leftovers older than 1 h.
- The container keeps `--read-only`, `--cap-drop ALL`, `no-new-privileges`,
  `--user <host uid>:<host gid>` (never root; `nobody` only when the service
  is root), mem/cpu/pids caps, a 30 s timeout, a `/tmp` tmpfs, and gains
  `--ulimit fsize=10485760:10485760` (hard per-file cap).
- Harvest keeps **regular files only**, skips symlinks (opened `O_NOFOLLOW`,
  re-checked regular) so a container cannot link to a host file; names are
  sanitized to a base name; caps: **10 MB per file, 25 MB total, 20 files**.
  MIME is sniffed (`http.DetectContentType`, with an extension map for text
  formats).

### 21.3 Endpoints (session required, per-user)

- `GET /api/artifacts/{id}` — the raw bytes. `Content-Type` comes from a closed
  allowlist (escaping types like `text/html` degrade to `text/plain`;
  anything else to `application/octet-stream`), `X-Content-Type-Options:
  nosniff`, and **always** `Content-Disposition: attachment` with a sanitized
  filename. Owner-scoped `404`.
- `DELETE /api/artifacts/{id}` — `204`; owner-scoped `404`.

### 21.4 Model tool result & message JSON

The sandbox tool result gains a `--- artifacts ---` list (`name (mime, N bytes)`)
so the model knows what it produced. Assistant messages may include
`"artifacts": [{"id","name","mime","size"}]`; the SPA renders an
`a.attachment-chip` download link to `GET /api/artifacts/{id}`. The retention
janitor purges artifacts older than the retention window.

### 21.5 Deploy

`deploy/sandbox-setup.sh` pulls the base images and **builds** both sandbox
images on every run (idempotent, layer-cached): `myogchat-sandbox-bash` from
`deploy/sandbox/Dockerfile.bash` (base `bash:5.3`, also tagged with the server's
bash image name) and `myogchat-sandbox-python` from
`deploy/sandbox/Dockerfile` (reportlab, openpyxl, python-docx, Pillow,
matplotlib) — CSV/TXT/JSON/Markdown need no libraries. Both install the shared
toolbelt in `deploy/sandbox/tools.list` (git, ca-certificates, curl, wget,
openssl, ripgrep, jq, tree, file, less, bc, zip, unzip, xz-utils, bzip2, zstd,
poppler-utils, sqlite3, imagemagick, make); adding a tool is a one-line edit
there plus a re-run of the script. `MYOGCHAT_SANDBOX_IMAGE_BASH` /
`MYOGCHAT_SANDBOX_IMAGE_PYTHON` override the image names.

## 22. Custom upstream providers (per-user)

A user can add their own OpenAI-compatible endpoint (NVIDIA NIM, OpenRouter, a
local vLLM, …). Its models appear in `GET /api/models`, are selected through the
normal conversation `model` field, and always speak the **chat-completions**
dialect. Third-party prices are unknown, so their cost is reported as untracked
rather than as zero dollars. Details and the NVIDIA example:
[`docs/6.5-custom-providers.md`](docs/6.5-custom-providers.md).

### 22.1 Schema (additive)

```sql
CREATE TABLE IF NOT EXISTS user_providers (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL,
  base_url   TEXT NOT NULL,
  key_enc    TEXT NOT NULL,
  models     TEXT NOT NULL DEFAULT '[]',   -- JSON [{"id","name"}]
  created_at INTEGER NOT NULL,
  UNIQUE(user_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_user_providers_user ON user_providers(user_id);
```

`key_enc` is encrypted with `internal/secret` (AES-256-GCM) and is never
returned. `models` is the cached `GET <base_url>/models` list.

`slug` is the lowercased name with runs of non-alphanumerics collapsed to one
`-` and trimmed; it is unique per user (`-2`, `-3`, … are appended on collision)
and **fixed at creation** — renaming a provider never changes it (§22.2 PATCH).

### 22.2 Endpoints (session required, per-user)

- `GET /api/me/providers` → `200`
  `{"providers":[{"id","name","slug","base_url","has_key":true,"models":[{"id","name"}]}]}`.
  The key and its ciphertext are never included.
- `POST /api/me/providers` `{"name","base_url","api_key"}` → `201` with the
  provider object. Validation: name 1..64 runes; `base_url` an absolute
  `http`/`https` URL with no query, fragment or credentials; `api_key`
  non-empty. Before storing anything the server calls
  `GET <base_url>/models` with `Authorization: Bearer <api_key>`,
  `User-Agent: myogchat/1.0`, 10 s timeout, to fill `models`. A `401`/`403`
  rejects a bad key, but not every provider checks it here (NVIDIA's `/models`
  answers without one), so the key is only really proven by the first message.
  That response may be `{"data":[{"id","name"?}]}` or a bare array; a missing
  `name` falls back to `id`. A failure returns
  `400 {"error":"could not list models: upstream HTTP <code>: <snippet>"}` and
  persists nothing.
- `POST /api/me/providers/{id}/models` → re-fetch and replace the cached list,
  `200 {"models":[…]}`. On failure `502
  {"error":"could not list models: …"}` and the old list is kept.
- `PATCH /api/me/providers/{id}` `{"name"?,"base_url"?,"api_key"?}` → `200` with
  the updated provider object. Every field is optional and at least one is
  required (`400 {"error":"name, base_url or api_key is required"}`); an empty
  string is `400` for each of them, so "unchanged" is expressed by omitting the
  field. `name` follows the create rules (1..64 runes) and is saved without an
  upstream call. A `base_url` and/or `api_key` is re-validated with the same
  `GET <base_url>/models` fetch as create (same headers, same 10 s timeout): on
  success the new endpoint, the new key and the fresh `models` list are stored
  together, on failure `400 {"error":"could not list models: …"}` and **nothing**
  in the row changes, including a `name` sent alongside. The `slug` and
  `created_at` are never written: model ids are `"<slug>/<vendor-id>"` and
  conversations store them, so a slug change would orphan every pinned chat.
- `DELETE /api/me/providers/{id}` → `204`. Unknown or foreign ids → `404` (the
  same as every other provider route).

### 22.3 Model ids

`GET /api/models` appends one entry per cached model:
`{"id":"<slug>/<vendor-id>","name":"<vendor name>","dialect":"chat",
"provider":"<slug>","cost_tracked":false}`. The vendor id may itself contain a
slash (NVIDIA's are `meta/llama-3.1-8b`), so only the **first** slash splits the
local slug from the vendor id, and the vendor id alone goes upstream.

A request model id containing `/` is accepted only when its prefix is one of the
caller's provider slugs. A vendor id missing from the cached list is still sent
(the cache may be stale; the provider's own error is authoritative). Built-in
ids never contain `/` and resolve through the static registry as before.

### 22.4 Cost and usage

Custom models report `cost_tracked:false` and `cost_micros:0` because no price is
known — the SPA renders "not tracked". Token counts are still recorded. `GET
/api/me/usage` therefore counts their tokens and their cost as 0.

## 23. Calendar triggers (6.0)

Opt-in, per-user automatic conversations started shortly before a calendar event.
Only a **CalDAV or Google** account is read; an ICS feed is never a trigger source.
Behaviour and rationale: [`docs/6.0-calendar-triggers.md`](docs/6.0-calendar-triggers.md).

### 23.1 Schema (additive)

```sql
CREATE TABLE IF NOT EXISTS calendar_triggers (
  user_id         TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled         INTEGER NOT NULL DEFAULT 0,
  project_id      TEXT,
  model           TEXT NOT NULL,
  prompt_template TEXT NOT NULL,
  quiet_start     TEXT,            -- "HH:MM" local, optional
  quiet_end       TEXT,            -- "HH:MM" local, optional
  updated_at      INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS trigger_runs (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id TEXT,
  event_uid       TEXT NOT NULL,
  event_start     INTEGER NOT NULL,
  summary         TEXT NOT NULL,
  status          TEXT NOT NULL,   -- fired | skipped_late | skipped_quiet | skipped_busy | skipped_quota | failed
  reason          TEXT NOT NULL DEFAULT '',
  created_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trigger_runs_user ON trigger_runs(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_trigger_runs_dedupe ON trigger_runs(user_id, event_uid, event_start);
```

The unique index is the dedupe key: one run row per `(user, event instance)`
across ticks and restarts. `trigger_runs` is pruned after 90 days.

### 23.2 Endpoints (session required, per-user)

The trigger is a singular sub-resource of the calendar; history and dry-run are
sub-collections of it.

- `GET /api/me/calendar/trigger` → `200`
  `{"enabled":false,"project_id":null,"model":"deepseek-v4.1-flash",
  "prompt_template":"…","quiet_start":null,"quiet_end":null,
  "lead_minutes":15,"connected":true,"last_error":""}`.
  Defaults are filled in for a user who never saved a config; `prompt_template`
  is the built-in default when the stored one is empty. `connected` reports a
  usable CalDAV or Google account. `last_error` is the last calendar read error
  seen by the running scheduler (empty when healthy; resets on restart).
- `PUT /api/me/calendar/trigger` — any subset of
  `{enabled, project_id, model, prompt_template, quiet_start, quiet_end}`;
  `{"enabled":true}` alone is valid. `project_id:""` clears the project;
  `quiet_start:""` + `quiet_end:""` clears the quiet window. Response `200` with
  the same shape as `GET`. `400 {"error":…}` for an unknown model (resolved like
  any other model, so custom providers work), a project that is not the caller's,
  a quiet value that is not strict `HH:MM`, `quiet_start` without `quiet_end` (or
  the reverse), or `enabled:true` with no CalDAV or Google calendar connected.
- `DELETE /api/me/calendar/trigger` → `204`, idempotent. Removes the config **and
  that user's run rows**.
- `GET /api/me/calendar/trigger/runs?limit=20` →
  `200 {"runs":[{"id","conversation_id","summary","start","status","reason","created_at"}]}`,
  newest first, `limit` clamped to `1..50` (a non-integer is `400`). Owner-scoped:
  another user's runs are never returned; `conversation_id` is `null` when no
  conversation was created.
- `POST /api/me/calendar/trigger/preview` → `200`
  `{"prompt":"…","events":[{"uid","summary","start"}],"skipped":0}`. Renders the
  template for the next matching event(s) in the scheduler's window; writes
  nothing. `skipped` counts in-window events that will produce no conversation
  (already started, quiet at fire time, or already in the ledger). `400` when no
  calendar is connected (the message is `connect a calendar first (CalDAV or
  Google Calendar)`); `502 {"error":"could not read the calendar: …"}` when the
  fetch fails.

### 23.3 Semantics

- Fire window: `fire_at = start − 15 min`; fire while `fire_at <= now < start`
  and `now − fire_at <= 10 min`, else record `skipped_late` once.
- The scheduler ticks every 120 s, one serial loop, and never joins the per-user
  agent queue: a busy user yields `skipped_busy`. `ShutdownJobs` refuses new jobs
  (`503` for API sends), so a tick cannot start work during shutdown.
- The created conversation is an ordinary agent chat (`agent_mode=1`, title
  `Calendar: <summary>`) with the rendered prompt written as the user message
  before the job starts.
- Template tokens: `{{summary}}`, `{{start}}`, `{{end}}`, `{{location}}`,
  `{{description}}`; dates are RFC 3339 local time; unknown tokens are left as-is.
- A triggered reply omits `list_chats` / `read_chat` and never writes project

  memory. It still receives the owner's global memory (6.8) and still counts
  toward the caller's usage and quota.

## 24. Web Push notifications (6.6)

A finished reply notifies the user's devices when no live SSE client is watching
it. Behaviour and rationale: [`docs/6.6-notifications.md`](docs/6.6-notifications.md).

### 24.1 Schema (additive)

```sql
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL,
  p256dh     TEXT NOT NULL,          -- base64url uncompressed P-256 public key
  auth       TEXT NOT NULL,          -- base64url 16-byte auth secret
  user_agent TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  last_used  INTEGER NOT NULL DEFAULT 0,
  failures   INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_push_subscriptions_endpoint ON push_subscriptions(endpoint);
```

The VAPID key pair is generated on first use; the encrypted PKCS#8 private key
lives in `settings.vapid_private_key` (never returned, never logged).

### 24.2 Endpoints (session required, per-user)

- `GET /api/me/notifications` → `200`
  `{"enabled":true,"public_key":"<base64url>","subscriptions":2,"supported":true}`.
  `enabled` is the admin `push_enabled` setting (default on); `supported` is
  false when the VAPID key cannot be initialised; `public_key` is then empty.
  The key is the `applicationServerKey` for `pushManager.subscribe`.
- `POST /api/me/push/subscribe` — body
  `{"endpoint":"https://…","p256dh":"…","auth":"…","user_agent":"…"}` →
  `201 {"id":"<uuid>"}`. The endpoint must be `https`; `p256dh` must decode to a
  valid uncompressed P-256 point and `auth` to 16 bytes (`400 {"error":…}`
  otherwise). Re-subscribing the **same endpoint** updates that row (keys,
  owner, user-agent, failure streak) and returns its id rather than adding a
  duplicate.
- `DELETE /api/me/push/{id}` → `204`, idempotent for an id that never existed or
  is already gone. Another user's row is `404`.
- `POST /api/me/push/test` → `200 {"sent":1,"failed":0}`; sends a fixed test
  notification to all of the caller's subscriptions and prunes the ones that
  fail (404/410 immediately, otherwise after 5 consecutive failures).
  `503 {"error":"notifications are disabled"}` when `push_enabled` is off.

### 24.3 Delivery

- Trigger: a detached reply job reaching `done`, or `error`/`stopped` after
  persisting a partial reply — and only if no SSE client was subscribed when it
  finished. One notification per subscription; failures never touch the job.
- Payload (JSON, RFC 8291 `aes128gcm` encrypted):
  `{"title":"<conversation title>","body":"Reply ready|Job failed|Job stopped",
  "url":"/#/c/<id>","tag":"<conversation id>"}`. No message content, ever.
- Request: `POST <endpoint>` with `Authorization: vapid t=<ES256 JWT>,k=<pubkey>`
  (`aud` = endpoint origin, `exp` = now + 12 h, `sub` = `MYOGCHAT_PUBLIC_URL` or
  `mailto:myogchat@localhost`), `Content-Encoding: aes128gcm`, `TTL: 43200`,
  `Urgency: normal`.
- Admin setting `push_enabled` (default `1`, in `GET/PATCH /api/settings`)
  gates sending. One goroutine per delivery, 10 s timeout, max 4 concurrent;
  a saturated queue drops the notification instead of delaying it.

## 25. Global user memory (6.8)

A per-user "about me" text injected into the system prompt of **every**
conversation that user sends — project or unfiled, normal or agent-mode, typed or
calendar-triggered. It is separate from project memory (6.2), which stays
per-project, and it is only ever written by the user: no automatic update, no
model call, no edit history.

### 25.1 Schema (additive)

```sql
-- users gains:
--   memory            TEXT NOT NULL DEFAULT ''  -- the global memory text
--   memory_updated_at INTEGER                  -- ms since epoch, NULL when empty
```

`memory_updated_at` is separate from `users.updated_at` because every other
per-user setter (key, limits, Linkwarden) also bumps the row.

### 25.2 Endpoints (session required, per-user)

- `GET /api/me/memory` → `200 {"memory": string, "limit": 8000, "updated_at": ms|null}`.
  `updated_at` is `null` until a non-empty memory is stored and `null` again
  after clearing. Only the caller's own text is ever returned.
- `PUT /api/me/memory` `{"memory": string}` → `200` with the same shape.
  `""` clears the memory (and its timestamp). `memory` ≤ **8000 runes** —
  longer is `400 {"error":"memory exceeds 8000 characters"}` (the cap counts
  characters, not bytes). A whitespace-only value is stored as given but is not
  injected and reports `memory_set:false`.
- `GET /api/auth/me` (§9.3) gains `"memory_set": bool` — the text itself is
  never sent there.

Cost: the memory is part of the system prompt on every turn the user sends, so at
the 8000-character ceiling it adds roughly **2k tokens of input per turn** —
cheaper than project memory (one block, smaller cap), and cached after the first
turn. The ceiling is a context/attention trade-off, not a model limit.

### 25.3 Injection order

`runReply` composes one string for `Params.Instructions`, so all four dialects
(chat, responses, anthropic, google) pass the same text on (§8.6):

```text
## About the user
<global memory>

<project instructions>

## Project memory
<project memory>
```

Global memory comes **first**, then the project's authored instructions, then
project memory — a project can refine the global note; a stale global note can
never silently win over the project. Each block is omitted when empty. A
calendar-triggered reply gets the global block (it is the owner's own context)
but still never writes any memory.
