# B1736: the lit footways, paths and cycleways of OpenStreetMap (lit=yes and the like), for the lamps of the parks.
# python tools/extract-lit.py estonia.osm.pbf lit.jsonl, then node tools/pack-lit.mjs lit.jsonl YYYY-MM-DD
# One line for each way: [highway, [[lon,lat],...]].
import json,sys
import osmium as osm
n=0
with open(sys.argv[2],'w',encoding='utf8') as out:
    for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('lit')):
        if not w.is_way() or len(w.nodes)<2 or not all(p.location.valid() for p in w.nodes):continue
        t={q.k:q.v for q in w.tags};h=t.get('highway')
        if h not in('footway','path','cycleway','pedestrian','steps','track','living_street','service') or t['lit'] in('no','disused') or t.get('tunnel') not in(None,'no'):continue
        out.write(json.dumps([h,[[round(p.lon,7),round(p.lat,7)] for p in w.nodes]])+'\n');n+=1
print(n,'ways')
