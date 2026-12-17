# B950: one-way streets and lane counts for the cities in server/cities.json.
# B1418: also the link roads, turn lanes, lanes per direction, bus lanes and the turn restrictions.
# python tools/extract-oneway.py estonia.osm.pbf ways.json, then node tools/pack-oneway.mjs ways.json 2026-12-16
import json,re,sys
from pathlib import Path
import osmium as osm
kinds=re.compile(r'(motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|road')
keep=('highway','oneway','junction','lanes','lanes:forward','lanes:backward','turn:lanes','turn:lanes:forward','turn:lanes:backward',
  'lanes:bus','lanes:bus:forward','lanes:bus:backward','bus:lanes','bus:lanes:forward','bus:lanes:backward','busway','busway:right','busway:left','busway:both')
stations=[(float(a),float(b)) for a,b in re.findall(r"\['[^']+',([0-9.]+),([0-9.]+),[-0-9.]+\]",Path('public/rail-stops.js').read_text(encoding='utf8'))]
near=lambda x,y:any(abs(x-a)<.3 and abs(y-b)<.15 for a,b in stations)
# Restriction relations first (they come last in the file): from way, via node, to way.
rules=[]
for r in osm.FileProcessor(sys.argv[1]).with_filter(osm.filter.EntityFilter(osm.osm.RELATION)).with_filter(osm.filter.TagFilter(('type','restriction'))):
    kind=r.tags.get('restriction') or r.tags.get('restriction:motorcar')
    if not kind or r.tags.get('except','').find('motorcar')>=0:continue
    m={role:[(x.type,x.ref) for x in r.members if x.role==role] for role in ('from','via','to')}
    if len(m['from'])!=1 or len(m['to'])!=1 or len(m['via'])!=1 or m['via'][0][0]!='n':continue
    rules.append({'kind':kind,'from':m['from'][0][1],'via':m['via'][0][1],'to':m['to'][0][1]})
need={x[k] for x in rules for k in ('from','to')}
lines={}
out=[]
for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway')):
    if not w.is_way() or len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):continue
    if w.id in need:lines[w.id]=[[n.ref,n.lon,n.lat] for n in w.nodes]
    h=w.tags['highway']
    if not kinds.fullmatch(h) or not any(k in w.tags for k in keep[1:]) and not h.endswith('_link'):continue
    x,y=w.nodes[0].lon,w.nodes[0].lat
    # Wider than any city in extract-cities.py; pack-oneway.mjs keeps only the tiles that are bundled.
    if not near(x,y):continue
    out.append({'tags':{k:w.tags[k] for k in keep if k in w.tags},'geometry':[[n.lon,n.lat] for n in w.nodes]})
# A restriction as the via point and a point about 15 m along each of its ways from there.
def arm(line,via):
    i=next((k for k,n in enumerate(line) if n[0]==via),None)
    if i is None:return None
    run=line[i+1:] if i==0 else line[i-1::-1] if i==len(line)-1 else None
    if run is None:return None # via in the middle of a way: no direction to tell
    p=run[0]
    for n in run:
        p=n
        if abs(n[1]-line[i][1])*57600+abs(n[2]-line[i][2])*111000>15:break
    return [p[1],p[2]]
bans=[]
for x in rules:
    f,t=lines.get(x['from']),lines.get(x['to'])
    if not f or not t:continue
    v=next(([n[1],n[2]] for n in f if n[0]==x['via']),None)
    a,b=arm(f,x['via']),arm(t,x['via'])
    if v and a and b and near(*v):bans.append({'kind':x['kind'],'via':v,'from':a,'to':b})
Path(sys.argv[2]).write_text(json.dumps({'ways':out,'bans':bans}),encoding='utf8')
print(len(out),'ways',len(bans),'restrictions of',len(rules))
