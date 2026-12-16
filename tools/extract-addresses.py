"""Extract public house numbers, street labels and facade hints from Geofabrik Estonia."""
import sys, re, json, gzip, math
from pathlib import Path
import osmium as osm

centres = {}
for name, x, y in re.findall(r"\['([^']+)',([0-9.]+),([0-9.]+),", Path('public/rail.js').read_text(encoding='utf8')):
    lon, lat = float(x), float(y)
    r = 15000 if name == 'Tallinn' else 7000
    for i in range(-4, 5):
        for j in range(-2, 3):
            centres.setdefault((int(lon*10)+i, int(lat*10)+j), []).append((lon, lat, r))
def near(x, y):
    return any(math.hypot((x-u)*57500, (y-v)*111000)<r for u,v,r in centres.get((int(x*10), int(y*10)), ()))

out = []
seen = set()
reader = (osm.FileProcessor(sys.argv[1]).with_locations('flex_mem')
          .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
          .with_filter(osm.filter.KeyFilter('highway', 'building')))
for w in reader:
    if len(w.nodes)<2 or not w.nodes[0].location.valid() or not near(w.nodes[0].lon,w.nodes[0].lat):
        continue
    tags=w.tags
    if not all(n.location.valid() for n in w.nodes):continue
    if tags.get('building'):
        street, number = tags.get('addr:street',''), tags.get('addr:housenumber','')
        kind = tags.get('building')
        material = tags.get('building:material','')
        if not number and kind=='yes' and not material:continue
        points = list(w.nodes)[:-1]
        x = sum(p.lon for p in points)/len(points)
        y = sum(p.lat for p in points)/len(points)
        out.append([round(x,6),round(y,6),street,number,kind,material])
    elif tags.get('name') and tags.get('highway') in ('trunk','primary','secondary','tertiary','residential','living_street','unclassified','pedestrian'):
        name=tags.get('name')
        for a,b in zip(w.nodes,list(w.nodes)[1:]):
            dx,dy=(b.lon-a.lon)*57500,(b.lat-a.lat)*111000
            dist=math.hypot(dx,dy)
            if dist<3:continue
            count=math.ceil(dist/65)
            for i in range(count):
                f=(i+.5)/count
                x,y=a.lon+f*(b.lon-a.lon),a.lat+f*(b.lat-a.lat)
                key=(name,round(x*900),round(y*1700))
                if key in seen:continue
                seen.add(key)
                out.append([round(x,6),round(y,6),name,round(math.atan2(dy,dx),3)])
Path('server/addresses.json.gz').write_bytes(gzip.compress(json.dumps(out,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
print(len(out),'features')