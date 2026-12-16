"""Write OSM coastline polylines from the Geofabrik Estonia extract."""
import sys,json,osmium as osm
from pathlib import Path
lines=[]
reader=osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY))
for w in reader.with_filter(osm.filter.TagFilter(('natural','coastline'))):
    line=[[n.lon,n.lat] for n in w.nodes if n.location.valid()]
    if any(24.50<x<24.98 and 59.40<y<59.56 for x,y in line):
        lines.append(line)
Path(sys.argv[2]).write_text(json.dumps(lines))
print(len(lines),'ways')