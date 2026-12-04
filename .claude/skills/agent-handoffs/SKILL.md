---
name: agent-handoffs
description: "How work moves between agents on this team: experts never call each other; they return a structured handoff block to the orchestrator, which routes it. Use when delegating, when finishing a task, or when one agent needs something from another."
metadata:
  roster-id: S03
  owner: orchestrator
  shared-by: [orchestrator, meta-agent]
---
# Agent coordination & handoffs

## Rules
1. **Hub and spoke.** Only the orchestrator spawns agents. Experts do not use the Agent tool. They finish their task and return a report.
2. **Everything an expert needs from another expert goes through the orchestrator** as a `Handoff` entry in its final report.
3. The orchestrator runs **independent tasks in parallel**: several Agent calls in one message. It runs dependent tasks in sequence, passing the upstream report's relevant parts into the downstream prompt.
4. A subagent starts **without the conversation history**. Every delegation prompt must restate the goal, inputs (file paths), constraints, acceptance criteria, and the exact output format.

## Final report format (every expert)
```
## Result
<what was done, 3-8 bullets>
## Files changed
<path - one-line purpose>
## Verification
<commands/tests run and their outcome; say plainly if something was not verified>
## Handoff
- to: <agent> | needs: <what> | because: <why> | blocking: yes/no
## Open risks / questions
<items for the orchestrator or the user>
```

## Delegation prompt template (orchestrator)
```
Task T-<n>: <title>
Context: <2-5 lines + paths to read, e.g. docs/01-opencv-js-pipeline.md>
Inputs from other agents: <pasted interface/excerpt>
Do: <steps or goal>  Don't: <out-of-scope items, files you must not touch>
Done when: <acceptance criteria>
Report using the standard final report format.
```
