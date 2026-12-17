# B950: one-way streets and lane counts for the cities in server/cities.json.
# python tools/extract-oneway.py estonia.osm.pbf ways.json, then node tools/pack-oneway.mjs ways.json 2026-12-16
import json,re,sys
from pathlib import Path
import osmium as osm
kinds=re.compile(r'(motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|road')
keep=('highway','oneway','junction','lanes')
stations=[(float(a),float(b)) for a,b in re.findall(r"\['[^']+',([0-9.]+),([0-9.]+),[-0-9.]+\]",Path('public/rail.js').read_text(encoding='utf8'))]
out=[]
for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway')):
    if not w.is_way() or not kinds.fullmatch(w.tags['highway']) or not any(k in w.tags for k in keep[1:]):continue
    if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):continue
    x,y=w.nodes[0].lon,w.nodes[0].lat
    # Wider than any city in extract-cities.py; pack-oneway.mjs keeps only the tiles that are bundled.
    if not any(abs(x-a)<.3 and abs(y-b)<.15 for a,b in stations):continue
    out.append({'tags':{k:w.tags[k] for k in keep if k in w.tags},'geometry':[[n.lon,n.lat] for n in w.nodes]})
Path(sys.argv[2]).write_text(json.dumps(out),encoding='utf8')
print(len(out),'ways')
