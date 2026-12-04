# Knowledge folders: how each agent gets verified facts

**Sources:**
- "What loads at startup" (what a subagent sees): https://code.claude.com/docs/en/sub-agents#what-loads-at-startup
- "Add supporting files" (keep the always-loaded part small, load the rest on demand): https://code.claude.com/docs/en/skills#add-supporting-files

## The rule

Every agent file has a **Before you answer** section that tells the agent to read every file in `knowledge/<agent-name>/`
(`docs/` and `examples/`) before working, and to prefer it over memory.

Why it is a folder and not a preloaded skill: preloaded skills are injected in full at startup. Quoted: "The full skill
content is injected, not only the description." The knowledge folders together are hundreds of KB, plus runnable code.
This follows the skills page's advice for supporting files: keep the part that always loads short ("Keep `SKILL.md` under
500 lines") and let the agent read detail files when it needs them.

## What a good note has

1. A **Source** line with the official URL (and section) at the top. `knowledge/technical-writer/examples/03-docs-lint`
   fails a note without one.
2. Quoted wording for anything normative, in quotation marks, then **Consequence for us**.
3. Measured facts marked as measured (date, version, command).

## What a good example has

1. It is small and runs (`node .../run.js` or a Playwright spec), or it is a filled-in template (markdown) with a stated reason.
2. A README table with: example, what it shows, how it was verified and the result.
3. No downloads inside the example. opencv.js comes from `knowledge/_tools/get-opencv.sh` into a git-ignored cache.

## Maintaining

When an agent's tools, skills or ownership change, update its knowledge folder in the same commit. Then run
`python3 knowledge/meta-agent/examples/03-validate-team/validate_team.py --team` and the docs lint.
