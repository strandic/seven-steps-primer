import subprocess,sys,os,re
ONLY=set(sys.argv[3].split(',')) if len(sys.argv)>3 else None
M=[
 ('m1-no-vs16', 'hooks/model.ts', "  if (cluster.indexOf('\\uFE0F') > 0) cells = Math.max(cells, 2 + marks)\n", ""),
 ('m2-no-min-1', 'hooks/model.ts', "return cells <= 1 ? (HOST_PLUS_ONE.test(cluster) ? 2 : 1) : cells", "return cells === 1 && HOST_PLUS_ONE.test(cluster) ? 2 : cells"),
 ('m3-no-host-plus-one', 'hooks/model.ts', "(HOST_PLUS_ONE.test(cluster) ? 2 : 1)", "1"),
 ('m4-no-glue', 'hooks/model.ts', "firstCluster(`${last}${String.fromCodePoint(piece.codePointAt(0) as number)}`) !== last ? ' ' : ''", "false ? ' ' : ''"),
 ('m5-glue-only-after-drop', 'hooks/model.ts', "    dropped = changed\n", "    dropped = false\n"),
 ('m6-no-cap', 'hooks/model.ts', "export const PART_UNITS = 1024", "export const PART_UNITS = Infinity"),
 ('m7-no-backstop', 'hooks/register.tsx', ' wrap="truncate-end">', '>'),
 ('m8-no-emoji-keep', 'hooks/model.ts', "  const emoji = EMOJI_PREFIX.exec(cluster)?.[0] ?? ''\n  const rest", "  const emoji = ''\n  const rest"),
 ('m9-non-ascii-2', 'hooks/model.ts', "    cells += isWide(cp) || REGIONAL.test(ch) ? 2 : SPACING_MARK.test(ch) || SHOWN_FORMAT.test(ch) ? 1 : ZERO.test(ch) ? 0 : 1", "    cells += cp > 0x7e ? 2 : 1"),
 ('m10-slice-cut', 'hooks/model.ts', "`${headCells(text, room - 1)}…`", "`${text.slice(0, room - 1)}…`"),
 ('m11-ascii-skip-all', 'hooks/model.ts', "return !/^[\\u0020-\\u007E]/.test(next) || PREPENDED.test(last)", "return !/^[\\u0020-\\u007E]/.test(next)"),
 ('m12-drop-joiners', 'hooks/model.ts', "\\\\u200B\\\\u2060", "\\\\u200B-\\\\u200D\\\\u2060"),
 ('m13-cut-not-on-cluster', 'hooks/model.ts', "    end = index\n", "    end = PART_UNITS\n"),
 ('m14-no-surrogate-repair', 'hooks/model.ts', "  const whole = text.replace(", "  const whole = text || text.replace("),
 ('m15-no-shown-format', 'hooks/model.ts', "SPACING_MARK.test(ch) || SHOWN_FORMAT.test(ch) ? 1", "SPACING_MARK.test(ch) ? 1"),
 ('m16-regional-at-start-only', 'hooks/model.ts', "isWide(cp) || REGIONAL.test(ch) ? 2", "isWide(cp) ? 2"),
]
os.chdir(sys.argv[1]); out=sys.argv[2]
for name,f,a,b in M:
    if ONLY and name not in ONLY: continue
    src=open(f,encoding='utf-8').read()
    if src.count(a)!=1: print(name,'PATCH NOT FOUND'); continue
    open(f,'w',encoding='utf-8').write(src.replace(a,b))
    try:
        r=subprocess.run(['/Users/jonathan/.local/bin/claude','plugin','test','.'],capture_output=True,text=True,env={**os.environ,'CLAUDE_CONFIG_DIR':os.path.expanduser('~/.claude-personal')},timeout=900)
        txt=r.stdout+r.stderr; open(f'{out}/{name}.txt','w').write(txt)
        fails=[re.sub(r'^\(fail\) .*> ','',l).split(' [')[0][:40] for l in txt.splitlines() if l.startswith('(fail)')]
        tail=[l.strip() for l in txt.splitlines() if l.strip().endswith(('pass','fail')) and l.strip()[0].isdigit()]
        print(name,'|',' '.join(tail),'|',fails)
    finally:
        open(f,'w',encoding='utf-8').write(src)
