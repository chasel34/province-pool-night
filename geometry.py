"""Regenerate stylized, single-contour game tables from Natural Earth 1:10m.
See GEOMETRY.md for the exact input and Python versions. Not for cartography.
"""
import hashlib
import json
import sys
from io import BytesIO
from math import sin, cos, pi, dist
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import shapefile
from scipy.ndimage import gaussian_filter1d
from shapely import affinity
from shapely.geometry import Polygon, Point, LineString, shape
from shapely.ops import unary_union

# Stable game identifiers, display names and keyboard/search order.
regions = [
    (11,"BJ","北京","京"), (12,"TJ","天津","津"), (13,"HE","河北","冀"),
    (14,"SX","山西","晋"), (15,"NM","内蒙古","蒙"), (21,"LN","辽宁","辽"),
    (22,"JL","吉林","吉"), (23,"HL","黑龙江","黑"), (31,"SH","上海","沪"),
    (32,"JS","江苏","苏"), (33,"ZJ","浙江","浙"), (34,"AH","安徽","皖"),
    (35,"FJ","福建","闽"), (36,"JX","江西","赣"), (37,"SD","山东","鲁"),
    (41,"HA","河南","豫"), (42,"HB","湖北","鄂"), (43,"HN","湖南","湘"),
    (44,"GD","广东","粤"), (45,"GX","广西","桂"), (46,"HI","海南","琼"),
    (50,"CQ","重庆","渝"), (51,"SC","四川","川"), (52,"GZ","贵州","贵"),
    (53,"YN","云南","云"), (54,"XZ","西藏","藏"), (61,"SN","陕西","陕"),
    (62,"GS","甘肃","甘"), (63,"QH","青海","青"), (64,"NX","宁夏","宁"),
    (65,"XJ","新疆","新"), (71,"TWN","台湾","台"), (81,"HKG","香港","港"),
    (82,"MAC","澳门","澳")
]

def read_ne(path):
    """Read the pinned release entirely offline, without extracting its archive."""
    with path.open("rb") as file:
        digest = hashlib.sha256(file.read()).hexdigest()
    if digest != "efc59726337323058f9446210adc96673179cd344e053666ee3d28cb58ba2b05":
        raise ValueError("Expected Natural Earth 1:10m Admin 1 v5.1.1 ZIP; see GEOMETRY.md")
    with ZipFile(path) as z:
        reader = shapefile.Reader(**{
            ext: BytesIO(z.read("ne_10m_admin_1_states_provinces." + ext))
            for ext in ("shp", "shx", "dbf")
        })
    parts = {key: [] for _, key, *_ in regions}
    for row in reader.iterRecords():
        key = row.iso_3166_2.removeprefix("CN-") if row.adm0_a3 == "CHN" else row.adm0_a3
        if key in parts:
            outline = shape(reader.shape(row.oid).__geo_interface__)
            parts[key].append(outline.buffer(0))
    for table_id, key, name, mark in regions:
        if not parts[key]:
            raise ValueError("Missing source for " + name)
        # Dissolve internal boundaries. The game has no disconnected islands.
        yield table_id, name, mark, outer(unary_union(parts[key]))

def largest(g):
 return max(g.geoms,key=lambda x:x.area) if hasattr(g,'geoms') else g
def outer(g):
 return Polygon(largest(g).exterior)
def smooth(g,width):
 p=g.exterior
 n=int(p.length/6)
 coords=np.array([p.interpolate(i/n,normalized=True).coords[0] for i in range(n)])
 return outer(Polygon(gaussian_filter1d(coords,width/6,axis=0,mode='wrap')).buffer(0))
def convexity(p,i):
 loc=p.interpolate(i)
 u=p.interpolate((i-90)%p.length)
 v=p.interpolate((i+90)%p.length)
 return 1-u.distance(v)/180
