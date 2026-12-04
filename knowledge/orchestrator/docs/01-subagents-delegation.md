# Claude Code subagents: how delegation actually works

**Source:** "Create custom subagents", Claude Code docs: https://code.claude.com/docs/en/sub-agents
(sections "Restrict which subagents can be spawned", "Let subagents spawn their own subagents", "What loads at startup",
"Run subagents in foreground or background"; read 2026-12-04).

## What a subagent sees when it starts (so your delegation prompt must be complete)

Quoted: "Each subagent starts with a fresh, isolated context window. It doesn't see your conversation history, the skills
you've already invoked, or the files Claude has already read." A non-fork subagent's initial context contains:

- **System prompt**: its own agent file body plus environment details (not the Claude Code system prompt).
- **Task message**: "the delegation prompt Claude writes when it hands off the work."
- **CLAUDE.md files**: every level the main conversation loads (our `CLAUDE.md` reaches every expert).
- **Git status**: a snapshot taken when the subagent starts.
- **Preloaded skills**: "full content of any skill named in the agent's `skills` field."

Not loaded: your output style, your auto memory, anything you read earlier. **Consequence for us:** paste the interface
excerpt (worker protocol, `db.js` API, token names) into the task message. Never write "as discussed above".

## Restricting who the orchestrator may spawn

Quoted: "When an agent runs as the main thread with `claude --agent`, it can spawn subagents using the Agent tool. To
restrict which subagent types it can spawn, use `Agent(agent_type)` syntax in the `tools` field."

Quoted: "The `Agent(agent_type)` allowlist syntax applies only to an agent running as the main thread with
`claude --agent`. In a subagent definition, listing `Agent` in `tools` lets that subagent spawn subagents of its own while
the depth limit allows it, but any type list inside the parentheses is ignored."

Quoted: "If you omit `Agent` from the `tools` list entirely, the agent can't spawn any subagents with the Agent tool."

**Consequence for us:** our allowlist `Agent(meta-agent, opencv-js-expert, ...)` is enforced only with
`claude --agent orchestrator`. When the orchestrator is itself a subagent, it can spawn any type, so the team rule
("experts only") is a convention you must keep yourself.

## Depth limit

Quoted: "By default, a subagent can spawn subagents of its own, up to three layers below the main conversation. At the
depth limit, Claude Code withholds the `Agent` tool from every subagent except a fork, so a subagent at the limit does its
delegated work itself and returns one summary."

Our experts carry `disallowedTools: Agent` anyway (hub-and-spoke), so depth is never more than orchestrator → expert.

## Tool filtering order

Quoted: "If both are set, `disallowedTools` is applied first, then `tools` is resolved against the remaining pool. A tool
listed in both is removed."

## Foreground and background, and parallel work

Quoted: "With nothing configured, a subagent other than `web-fetch` that Claude spawns from your main conversation starts
in the background." "Background subagents run concurrently while you continue working." and "Background subagents run
with a smaller built-in tool set than foreground subagents". Background subagents surface permission prompts in the main
session.

**Consequence for us:** to run M1's three experts in parallel, issue three Agent calls in one message. Wait for all three
reports before integrating. A background expert asking for permission shows up in the main session: answer it there.

## Blocking a subagent type entirely

Quoted: "To stop Claude from starting specific subagents with the Agent tool, add a rule for each to the `deny` array in
your settings. Use the format `Agent(subagent-name)`." Example from the page: `"deny": ["Agent(Explore)", "Agent(my-custom-agent)"]`.

## Which model an expert runs on

Source: "Choose a model": https://code.claude.com/docs/en/sub-agents#choose-a-model

Quoted: "When more than one source sets a model, Claude Code uses the first in this order: 1. The per-invocation `model`
parameter, which Claude can pass when it starts the subagent. ... 2. The `model` field in the subagent's definition".

**Consequence for us:** every expert's `model:` field was chosen on purpose (see `docs/agent-brains.md`). Do not pass
`model` on Agent calls, or you override that choice. Check what is running with `/tasks`.
