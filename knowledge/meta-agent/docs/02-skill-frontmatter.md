# Skills: frontmatter, size and naming rules

**Source:** "Extend Claude with skills", Claude Code docs: https://code.claude.com/docs/en/skills (sections "Frontmatter
reference", "Add supporting files", "Angle brackets in a skill description", "How a skill gets its command name"; read
2026-12-04)

## Format (quoted)

- "Configure a skill with YAML frontmatter between `---` markers at the top of `SKILL.md` ... Field names use lowercase
  words separated by hyphens, except `when_to_use`."
- `name`: "Command name shown in the `/` menu. Defaults to the directory name."
- `description` (Recommended): "What the skill does and when to use it. ... Put the key use case first: the combined
  `description` and `when_to_use` text is truncated at 1,536 characters in the skill listing".
- `metadata`: "Free-form YAML map for your own key-value data ... Claude Code doesn't act on its contents, and drops a value
  that isn't a map. Don't reuse frontmatter field names such as `paths` as keys." We store `roster-id`, `owner` and
  `shared-by` here.
- `disable-model-invocation: true` "Also prevents the skill from being preloaded into subagents". Never set it on a skill an
  agent lists in `skills:`.
- `user-invocable: false` hides it from the `/` menu (background knowledge only).

## Size

"Keep `SKILL.md` under 500 lines. Move detailed reference material to separate files." Reference those files from
`SKILL.md` "so Claude knows what each file contains and when to load it".

## Angle brackets

"Claude Code displays `<` and `>` in the `description` and `when_to_use` fields as `&lt;` and `&gt;`." Use square brackets
or plain words instead. Our validator found one case of this: `netlify-static-hosting` said ">10 MB", which was listed as
"&gt;10 MB". It now says "over-10 MB".

## Preload limit (from the subagents page)

"The full content of each listed skill is injected into the subagent's context at startup, up to the first 32 distinct
names in the list." https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents

## Name clashes

From the command-name table: a skill and a file in `.claude/commands/` with the same name → "The skill"; personal beats
project. Don't name a project skill after a built-in command unless you mean to replace it.