def prepare(table_id, title, mark, p):
 # North up, preserve local aspect using approximate longitude scale.
 p=affinity.scale(p,xfact=cos(p.centroid.y*pi/180),yfact=-1)
 l,t,r,b=p.bounds
 p=affinity.scale(p,1000/max(b-t,r-l),1000/max(b-t,r-l))
 p=affinity.translate(p,-p.bounds[0],-p.bounds[1])
 p=outer(p).simplify(3)
 area=p.area
 br=min(21,max(12.5, round((area**.5)/34,1)))
 # Join narrow inlets, preserve large bays; make the thinnest playable corridors navigable.
 margin=br*1.57
 for rad in [1.04,1.65,2.3,3.5]:
  q=p.buffer(rad*br).buffer(-rad*br*.84)
  q=outer(q)
  g=q.buffer(-margin)
  if g.geom_type=='Polygon' or largest(g).area/g.area>.98: break
 g=outer(largest(g).buffer(margin))
 g=smooth(g,br*.69).simplify(1.8)
 if g.buffer(-br*1.15).geom_type!='Polygon':
  g=outer(largest(g.buffer(-br*1.28)).buffer(br*1.3)).simplify(1.65)
 g=affinity.translate(g,-g.bounds[0],-g.bounds[1])
 w,h=g.bounds[2:]
 # Find a long opening lane through the interior, preferring a fairly level shot.
 best=-1
 cc=g.centroid
 lanes=g.buffer(-br*3.6)
 if lanes.is_empty: lanes=g.buffer(-br*3.22)
 for a in [0,10,-10,20,-20,30,-30,40,-40,50,-50,60,-60,70,-70,80,-80,90]:
  angle=a*pi/180
  dx,dy=cos(angle),sin(angle)
  for offset in range(-420,421,16):
   ox,oy=cc.x-offset*dy,cc.y+offset*dx
   line=LineString([(ox-1500*dx,oy-1500*dy),(ox+1500*dx,oy+1500*dy)])
   parts=lanes.intersection(line)
   for part in getattr(parts,'geoms',[parts]):
    if part.is_empty or part.length<br*7:continue
    score=part.length/(1+abs(offset)*.00074+abs(dy)*.22)
    if score>best:
     best=score
     cue=part.interpolate(.18,normalized=True)
     rack=part.interpolate(.73,normalized=True)
     direction=angle
 assert best>0
 balls=[[cue.x,cue.y],[rack.x,rack.y]]
 for i in range(6):
  a=i*pi/3+direction+pi
  balls.append([rack.x+br*2.027*cos(a),rack.y+br*2.027*sin(a)])
 # Prefer outward corners with broad approaches. Rank equal arc distribution
 # and Euclidean separation from selected pockets on every iteration.
 p=g.exterior
 count=5+(p.length>2750)+(p.length>3280)
 candidates=[]
 for i in np.arange(0,p.length,9.):
  c=p.interpolate(i)
  if any(c.distance(Point(x))<br*5 for x in balls):continue
  around=g.intersection(c.buffer(br*5.8)).area/(pi*(br*5.8)**2)
  if not .184<around<.62:continue
  if c.distance(g.buffer(-br*2.15))>br*3.7:continue
  value=1.2+.71*convexity(p,i)-2.1*abs(around-.334)
  candidates.append((i,(c.x,c.y),value))
 selected=[]
 for j in range(count):
  def measure(item):
   x,loc,v=item
   if not selected:return v
   d=min(dist(loc,z[1]) for z in selected)
   arc=min(min(abs(z[0]-x),p.length-abs(z[0]-x)) for z in selected)
   return (min(arc,p.length/count)*.54+min(d,p.length/count)*.46)*(1+.69*v) * min(1,d/(br*9))
  chosen=max(candidates,key=measure)
  selected.append(chosen)
  candidates.remove(chosen)
 def fix(a): return [[round(float(x),1),round(float(y),1)] for x,y in a]
 return dict(id=table_id, name=title, mark=mark, w=round(w,2), h=round(h,2),
             r=br, outline=fix(list(g.exterior.coords)[:-1]),
             pockets=fix([x[1] for x in selected]), balls=fix(balls))

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python geometry.py ne_10m_admin_1_states_provinces.zip")
    output = []
    for row in read_ne(Path(sys.argv[1])):
        v = prepare(*row)
        print(v["name"], v["w"], v["h"], v["r"], len(v["outline"]), len(v["pockets"]), flush=True)
        output.append(v)
    assert len(output) == 34
    Path("courts.json").write_text(
        json.dumps(output, separators=(",", ":"), ensure_ascii=False) + chr(10), encoding="utf-8")
