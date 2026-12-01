"""Measure manually selected pixel bounds on the final JPEGs and 512px copies.
Bounds were selected using enlarged, numbered screenshot crop strips. Allow a
few pixels for JPEG/antialias edges. Include tent poles/guyline ends, omit shadows.
Run from repository root with Pillow installed. Annotated copies go to /tmp.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json
bounds={
 '1-day.jpg':{'tree':(278,196,402,492),'tent':(462,378,638,474)},
 '2-night.jpg':{'tree':(872,182,965,479),'tent':(484,337,654,431)},
 '3-build.jpg':{'tree':(280,217,398,492),'tent':(450,386,618,474)},
 '4-title.jpg':{'tree':(312,233,397,511),'tent':(490,396,650,484)},
}
rows=[]
for name,boxes in bounds.items():
 path=Path('screenshots')/name;im=Image.open(path);assert im.size==(1280,720);assert path.stat().st_size<=262144
 row={'file':str(path),'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bounds':boxes,'measurements':{}}
 for width in [1280,512]:
  scaled=im.resize((width,round(720*width/1280)),Image.Resampling.LANCZOS);draw=ImageDraw.Draw(scaled);h={}
  for kind,box in boxes.items():
   b=tuple(round(v*width/1280) for v in box);h[kind]=scaled.crop(b).height;draw.rectangle(b,outline='yellow' if kind=='tree' else 'cyan',width=1)
  ratio=h['tree']/h['tent'];assert 3<=ratio<=4
  row['measurements'][str(width)]={**h,'ratio':round(ratio,3)};scaled.save('/tmp/measured-'+str(width)+'-'+name)
 rows.append(row)
print(json.dumps(rows,indent=2))
