"""B2198: the whole coastline of Estonia as rings of [lon,lat] from the Geofabrik extract: python tools/shore.py estonia.osm.pbf coast.json (pip install osmium), for tools/pack-shore.mjs."""
import sys,json,osmium as osm
lines=[]
for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.TagFilter(('natural','coastline'))):
    a=[(n.ref,round(n.lon,7),round(n.lat,7)) for n in w.nodes if n.location.valid()]
    if len(a)>1: lines.append(a)
print(len(lines),'ways',sum(map(len,lines)),'nodes')
# chain by node id: coastline has the land on its left
by={}
for l in lines: by.setdefault(l[0][0],[]).append(l)
used=set();rings=[];open_=[]
ends={l[-1][0] for l in lines}
def walk(l):
    out=list(l);used.add(id(l))
    while out[0][0]!=out[-1][0]:
        nxt=[m for m in by.get(out[-1][0],[]) if id(m) not in used]
        if not nxt: break
        out+=nxt[0][1:];used.add(id(nxt[0]))
    return out
for l in [l for l in lines if l[0][0] not in ends]+lines:
    if id(l) in used: continue
    o=walk(l);(rings if o[0][0]==o[-1][0] else open_).append([[x,y] for _,x,y in o])
print(len(rings),'closed',len(open_),'open')
for o in open_: print(len(o),o[0],o[-1])
json.dump({'rings':rings,'open':open_},open(sys.argv[2],'w'))
