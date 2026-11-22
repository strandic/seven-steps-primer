#!/usr/bin/env python3
"""skills-1tr4 gate rules R2 and R3. Usage:

    python3 gate.py r2 <tree> <base-tree>   # real titles: rows on <tree> against <base-tree>
    python3 gate.py r3 <tree>               # the length-3 sweep against the Bun host stand-in

Each copies its probe from ./probes into <tree>/mods/shawarma-companion/tests/, runs
`claude plugin test`, removes the probe, and prints one verdict line. Needs
/Users/jonathan/.local/bin/claude (CLAUDE_CONFIG_DIR=$HOME/.claude-personal) and, for r3,
bun 1.3.11 at ~/.bun/bin/bun.
"""
import json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PROBES = os.path.join(HERE, 'probes')
CLAUDE = '/Users/jonathan/.local/bin/claude'
BUN = os.path.expanduser('~/.bun/bin/bun')
ENV = {**os.environ, 'CLAUDE_CONFIG_DIR': os.path.expanduser('~/.claude-personal')}

def run_probe(tree, files, extra=None):
    mod = os.path.join(tree, 'mods/shawarma-companion')
    tests = os.path.join(mod, 'tests')
    placed = []
    try:
        for f in files:
            shutil.copy(os.path.join(PROBES, f), tests); placed.append(os.path.join(tests, f))
        for name, text in (extra or {}).items():
            p = os.path.join(tests, name); open(p, 'w', encoding='utf-8').write(text); placed.append(p)
        # To a file, not a pipe: through a pipe the runner's last output can be lost at exit.
        log = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'skills-1tr4-gate.log')
        with open(log, 'w', encoding='utf-8') as f:
            subprocess.run([CLAUDE, 'plugin', 'test', mod], stdout=f, stderr=subprocess.STDOUT, env=ENV, timeout=900)
        return open(log, encoding='utf-8').read()
    finally:
        for p in placed:
            if os.path.exists(p): os.remove(p)

def line(out, tag):
    for l in out.splitlines():
        if l.startswith(tag + ' '): return l[len(tag) + 1:]
    return None

def titles_ts(repo):
    r = subprocess.run([sys.executable, os.path.join(PROBES, 'gen-real-titles.py'), repo], capture_output=True, text=True, check=True)
    return r.stdout

def r2(tree, base):
    ts = titles_ts(tree)
    got = {}
    for name, t in (('head', tree), ('base', base)):
        out = run_probe(t, ['real.test.tsx'], {'real-titles.ts': ts})
        raw = line(out, 'REAL')
        if raw is None:
            print(f'R2 cannot run: no REAL line from {name} ({t})'); return 2
        got[name] = json.loads(raw)
    a, b = got['head'], got['base']
    differ = sum(x != y for x, y in zip(a['out'], b['out']))
    graded = min(len(a['out']), len(b['out']))
    print(f"R2 titles {a['titles']} rows {graded}/{len(a['out'])} differ {differ}")
    return 0 if differ == 0 and graded > 0 else 1

def r3(tree):
    out = run_probe(tree, ['sweep3.test.tsx'])
    if line(out, 'SWEEP3') is None:
        print('R3 cannot run: no SWEEP3 line'); return 2
    tmp = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'skills-1tr4-sweep3.txt')
    open(tmp, 'w', encoding='utf-8').write(out)
    g = subprocess.run([BUN, os.path.join(PROBES, 'grade3.js'), tmp], capture_output=True, text=True)
    print(g.stdout.strip() or g.stderr.strip())
    counts = {l.split()[0]: int(l.split()[1]) for l in g.stdout.splitlines() if len(l.split()) > 1 and l.split()[1].isdigit()}
    bad = sum(v for k, v in counts.items() if k != 'rows')
    rows = counts.get('rows', 0)
    if rows < 101412:
        print(f"R3 cannot run: graded {rows}/101412 rows (the probe's output was cut or did not parse)"); return 2
    print(f"R3 rows {rows}/101412 bad {bad}")
    return 0 if bad == 0 else 1

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    sys.exit(r2(sys.argv[2], sys.argv[3]) if cmd == 'r2' else r3(sys.argv[2]) if cmd == 'r3' else (print(__doc__) or 2))
