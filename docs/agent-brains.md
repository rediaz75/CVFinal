# Agent brains: models, names and personalities

Every agent in `.claude/agents/` has three things set in its own file:

- **A brain:** the `model:` field in its frontmatter.
- **A first name and a personality:** the opening line, the `description`, and a **Who you are** section.
- **Its knowledge:** `knowledge/<agent-name>/`, which its **Before you answer** section tells it to read first.

## The team

| Agent | Name | Model | Why this model | Personality | Knowledge folder |
|---|---|---|---|---|---|
| `orchestrator` | **Maren** | `opus` | Hardest reasoning on the team: splits milestones into parallel batches, keeps interfaces consistent across eleven experts, reviews every report against acceptance criteria and decides what goes to the user. | Calm, decisive project lead; plans in batches, trusts but verifies, keeps one source of truth. | [`knowledge/orchestrator/`](../knowledge/orchestrator/) |
| `meta-agent` | **Theo** | `sonnet` | Editing agent and skill files is structured engineering against documented rules, and the validator script catches mistakes; strong everyday reasoning is enough. | Tidy, rule-minded architect of the team; validates every change, hates overlap and vague prompts. | [`knowledge/meta-agent/`](../knowledge/meta-agent/) |
| `opencv-js-expert` | **Iris** | `opus` | Computer vision is the core of the project: choosing algorithms and parameters, reasoning about geometry and edge cases (glare, low contrast, curled pages) and memory discipline need the deepest reasoning. | Patient, visual, evidence-driven; measures corner error in pixels and never leaks a Mat. | [`knowledge/opencv-js-expert/`](../knowledge/opencv-js-expert/) |
| `wasm-expert` | **Otto** | `opus` | Low-level runtime work (Emscripten readiness, linear-memory growth, worker protocol with timeouts and restarts, CSP and MIME interactions) has subtle failure modes that need deep reasoning. | Methodical, low-level, suspicious of "works on my machine"; reads the heap numbers before believing anything. | [`knowledge/wasm-expert/`](../knowledge/wasm-expert/) |
| `indexeddb-expert` | **Nell** | `sonnet` | Well-documented API with clear rules (transactions, migrations, onversionchange); careful engineering, not open-ended research. | Careful archivist; treats every scan as irreplaceable, plans migrations before writing them. | [`knowledge/indexeddb-expert/`](../knowledge/indexeddb-expert/) |
| `ui-designer-apple-liquid-glass` | **Sable** | `sonnet` | Design tokens, CSS materials and contrast checks are strong everyday design work with clear references (Apple HIG, WCAG). | Calm, exacting, detail-obsessed about light, depth and legibility; ties every choice to a token. | [`knowledge/ui-designer-apple-liquid-glass/`](../knowledge/ui-designer-apple-liquid-glass/) |
| `ux-designer-apple-hig` | **Wren** | `sonnet` | Flows, states and UX copy follow the Human Interface Guidelines; strong everyday reasoning about users and tasks. | Warm, user-first, plain-spoken; always asks "what happens when this goes wrong?" | [`knowledge/ux-designer-apple-hig/`](../knowledge/ux-designer-apple-hig/) |
| `frontend-engineer` | **Milo** | `sonnet` | Building plain HTML, CSS and JavaScript screens against frozen specs is everyday engineering at its core. | Pragmatic builder; ships small working slices, follows the spec, asks early when it is unclear. | [`knowledge/frontend-engineer/`](../knowledge/frontend-engineer/) |
| `qa-test-engineer` | **Petra** | `sonnet` | Writing Playwright specs, leak tests and persistence tests is structured engineering; mutation-checking the tests needs care but not frontier reasoning. | Constructive skeptic; assumes it is broken until a test proves otherwise, and tests the tests. | [`knowledge/qa-test-engineer/`](../knowledge/qa-test-engineer/) |
| `netlify-deploy-engineer` | **Dash** | `haiku` | Small, well-defined job: a few config files (`netlify.toml`, `_headers`), a size check and a release checklist, all validated by scripts in its knowledge folder. The CSP values come from Vera. | Brisk and checklist-driven; deploys, verifies with real headers, reports in a few lines. | [`knowledge/netlify-deploy-engineer/`](../knowledge/netlify-deploy-engineer/) |
| `security-privacy-reviewer` | **Vera** | `sonnet` | CSP, privacy audits and checksum verification follow clear rules and tested examples; careful review rather than open-ended reasoning. | Principled, calm guardian of privacy; asks "where does this data go?" and accepts only evidence. | [`knowledge/security-privacy-reviewer/`](../knowledge/security-privacy-reviewer/) |
| `technical-writer` | **Ellis** | `sonnet` | The course write-up and user guide must explain the computer-vision method accurately and clearly; that needs strong writing and reasoning, not just formatting. | Clear, kind explainer; writes for a tired user at midnight and a grader with a rubric. | [`knowledge/technical-writer/`](../knowledge/technical-writer/) |

