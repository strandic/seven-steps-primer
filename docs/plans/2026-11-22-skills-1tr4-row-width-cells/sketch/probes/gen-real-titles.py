"""Write tests/real-titles.ts from the first line of every docs/plans/**/plan.md in the repo given.
Usage: python3 gen-real-titles.py <repo> > <mod>/tests/real-titles.ts"""
import sys,glob,json,os
seen=set()
for p in glob.glob(os.path.join(sys.argv[1],'docs/plans/**/plan.md'),recursive=True):
    t=open(p,encoding='utf-8').readline().rstrip('\n')
    if t.startswith('# '): seen.add(t[2:].strip())
print('export const TITLES: string[] = '+json.dumps(sorted(seen)))
