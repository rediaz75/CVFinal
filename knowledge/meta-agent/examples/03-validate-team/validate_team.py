#!/usr/bin/env python3
"""Validate .claude/agents and .claude/skills against the Claude Code docs and this team's rules.

    python3 validate_team.py [root] [--team] [--skills-root=OTHER_ROOT]
    (--skills-root also resolves preloaded skills from OTHER_ROOT/.claude/skills, e.g. the repo when checking a draft)

Doc rules (https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields,
https://code.claude.com/docs/en/skills#frontmatter-reference):
  agents: '---' on line 1; YAML parses; name and description present; name <=256 chars, no ':', not starting with '-';
          only known camelCase fields; model/color/permissionMode/effort values from the docs tables;
          <=32 skills (only the first 32 are preloaded); every listed skill exists and is not disable-model-invocation.
  skills: SKILL.md frontmatter parses; description present; description+when_to_use <= 1536 chars; no '<' or '>' in them
          (shown as &lt; &gt;); SKILL.md under 500 lines; metadata is a map.
Team rules (--team): only the orchestrator may spawn agents (everyone else blocks Agent); the orchestrator's
          Agent(...) allowlist names every other agent exactly; each skill's metadata.owner exists and shared-by matches
          the agents that preload it; every agent has knowledge/<name>/docs and /examples, a "Before you answer" section, a model of
          opus/sonnet/haiku, a "Who you are" section with its name, and a matching row in docs/agent-brains.md.
"""
import os, re, sys
import yaml

AGENT_FIELDS = {'name', 'description', 'tools', 'disallowedTools', 'model', 'permissionMode', 'maxTurns',
                'autoCompactWindow', 'skills', 'mcpServers', 'hooks', 'memory', 'background', 'omitClaudeMd', 'effort',
                'isolation', 'color', 'initialPrompt', 'experimental'}
MODELS = {'sonnet', 'opus', 'haiku', 'fable', 'inherit'}
COLORS = {'red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan'}
PERMS = {'default', 'acceptEdits', 'auto', 'dontAsk', 'bypassPermissions', 'plan', 'manual'}
EFFORTS = {'low', 'medium', 'high', 'xhigh', 'max'}


def front(path):
    text = open(path, encoding='utf-8').read()
    lines = text.split('\n')
    if lines[0].strip() != '---':
        return None, text, "opening '---' is not the first line (file is treated as documentation)"
    try:
        end = lines[1:].index('---') + 1
    except ValueError:
        return None, text, "no closing '---'"
    try:
        data = yaml.safe_load('\n'.join(lines[1:end])) or {}
    except yaml.YAMLError as e:
        return None, text, f'YAML does not parse: {e}'.split('\n')[0]
    return data, '\n'.join(lines[end + 1:]), None


def tool_list(v):
    if v is None: return []
    if isinstance(v, list): return [str(x).strip() for x in v]
    return [t.strip() for t in re.split(r',(?![^(]*\))', str(v)) if t.strip()]


