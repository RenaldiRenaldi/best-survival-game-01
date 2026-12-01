"""Count source-JPEG silhouette bounds at 1280 and 512 pixels.
The bounding boxes were selected from enlarged JPEG crops with source-y ticks:
the complete left tree (crown to trunk, omitting shadow/rain) and the largest
bottom-left wooden house (chimney cap to porch, omitting people and shadows).
Allow 1-2 pixels for JPEG/antialiasing. Outputs stay inside this repository.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json
bounds={
 '1-day.jpg':{'tree':(350,222,435,560),'house':(475,361,602,472)},
 '2-night.jpg':{'tree':(350,222,435,560),'house':(475,361,602,472)},
 '3-build.jpg':{'tree':(290,222,375,560),'house':(415,361,542,472)},
 '4-title.jpg':{'tree':(316,256,387,565),'house':(500,403,624,502)},
}
rows=[]
out=Path('verification/measured');out.mkdir(exist_ok=True)
for name,boxes in bounds.items():
 path=Path('screenshots')/name;im=Image.open(path);assert im.size==(1280,720);assert path.stat().st_size<=262144
 row={'file':str(path),'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bounds':boxes,'measurements':{}}
 for width in [1280,512]:
  scaled=im.resize((width,round(720*width/1280)),Image.Resampling.LANCZOS);draw=ImageDraw.Draw(scaled);h={}
  for kind,box in boxes.items():
   b=tuple(round(v*width/1280) for v in box);h[kind]=scaled.crop(b).height;draw.rectangle(b,outline='yellow' if kind=='tree' else 'cyan',width=1)
  ratio=h['tree']/h['house'];assert 3<=ratio<=4
  row['measurements'][str(width)]={**h,'ratio':round(ratio,3)};scaled.save(out/(str(width)+'-'+name))
 rows.append(row)
print(json.dumps(rows,indent=2))