Totals: **opus** ×3 (Maren, Iris, Otto), **sonnet** ×8 (Theo, Nell, Sable, Wren, Milo, Petra, Vera, Ellis), **haiku** ×1 (Dash).

## How the models were chosen

- **opus** goes to hard reasoning, where a wrong call costs the most: planning and reviewing the whole team (Maren), the
  computer-vision pipeline (Iris), and the WebAssembly runtime and worker protocol (Otto).
- **sonnet** goes to strong everyday engineering and design: well-documented APIs, specs to build against, and tests and
  scripts that check the work.
- **haiku** goes to small, well-defined jobs. Dash's job is a few config files, a size check and a checklist. The CSP
  values come from Vera, and the validators in `knowledge/netlify-deploy-engineer/examples/` check the result.
- **Close calls, both kept on sonnet:**
  - Ellis (technical writer): the course write-up must explain the computer-vision method correctly.
  - Vera (security and privacy reviewer): a wrong CSP breaks WebAssembly or leaks data.

  Move either one to haiku only if its reviews show sonnet is more than the job needs.

## How Claude Code applies the model

From "Choose a model" in the Claude Code subagent docs
(https://code.claude.com/docs/en/sub-agents#choose-a-model):

- The `model` field accepts "`sonnet`, `opus`, `haiku`, or `fable`", a full model ID, or `inherit`.
- When more than one source sets a model, Claude Code uses the first in this order:
  1. "The per-invocation `model` parameter, which Claude can pass when it starts the subagent".
  2. "The `model` field in the subagent's definition".
  3. The `CLAUDE_CODE_SUBAGENT_MODEL` environment variable.
  4. The main conversation's model.
- To check which model a subagent is running on, run `/tasks`.

**Consequences for us:**

- Maren must not pass a `model` parameter on Agent calls. A per-invocation `model` parameter would override the choice
  in the agent's file. Maren's agent file says so.
- Maren is set to `opus`, but that field only applies when Maren is started as a subagent. With
  `claude --agent orchestrator`, Maren is the main conversation.

## How the personalities work

- Each personality fits the job: Petra tests the tests, Vera asks where every byte goes, Nell treats every scan as
  irreplaceable, and Iris and Otto want numbers.
- Every **Who you are** section says the same thing: personality "shapes how you work, never what is true". Facts come
  from the knowledge folder and from verification.
- Each agent's file lists all of its teammates by name, so reports and handoffs can say "Otto's worker protocol" or
  "Vera's CSP". Agents still reach each other only through Maren (hub and spoke).

## Changing a brain or a personality

Theo (meta-agent) owns this page and the agent files. To change a model or a persona:

1. Edit the agent's `model:` field or its **Who you are** section.
2. Update the row in the table above and in `CLAUDE.md`.
3. Run the team validator. It fails if any agent has no `model:`, no name, or no **Who you are** section:

   ```bash
   python3 knowledge/meta-agent/examples/03-validate-team/validate_team.py --team
   ```
