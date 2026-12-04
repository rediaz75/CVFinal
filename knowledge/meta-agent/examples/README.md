# Meta-agent worked examples

| Example | Shows | Verified |
|---|---|---|
| `01-example-agent-and-skill/.claude/` | A well-formed expert (`pdf-export-expert`, named Penn): two required fields, a `model:` chosen for the job, a **Who you are** personality, camelCase `disallowedTools: Agent`, a short preloaded-skill list, a **Before you answer** section, one owned file, the standard report. Plus its skill: key use case first in `description`, `metadata` map with roster ID, owner, shared-by; detail moved to `reference.md` (loaded on demand) | `validate_team.py` gives PASS. A mutated copy (`disallowed-tools`, `color: teal`, `<multi-page>` in the description) gives the expected 3 errors |
| `03-validate-team/validate_team.py` | Checks agents and skills against the docs' rules (fields, values, name rules, 32-skill preload cap, 1,536-character description cap, angle brackets, 500 lines) and our team rules (hub-and-spoke, orchestrator allowlist = all experts, `shared-by` matches who preloads, knowledge folder, **Before you answer**, a `model:`, a **Who you are** section with a name, and a matching row in `docs/agent-brains.md`) | `python3 knowledge/meta-agent/examples/03-validate-team/validate_team.py --team` gives **PASS: 12 agents, 51 skills, 0 errors** (2026-12-04) |

Its first run on the real `.claude/` found one bug the docs predict: `netlify-static-hosting` had ">10 MB" in its
description, which the skill listing shows as "&gt;10 MB". It now says "over-10 MB". The run also failed all 12 agents for
missing **Before you answer** sections until they were added.

The example agent is a hypothetical teammate. It lives here, not in `.claude/agents/`, so Claude Code does not load it.
Check a draft against the repo's skills with:

```bash
python3 knowledge/meta-agent/examples/03-validate-team/validate_team.py knowledge/meta-agent/examples/01-example-agent-and-skill --skills-root=.
```
