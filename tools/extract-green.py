"""B2284: every tunnel of a car road in the extract with all that is mapped within 60 m of it, one JSON object a line
{id, tags, line, by:[{id, tags, line}]}, for tools/green-bridges.mjs.
python tools/extract-green.py estonia-latest.osm.pbf green.jsonl"""
import sys, json
import osmium as osm
cars=('motorway','trunk','primary','secondary','tertiary','unclassified','residential','service','living_street','track','road')
keep=('highway','railway','building','natural','landuse','man_made','barrier','bridge','tunnel','covered','layer','surface','name','width','lanes','construction','proposed')
ways=lambda:osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY))
line=lambda w:[[round(q.lon,6),round(q.lat,6)] for q in w.nodes if q.location.valid()]
tags=lambda w:{k:w.tags[k] for k in keep if k in w.tags}
found=[]
for w in ways().with_filter(osm.filter.KeyFilter('tunnel')):
    if w.tags.get('highway','').replace('_link','') in cars and w.tags['tunnel'] not in('no','building_passage','culvert'):
        l=line(w)
        if len(l)>1:found.append({'id':w.id,'tags':tags(w),'line':l,'by':[]})
size=lambda l:(min(p[0] for p in l),min(p[1] for p in l),max(p[0] for p in l),max(p[1] for p in l))
boxes=[size(q['line']) for q in found]
for w in ways().with_filter(osm.filter.KeyFilter('highway','railway','building','natural','landuse','man_made','barrier')):
    l=line(w)
    if not l:continue
    a=size(l)
    for q,b in zip(found,boxes):
        if q['id']!=w.id and a[0]<b[2]+.001 and a[2]>b[0]-.001 and a[1]<b[3]+.00055 and a[3]>b[1]-.00055:q['by'].append({'id':w.id,'tags':tags(w),'line':l})
with open(sys.argv[2],'w',encoding='utf8') as out:
    for q in found:out.write(json.dumps(q,separators=(',',':'),ensure_ascii=False)+'\n')
print(len(found),'tunnels')
