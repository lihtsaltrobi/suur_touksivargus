"""B1467, B1468: the Patkuli stairs, the paths up to the viewing platform and the passage on to Rahukohtu, from
Geofabrik Estonia. python tools/extract-patkuli.py estonia.osm.pbf patkuli.jsonl, then node tools/pack-patkuli.mjs
patkuli.jsonl"""
import sys, json
import osmium as osm

# From the foot of the Toompea bank by Toompark to Rahukohtu.
west, south, east, north = 24.7387, 59.4381, 24.7412, 59.43875
out = open(sys.argv[2], 'w', encoding='utf8')
count = 0
wanted = osm.filter.KeyFilter('highway')
for o in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(wanted):
    if not o.is_way() or o.tags.get('highway') not in ('steps', 'footway', 'path', 'pedestrian'):continue
    if not all(n.location.valid() for n in o.nodes):continue
    line = [[round(n.lon, 7), round(n.lat, 7)] for n in o.nodes]
    if not any(west < x < east and south < y < north for x, y in line):continue
    tags = {k: o.tags.get(k) for k in ('highway', 'name', 'step_count', 'incline', 'handrail', 'tunnel', 'surface') if o.tags.get(k)}
    out.write(json.dumps([o.id, tags, line], ensure_ascii=False, separators=(',', ':')) + '\n')
    count += 1
out.close()
print(count, 'ways')
