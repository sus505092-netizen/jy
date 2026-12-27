"""Make an inline vector outline from Natural Earth 110m land (public domain)."""
import json,sys
from pathlib import Path
land=json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
paths=[]
for feat in land['features']:
 for ring in feat['geometry']['coordinates']:
  if max(p[1] for p in ring)<-58:continue
  for dx in (0,360):
   xy=[(round((x+30+dx)*2,1),round((83-y)*1.78,1)) for x,y in ring]
   if min(p[0] for p in xy)>720 or max(p[0] for p in xy)<0:continue
   xy=list(dict.fromkeys(xy))
   if len(xy)>2:paths.append('M'+' '.join('%g,%g'%p for p in xy)+'Z')
Path('src/land.js').write_text('const LAND="'+''.join(paths)+'";',encoding='utf8')

