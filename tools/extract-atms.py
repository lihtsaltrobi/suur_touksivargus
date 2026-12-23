"""B1909: cash machines of Estonia from a Geofabrik Estonia extract: amenity=atm, and amenity=bank with atm=yes.
python tools/extract-atms.py estonia-latest.osm.pbf atms-osm.json, then node tools/pack-atms.mjs atms-osm.json <date>
Only places come out: no name, operator or brand is read, so none can get into the game."""
import json,sys
import osmium as osm
# The whole of Estonia; what lies over the border inside this box is left out by pack-atms.mjs (the county outlines).
S,W,N,E=57.5,21.6,59.75,28.25
inbox=lambda lon,lat:W<=lon<=E and S<=lat<=N
kind=lambda t:'atm' if t.get('amenity')=='atm' else 'bank' if t.get('amenity')=='bank' and t.get('atm') not in (None,'no') else None
src,out=sys.argv[1],sys.argv[2]
rows,areas=[],[]
# Pass 1: the nodes, and the ways with the nodes they run through (a bank drawn as a house).
for o in osm.FileProcessor(src,osm.osm.NODE|osm.osm.WAY).with_filter(osm.filter.TagFilter(('amenity','atm'),('amenity','bank'))):
    k=kind(o.tags)
    if not k:continue
    if o.is_node():
        if o.location.valid() and inbox(o.location.lon,o.location.lat):rows.append([k,round(o.location.lon,7),round(o.location.lat,7)])
    elif o.is_way():areas.append((k,[n.ref for n in o.nodes]))
# Pass 2: where those nodes are; a house counts with its middle.
want={r for _,refs in areas for r in refs};at={}
if want:
    for n in osm.FileProcessor(src,osm.osm.NODE).with_filter(osm.filter.IdFilter(want)):at[n.id]=(n.location.lon,n.location.lat)
for k,refs in areas:
    line=[at[r] for r in dict.fromkeys(refs) if r in at]
    if not line:continue
    lon,lat=[(min(p[i] for p in line)+max(p[i] for p in line))/2 for i in (0,1)]
    if inbox(lon,lat):rows.append([k,round(lon,7),round(lat,7)])
rows.sort(key=lambda r:(r[1],r[2]))
json.dump(rows,open(out,'w'))
print(len(rows),'places',sum(r[0]=='atm' for r in rows),'machines',sum(r[0]=='bank' for r in rows),'banks with one')
