"""Extract vegetation, trolley wires and schools from Geofabrik Estonia."""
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

from collections import Counter
TAXA=['genus','species','taxon','species:la','species:et','genus:et','taxon:et','leaf_type']
out=[]
processor=osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.NODE|osm.osm.WAY))
for obj in processor.with_filter(osm.filter.KeyFilter('natural','trolley_wire','amenity','building','landuse')):
    tags=obj.tags
    kind=tags.get('natural')
    if tags.get('landuse')=='forest':kind='wood'
    if tags.get('trolley_wire') in ['yes','forward','backward','both']:kind='wire'
    if tags.get('amenity') in ['school','university'] or tags.get('building') in ['school','university']:kind='school'
    if kind not in ['tree','tree_row','shrub','scrub','wood','wire','school']:continue
    if obj.is_node():
        if not obj.location.valid() or not near(obj.lon,obj.lat):continue
        points=[[obj.lon,obj.lat]]
    else:
        if len(obj.nodes)<2 or not obj.nodes[0].location.valid() or not near(obj.nodes[0].lon,obj.nodes[0].lat):continue
        points=[[round(n.lon,6),round(n.lat,6)] for n in obj.nodes if n.location.valid()]
    # B1277: a mapped tree's or tree row's species (pack-verges.mjs turns them into a species, tree-rules.js fromTags).
    taxa={k:tags.get(k) for k in TAXA if tags.get(k)} if kind in ['tree','tree_row'] else {}
    if points:out.append([kind,points,taxa] if taxa else [kind,points])
print(Counter(row[0] for row in out))
Path(sys.argv[2]).write_text(json.dumps(out,separators=(',',':')),encoding='utf8')