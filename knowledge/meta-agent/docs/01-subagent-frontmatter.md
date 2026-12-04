# Subagent files: frontmatter fields and why files get skipped

**Source:** "Create custom subagents", Claude Code docs, sections "Supported frontmatter fields" and "Subagent files
Claude Code skips": https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields (read 2026-12-04)

## Basics (quoted)

- "Only `name` and `description` are required."
- "Multi-word field names use camelCase, such as `maxTurns` and `disallowedTools`, and must match the table exactly:
  Claude Code ignores a field it doesn't recognize". So `disallowed-tools` in an *agent* file is silently ignored. (Skills
  use the hyphen form; agents use camelCase.)
- `name`: "Unique identifier of at most 256 characters ... The filename doesn't have to match. Names can't contain `:`".
- `description`: "When Claude should delegate to this subagent".

## Fields we use, with the allowed values from the table

| Field | Allowed values / meaning |
|---|---|
| `tools` | comma-separated string or YAML list. "Inherits every tool available to subagents if omitted." |
| `disallowedTools` | "Tools to deny, removed from inherited or specified list." Applied before `tools`. |
| `model` | `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit` |
| `permissionMode` | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` (`manual` = `default`) |
| `skills` | skills to preload; "The full skill content is injected, not only the description." |
| `color` | `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan` |
| `maxTurns`, `effort` (`low`…`max`), `memory` (`user`/`project`/`local`), `background`, `isolation` (`worktree`), `omitClaudeMd`, `initialPrompt`, `mcpServers`, `hooks`, `autoCompactWindow`, `experimental` | see the table |

## Files Claude Code skips (quoted list)

- "**No `name`**: Claude Code treats the file as documentation kept beside your agents."
- "**An opening `---` that isn't the file's first line**: Claude Code reads the file as having no frontmatter".
- "**A `name` that starts with `-`, contains `:`, or is longer than 256 characters**".
- "**A `name` but no `description`**".
- "**YAML that doesn't parse**: Claude Code reads no fields from the file, skips it".

**How to check:** "run `claude plugin validate` against the directory, for example `.claude/agents`". It "doesn't flag a
file whose frontmatter parses but has no `name`". Our own validator (example 03) checks that case and our team rules too.
To find a misspelled field in an agent that did load, run `claude --debug` and search the log for
`does not recognize or apply`.

## Spawning rules that affect our design

- "The `Agent(agent_type)` allowlist syntax applies only to an agent running as the main thread with `claude --agent`."
- "If you omit `Agent` from the `tools` list entirely, the agent can't spawn any subagents". Our experts also list it in
  `disallowedTools`, so it is blocked whether `tools` is set or not.
- "A `disallowedTools` entry with a specifier, such as `Bash(git push *)`, still removes the whole tool". To block only
  some commands, use a `permissions.deny` rule in settings instead.
