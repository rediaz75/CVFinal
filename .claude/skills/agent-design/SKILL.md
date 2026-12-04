---
name: agent-design
description: "Design Claude Code subagents and skills for this team: frontmatter fields, system prompts, tool limits, preloaded skills and personas. Use when creating, editing or debugging files in .claude/agents/ or .claude/skills/."
metadata:
  roster-id: S08
  owner: meta-agent
  shared-by: [meta-agent]
---
# Agent design & prompt engineering

Based on the official docs: https://code.claude.com/docs/en/sub-agents and https://code.claude.com/docs/en/skills

## Subagent files (`.claude/agents/<name>.md`)
- YAML frontmatter between `---`, then the Markdown system prompt. Required: `name` (no `:`), `description` (when to delegate).
- Useful fields:
  - `tools` or `disallowedTools`
  - `model` (`sonnet|opus|haiku|fable|inherit|<id>`)
  - `skills` (preload: the full content is injected, max 32 names)
  - `color`
  - `maxTurns`, `effort`, `memory`, `isolation: worktree`

  Unknown fields are silently ignored, so spell them exactly (camelCase).
- Subagents receive only their system prompt + environment details. They do **not** get the conversation history. The project CLAUDE.md does load unless `omitClaudeMd: true`.
- `Agent(type1, type2)` in `tools` restricts spawnable types **only when the agent runs as the main thread** (`claude --agent <name>`). Team rule: experts set `disallowedTools: Agent`, so all handoffs route via the orchestrator.
- You can't preload a skill that sets `disable-model-invocation: true`.

## Skill files (`.claude/skills/<name>/SKILL.md`)
- Frontmatter (all optional):
  - `name` (defaults to the folder name)
  - `description` (recommended; key use case first; description + `when_to_use` is capped at 1,536 chars)
  - `allowed-tools`, `user-invocable`, `disable-model-invocation`, `context: fork`, `agent`, `paths`
  - `metadata` (free-form map, which we use for roster IDs)
- Keep SKILL.md under 500 lines. Put long references in sibling files and link them.

## Prompt-writing rules for this team
- State the role, owned scope, out-of-scope items, the fixed decisions, the inputs to read, and the exact report format (`agent-handoffs`).
- Prefer concrete checklists over adjectives. Name the files the agent owns.
- Every agent has a `model:` (opus for hard reasoning, sonnet for everyday engineering and design, haiku for small, well-defined jobs), a first name and a personality in a **Who you are** section. The table is `docs/agent-brains.md`. Personas set the voice and standards, never at the expense of the facts.
