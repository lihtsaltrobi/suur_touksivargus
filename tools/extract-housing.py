"""B1444: the OSM facts about houses that decide their housing type (public/housing-rules.js): storeys
(building:levels), roof shape (roof:shape), the year built (start_date, building:start_date, construction_date)
and the wall material (building:material), for the buildings of the city archives (Tallinn out to 20 km, the
other rail towns as tools/extract-cities.py). Optional data rebuild only, from the repository root:
python tools/extract-housing.py estonia.osm.pbf housing.ndjson, then node tools/pack-housing.mjs housing.ndjson YYYY-MM-DD."""
import sys, re, json, math
from pathlib import Path
import osmium as osm

stations={}
for name,lon,lat in re.findall(r"\['([^']+)',([0-9.]+),([0-9.]+),[-0-9.]+\]",Path('public/rail-stops.js').read_text(encoding='utf8')):
    radius=20000 if name=='Tallinn' else 6600 if name in ('Tartu','Narva') else 4600 if name in ('Viljandi','Rakvere','Valga','Jõhvi','Põlva','Paldiski','Keila') else 3400
    stations[name]=(float(lon),float(lat),radius)
def near(x,y):
    return any(math.hypot((x-u)*57600,(y-v)*111000)<r for u,v,r in stations.values())
roofs={'flat':1,'gabled':2,'hipped':3,'skillion':4,'half-hipped':5,'pyramidal':5,'mansard':5,'gambrel':5,'saltbox':5,'side_hipped':5,'round':6,'dome':6,'onion':6}
materials={'wood':1,'timber_framing':1,'log':1,'brick':2,'concrete':3,'reinforced_concrete':3,'panels':3,'cement_block':3,
  'glass':4,'stone':5,'limestone':5,'plaster':6,'metal':7,'steel':7}
def year(t):
    for k in ('start_date','building:start_date','construction_date'):
        m=re.search(r'\b(1[2-9]\d\d|20[0-3]\d)\b',t.get(k,''))
        if m:return int(m.group(1))
    return 0
out=open(sys.argv[2],'w',encoding='utf8')
count=0
for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('building')):
    t=w.tags
    if len(w.nodes)<4 or t.get('building') in ('no','roof') or not all(n.location.valid() for n in w.nodes):continue
    if not near(w.nodes[0].lon,w.nodes[0].lat):continue
    try:levels=max(0,min(60,round(float(t.get('building:levels','0')))))
    except ValueError:levels=0
    row=[levels,roofs.get(t.get('roof:shape',''),0),year(t),materials.get(t.get('building:material',''),0)]
    if not any(row):continue
    # The area centroid, so the point lies inside a plain plan (public/housing.js matches it to the house).
    pts=[(n.lon,n.lat) for n in w.nodes]
    a=sx=sy=0
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        f=x0*y1-x1*y0;a+=f;sx+=(x0+x1)*f;sy+=(y0+y1)*f
    if abs(a)<1e-14:x,y=sum(p[0] for p in pts[:-1])/(len(pts)-1),sum(p[1] for p in pts[:-1])/(len(pts)-1)
    else:x,y=sx/(3*a),sy/(3*a)
    out.write(json.dumps([round(x,6),round(y,6)]+row)+'\n');count+=1
out.close()
print(count,'houses')
