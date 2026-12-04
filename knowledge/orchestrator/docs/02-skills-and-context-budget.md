# Skills: what preloading gives each expert, and its limits

**Sources:**
- "Extend Claude with skills", Claude Code docs: https://code.claude.com/docs/en/skills (frontmatter reference, supporting
  files, skill listing budget; read 2026-12-04)
- "Create custom subagents", section "Preload skills into subagents": https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents

## Preloading

Quoted: "Use the `skills` field to inject skill content into a subagent's context at startup. This gives the subagent
domain knowledge without requiring it to discover and load skills during execution."

Quoted: "The full content of each listed skill is injected into the subagent's context at startup, up to the first 32
distinct names in the list. This field controls which skills are preloaded, not which skills the subagent can access:
without it, the subagent can still discover and invoke project, user, and plugin skills through the Skill tool during
execution."

**Consequence for us:** shared skills (for example `mat-memory-discipline` in three agents) are how experts share rules
without talking to each other. Preloading costs context, so keep each expert's list short and relevant.

## A skill that cannot be preloaded

From the frontmatter table, `disable-model-invocation`: "Set to `true` to prevent Claude from automatically loading this
skill. ... Also prevents the skill from being preloaded into subagents". Never set it on a skill an expert lists.

## Description budget

Quoted: "Put the key use case first: the combined `description` and `when_to_use` text is truncated at 1,536 characters in
the skill listing to reduce context usage."

Quoted: "Keep `SKILL.md` under 500 lines. Move detailed reference material to separate files."

## How this maps to delegation

| You need the expert to know... | Put it in |
|---|---|
| Stable rules for its whole domain | a preloaded skill (owned by meta-agent) |
| Verified facts and runnable patterns | `knowledge/<agent>/` (the expert reads it first) |
| This task's inputs, interfaces, done-when | the delegation prompt |
