# B1447: cycle paths and the cycle lanes of streets from OpenStreetMap.
# python tools/extract-cycle.py estonia.osm.pbf cycle.jsonl, then node tools/pack-cycle.mjs cycle.jsonl 2026-12-16
# One line for each way: [tags, [[lon,lat],...]].
import json,sys
import osmium as osm
keep=('highway','bicycle','foot','segregated','oneway','oneway:bicycle','surface','width')
n=0
with open(sys.argv[2],'w',encoding='utf8') as out:
    for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway')):
        if not w.is_way() or len(w.nodes)<2 or not all(p.location.valid() for p in w.nodes):continue
        t={q.k:q.v for q in w.tags};h=t['highway']
        path=h=='cycleway' or h in('path','footway','pedestrian','track') and t.get('bicycle')=='designated'
        lane=any(k.startswith('cycleway') and v in('lane','opposite_lane','shared_lane') for k,v in t.items())
        if not path and not lane or h in('proposed','construction'):continue
        out.write(json.dumps([{k:v for k,v in t.items() if k in keep or k.startswith('cycleway') or k.endswith('surface:colour')},[[round(p.lon,7),round(p.lat,7)] for p in w.nodes]],ensure_ascii=False)+'\n');n+=1
print(n,'ways')
