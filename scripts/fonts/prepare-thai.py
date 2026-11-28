from pathlib import Path
import argparse
import hashlib,json,tempfile
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);args=p.parse_args();source=args.source
assert hashlib.sha256(source.read_bytes()).hexdigest()=='5a1c559bb539583c8a1fd99d1c5b9491e5e14478c9cd2bd0970d5c3096cc9ef8'
f=TTFont(source,recalcTimestamp=False);instantiateVariableFont(f,{'wght':400,'wdth':100},inplace=True,optimize=True)
for r in f['name'].names:
 if r.nameID in {1,3,4,6,16}: r.string='JHTThaiRegular' if r.nameID==6 else 'JHT Thai Regular'
 elif r.nameID in {2,17}:r.string='Regular'
 elif r.nameID==25:r.string='JHTThai'
if 'DSIG' in f:del f['DSIG']
with tempfile.TemporaryDirectory() as td:
 p=Path(td)/'static.ttf';f.save(p);f.close();f=TTFont(p,recalcTimestamp=False);f['glyf'].padding=4;output=args.output;output.parent.mkdir(parents=True,exist_ok=True);f.save(output)
b=output.read_bytes();assert hashlib.sha256(b).hexdigest()=='8c049feeaf6d51369c4fe7d1aee34c908ce6f064a99bb73dbe57c3a348bf45c8';print(json.dumps({'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'glyphs':len(f.getBestCmap()),'weight':f['OS/2'].usWeightClass}))
