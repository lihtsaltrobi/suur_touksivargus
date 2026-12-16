"""Run with osmium and an Estonia Geofabrik OSM extract. Only used for map updates."""
import sys, json, gzip
from pathlib import Path
import osmium as osm

ways = []
reader = (osm.FileProcessor(sys.argv[1]).with_locations('flex_mem')
          .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
          .with_filter(osm.filter.TagFilter(('railway', 'rail'))))
for way in reader:
    if way.tags.get('tunnel') == 'yes' or not all(n.location.valid() for n in way.nodes):
        continue
    line = [[round(n.lon, 6), round(n.lat, 6)] for n in way.nodes]
    if len(line) > 1:
        ways.append(line)
raw = json.dumps(ways, separators=(',', ':')).encode()
Path('server/rails.json.gz').write_bytes(gzip.compress(raw, mtime=0))
print(len(ways), 'railways')