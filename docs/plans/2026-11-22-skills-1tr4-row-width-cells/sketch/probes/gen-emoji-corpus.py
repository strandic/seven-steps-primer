"""Write tests/emoji-corpus.ts from emoji-test.txt 17.0.0 (https://unicode.org/Public/17.0.0/emoji/emoji-test.txt).
Usage: python3 gen-emoji-corpus.py <emoji-test.txt> > <mod>/tests/emoji-corpus.ts"""
import sys,json
seqs=[]
for line in open(sys.argv[1],encoding='utf-8'):
    if line.startswith('#') or ';' not in line: continue
    seqs.append(''.join(chr(int(c,16)) for c in line.split(';')[0].split()))
print('export const SEQS: string[] = '+json.dumps(seqs))
