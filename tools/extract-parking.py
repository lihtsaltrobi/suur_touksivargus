"""Car parks, their aisles and mapped spaces, and blocks of flats from Geofabrik Estonia (B959, B1443).
python tools/extract-parking.py estonia.osm.pbf parking.jsonl, then node tools/pack-parking.mjs parking.jsonl"""
import sys, json
from collections import Counter
import osmium as osm

count, seen = Counter(), Counter()
out = open(sys.argv[2], 'w', encoding='utf8')
def write(kind, rows, **more):
    count[kind] += 1
    out.write(json.dumps([kind, rows, more], separators=(',', ':')) + '\n')
def ring(nodes):
    return [[round(n.lon, 6), round(n.lat, 6)] for n in nodes]
flats = ('apartments', 'dormitory')
wanted = osm.filter.KeyFilter('amenity', 'service', 'building')
for o in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_areas(wanted).with_filter(wanted):
    tags = o.tags
    if o.is_way():
        if tags.get('service') == 'parking_aisle' and tags.get('highway') and len(o.nodes) > 1 and all(n.location.valid() for n in o.nodes):
            write('aisle', [ring(o.nodes)], oneway=tags.get('oneway') == 'yes', under=tags.get('location') == 'underground' or tags.get('layer', '0').startswith('-') or tags.get('tunnel', 'no') != 'no' or tags.get('covered', 'no') != 'no' or tags.get('level', '0') not in ('0', ''))
    elif o.is_area():
        amenity, levels = tags.get('amenity'), tags.get('building:levels', '0')
        kind = 'lot' if amenity == 'parking' else 'space' if amenity == 'parking_space' else None
        building = tags.get('building', 'no')
        if not kind and building != 'no':
            try: tall = float(levels)
            except ValueError: tall = 0
            # Most houses of flats are tagged so; the rest are plain 'yes' or 'residential' with storeys.
            if building in flats or building in ('yes', 'residential') and tall >= 3:kind = 'flats'
        if not kind:continue
        for outer in o.outer_rings():
            rows = [ring(outer)] + [ring(inner) for inner in o.inner_rings(outer)]
            if kind == 'lot':
                seen[tags.get('parking', '-')] += 1
                write(kind, rows, type=tags.get('parking', ''), access=tags.get('access', ''), capacity=tags.get('capacity', ''), building=building != 'no', way=o.from_way(), id=o.orig_id(), orientation=tags.get('orientation', ''), covered=tags.get('covered', 'no') != 'no' or tags.get('layer', '0').startswith('-') or tags.get('location') == 'underground', surface=tags.get('surface', ''), levels=tags.get('building:levels', '') or tags.get('parking:levels', ''))
            elif kind == 'space':write(kind, rows, special=tags.get('parking_space', ''), layer=tags.get('layer', ''))
            else:write(kind, rows, levels=levels, tagged=building in flats)
out.close()
print(dict(count), dict(seen))