def validate(root, team=False, skills_root=None):
    errs, warns = [], []
    adir, sdir = os.path.join(root, '.claude/agents'), os.path.join(root, '.claude/skills')
    skills = {}
    if skills_root:
        ext = os.path.join(skills_root, '.claude/skills')
        for d in os.listdir(ext):
            fm, _, err = front(os.path.join(ext, d, 'SKILL.md')) if os.path.isfile(os.path.join(ext, d, 'SKILL.md')) else (None, '', 'x')
            if not err: skills[d] = fm
    external = set(skills)
    for d in sorted(os.listdir(sdir)) if os.path.isdir(sdir) else []:
        p = os.path.join(sdir, d, 'SKILL.md')
        if not os.path.isfile(p): errs.append(f'skill {d}: no SKILL.md'); continue
        fm, body, err = front(p)
        if err: errs.append(f'skill {d}: {err}'); continue
        skills[d] = fm
        external.discard(d)
        desc = str(fm.get('description') or '') + str(fm.get('when_to_use') or '')
        if not fm.get('description'): warns.append(f'skill {d}: no description (first body line is used)')
        if len(desc) > 1536: errs.append(f'skill {d}: description+when_to_use is {len(desc)} chars (>1536, truncated)')
        if re.search(r'[<>]', desc): errs.append(f"skill {d}: '<' or '>' in description shows as &lt;/&gt;")
        n = open(p, encoding='utf-8').read().count('\n')
        if n >= 500: errs.append(f'skill {d}: SKILL.md has {n} lines (keep under 500)')
        if 'metadata' in fm and not isinstance(fm['metadata'], dict): errs.append(f'skill {d}: metadata is not a map (dropped)')
        if fm.get('name') and fm['name'] != d: warns.append(f"skill {d}: name '{fm['name']}' differs from folder")

    agents = {}
    for f in sorted(os.listdir(adir)):
        if not f.endswith('.md'): continue
        fm, body, err = front(os.path.join(adir, f))
        if err: errs.append(f'agent {f}: {err}'); continue
        name = fm.get('name')
        if not name: errs.append(f'agent {f}: no name (treated as documentation)'); continue
        name = str(name)
        if len(name) > 256 or ':' in name or name.startswith('-'): errs.append(f'agent {f}: invalid name {name!r}')
        if not fm.get('description'): errs.append(f'agent {name}: no description (file is skipped)')
        for k in fm:
            if k not in AGENT_FIELDS: errs.append(f'agent {name}: unknown field {k!r} (ignored by Claude Code)')
        m = fm.get('model')
        if m and m not in MODELS and not str(m).startswith('claude-'): errs.append(f'agent {name}: bad model {m!r}')
        if fm.get('color') and fm['color'] not in COLORS: errs.append(f"agent {name}: bad color {fm['color']!r}")
        if fm.get('permissionMode') and fm['permissionMode'] not in PERMS: errs.append(f'agent {name}: bad permissionMode')
        if fm.get('effort') and fm['effort'] not in EFFORTS: errs.append(f'agent {name}: bad effort')
        sk = fm.get('skills') or []
        if len(set(sk)) > 32: errs.append(f'agent {name}: {len(set(sk))} skills, only the first 32 are preloaded')
        for s in sk:
            if s not in skills: errs.append(f'agent {name}: preloads missing skill {s!r}')
            elif skills[s].get('disable-model-invocation') is True: errs.append(f'agent {name}: skill {s} has disable-model-invocation, cannot be preloaded')
        agents[name] = (fm, body)

    if team:
        for name, (fm, body) in agents.items():
            tools, deny = tool_list(fm.get('tools')), tool_list(fm.get('disallowedTools'))
            can_spawn = ('Agent' not in deny) and (not tools or any(t.startswith('Agent') for t in tools))
            if name != 'orchestrator' and can_spawn: errs.append(f'agent {name}: can spawn agents (hub-and-spoke: block Agent)')
            if name == 'orchestrator':
                allow = next((t for t in tools if t.startswith('Agent(')), None)
                listed = set(x.strip() for x in allow[6:-1].split(',')) if allow else set()
                want = set(agents) - {'orchestrator'}
                if listed != want: errs.append(f'orchestrator: Agent() allowlist differs: missing {sorted(want - listed)}, extra {sorted(listed - want)}')
            k = os.path.join(root, 'knowledge', name)
            for sub in ('docs', 'examples'):
                if not os.path.isdir(os.path.join(k, sub)) or not os.listdir(os.path.join(k, sub)):
                    errs.append(f'agent {name}: knowledge/{name}/{sub}/ missing or empty')
            if not re.search(r'^## Before you answer', body, re.M): errs.append(f'agent {name}: no "## Before you answer" section')
            if fm.get('model') not in ('opus', 'sonnet', 'haiku'): errs.append(f'agent {name}: model must be opus, sonnet or haiku (see docs/agent-brains.md)')
            if not re.search(r'^## Who you are', body, re.M) or not re.search(r'^Your name is \*\*\w+\*\*', body, re.M):
                errs.append(f'agent {name}: no "## Who you are" section with "Your name is **Name**"')
            brains = os.path.join(root, 'docs/agent-brains.md')
            if os.path.isfile(brains) and not re.search(rf"^\| `{re.escape(name)}` \| \*\*\w+\*\* \| `{fm.get('model')}` \|", open(brains).read(), re.M):
                errs.append(f'agent {name}: docs/agent-brains.md row missing or model differs from the agent file')
        for s, fm in skills.items():
            if s in external: continue
            md = fm.get('metadata') or {}
            owner, shared = md.get('owner'), set(md.get('shared-by') or [])
            if owner not in agents: errs.append(f'skill {s}: owner {owner!r} is not an agent')
            actual = {a for a, (afm, _) in agents.items() if s in (afm.get('skills') or [])}
            if shared != actual: errs.append(f'skill {s}: shared-by {sorted(shared)} but preloaded by {sorted(actual)}')
    return errs, warns, len(agents), len(skills) - len(external)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    root = os.path.abspath(args[0] if args else os.path.join(os.path.dirname(__file__), '../../../..'))
    sr = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--skills-root=')), None)
    errs, warns, na, ns = validate(root, team='--team' in sys.argv, skills_root=sr)
    for w in warns: print('WARN ', w)
    for e in errs: print('ERROR', e)
    print(f"{'FAIL' if errs else 'PASS'}  {na} agents, {ns} skills, {len(errs)} errors, {len(warns)} warnings")
    sys.exit(1 if errs else 0)
