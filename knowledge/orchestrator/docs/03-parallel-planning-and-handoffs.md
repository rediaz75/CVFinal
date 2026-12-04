# Planning parallel work and routing handoffs

**Sources:**
- "Run parallel research": https://code.claude.com/docs/en/sub-agents#run-parallel-research
- "Chain subagents": https://code.claude.com/docs/en/sub-agents#chain-subagents
- "Concurrent subagent limit": https://code.claude.com/docs/en/sub-agents#concurrent-subagent-limit
- Project rules: `CLAUDE.md` ("How the team works") and `docs/expert-roster.md`

## What the docs say

- Parallel: "For independent investigations, spawn multiple subagents to work simultaneously ... Each subagent explores
  its area independently, then Claude synthesizes the findings."
- Sequence: "Each subagent completes its task and returns results to Claude, which then passes relevant context to the
  next subagent." That is exactly our hub-and-spoke handoff rule.
- Limit: "By default, at least 20 subagents can run at once in a session. At the limit, spawning another with the Agent
  tool fails with `Concurrent subagent limit reached`". Our largest batch (M0, five experts) is far below it.

## Rules that follow from the docs

1. **Freeze interfaces before fanning out.** Experts cannot see each other's work while running (fresh contexts, no
   Agent tool). If the worker message protocol is not fixed before M1, the wasm-expert and the frontend-engineer will invent
   two different ones.
2. **One message, several Agent calls** = parallel. Calls in different messages run one after another.
3. **A task depends on another task only through files or decisions.** If B needs A's output file, B waits. If B needs
   only A's *interface*, freeze the interface and run them together.
4. **Every expert returns the same report** (`Result`, `Files changed`, `Verification`, `Handoff`, `Open risks / questions`).
   Read `Handoff` first: it is the routing queue.
5. **Route a handoff by pasting, not by pointing.** The receiving expert has never seen the sender's report. Paste the
   exact excerpt (function signature, message shape, measured number) into the next delegation.
6. **Verify, don't trust.** A report that says "tests pass" without a command and its output is not accepted. Re-run the
   command yourself (skill `acceptance-criteria`).

## Ownership conflicts

Two experts must never edit the same file in one parallel batch. Check the ownership table in `CLAUDE.md` before
batching. If a change crosses owners (for example, `app.js` needs a new `db.js` function), split it: the indexeddb-expert
adds and tests the function first, then the frontend-engineer uses it.
