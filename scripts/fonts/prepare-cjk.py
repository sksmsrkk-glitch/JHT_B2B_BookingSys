"""Offline OFL derivative. Requires fonttools==4.61.1; no network access."""
import argparse,hashlib,json,tempfile
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
SOURCE_SHA='7715af52f5fe77153ce5678546258993982d2da61abea8d25fb89eb5aaec5ca6'
OUTPUT_SHA='45541612aaefcb13b8c5a37424aa6aee250db46accb928e39f6088d07b586315'
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
assert hashlib.sha256(a.source.read_bytes()).hexdigest()==SOURCE_SHA,'Unexpected source font'
f=TTFont(a.source,recalcTimestamp=False)
instantiateVariableFont(f,{'wght':400},inplace=True,optimize=True)
for rec in f['name'].names:
 if rec.nameID in {1,3,4,6,16}:rec.string='JHTCJKRegular' if rec.nameID==6 else 'JHT CJK Regular'
 elif rec.nameID in {2,17}:rec.string='Regular'
 elif rec.nameID==25:rec.string='JHTCJK'
if 'DSIG' in f:del f['DSIG']
# Reopen the static font before padding so the shipped file is reproducible.
with tempfile.TemporaryDirectory() as tmp:
 static=Path(tmp)/'regular.ttf';f.save(static);f.close();f=TTFont(static,recalcTimestamp=False)
 # Fontkit's short loca encoding truncates odd glyph offsets. Keep copied glyphs aligned.
 f['glyf'].padding=4;a.output.parent.mkdir(parents=True,exist_ok=True);f.save(a.output)
b=a.output.read_bytes();digest=hashlib.sha256(b).hexdigest();assert digest==OUTPUT_SHA,'Derivative differs from verified asset'
assert 'fvar' not in f and f['OS/2'].usWeightClass==400
assert all(n%4==0 for n in f['loca'].locations)
print(json.dumps({'bytes':len(b),'sha256':digest,'cmap':len(f.getBestCmap()),'weight':400,'glyphPadding':4}))
