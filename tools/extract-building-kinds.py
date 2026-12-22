"""B1786, B1793: what the buildings that are no homes are, from OSM: the tag of the building itself, the shops and
amenities whose point stands in its plan, and the smallest mapped area round it (a campus, a school yard, a retail
park). One JSON row a building: {p: [[lon, lat], ...] points inside its plan, m2, levels, h, building, own: [key=value],
inside: [key=value], area: key=value}. tools/pack-building-kinds.mjs picks the kinds by public/building-kind-rules.js.
Optional data rebuild only, from the repository root:
python tools/extract-building-kinds.py estonia.osm.pbf kinds.ndjson, then
node tools/pack-building-kinds.mjs kinds.ndjson YYYY-MM-DD."""
import sys, json, math
import osmium as osm

FACTS=('shop','amenity','healthcare','office','craft','industrial','leisure','tourism','railway','man_made')
# The areas that say what stands in them. The smallest round a building counts, so a block of flats in its own
# residential area within an industrial district is not taken for a works.
AREAS={'amenity':('university','college','school','kindergarten','hospital'),
  'landuse':('education','retail','commercial','industrial','residential','military','farmyard','garages','allotments','religious','railway')}
KX,KY=57600.,111200.
def ring(r):return [(n.location.lon,n.location.lat) for n in r if n.location.valid()]
def m2(r):return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:]+r[:1])))/2*KX*KY
def within(r,x,y):
    inn=False;b=r[-1]
    for a in r:
        if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:inn=not inn
        b=a
    return inn
class Plan:
    def __init__(s,outer,inner):
        s.outer,s.inner=outer,inner
        s.box=(min(p[0] for r in outer for p in r),min(p[1] for r in outer for p in r),max(p[0] for r in outer for p in r),max(p[1] for r in outer for p in r))
        s.m2=sum(map(m2,outer))-sum(map(m2,inner))
    def has(s,x,y):
        b=s.box
        return b[0]<=x<=b[2] and b[1]<=y<=b[3] and any(within(r,x,y) for r in s.outer) and not any(within(r,x,y) for r in s.inner)
    # Points inside: a grid, so each step of a house measured in several pieces (LoD2) holds one of them, at least one.
    def points(s,step=12,most=40):
        b=s.box
        while True:
            nx=max(1,round((b[2]-b[0])*KX/step));ny=max(1,round((b[3]-b[1])*KY/step))
            out=[(x,y) for i in range(nx) for j in range(ny) for x,y in [(b[0]+(b[2]-b[0])*(i+.5)/nx,b[1]+(b[3]-b[1])*(j+.5)/ny)] if s.has(x,y)]
            if len(out)<=most and (out or step<1):return out
            step=step*1.3 if out else step*.6
GRID=200
def cells(b):
    for i in range(math.floor(b[0]*GRID),math.floor(b[2]*GRID)+1):
        for j in range(math.floor(b[1]*GRID*2),math.floor(b[3]*GRID*2)+1):yield i,j

buildings=[];areas={};pois={}
for o in osm.FileProcessor(sys.argv[1]).with_locations().with_areas():
    t=o.tags
    if o.is_node():
        if any(k in t for k in ('shop','amenity')):
            x,y=o.location.lon,o.location.lat
            pois.setdefault((math.floor(x*GRID),math.floor(y*GRID*2)),[]).append((x,y,[k+'='+t[k] for k in ('shop','amenity') if k in t]))
        continue
    if not o.is_area():continue
    area=next((k+'='+t[k] for k,v in AREAS.items() if t.get(k) in v),None)
    building=t.get('building')
    if building in (None,'no'):
        if not area:
            if t.get('shop') and not building:area=None
            else:continue
    try:
        outer=[ring(r) for r in o.outer_rings()];inner=[ring(i) for r in o.outer_rings() for i in o.inner_rings(r)]
    except Exception:continue
    outer=[r for r in outer if len(r)>3]
    if not outer:continue
    plan=Plan(outer,[r for r in inner if len(r)>3])
    if building and building!='no':
        def num(k):
            try:return float(t.get(k,'0').split()[0].rstrip('m'))
            except (ValueError,IndexError):return 0
        buildings.append((plan,building,num('building:levels'),num('height'),[k+'='+t[k] for k in FACTS if k in t]))
    elif area:
        for c in cells(plan.box):areas.setdefault(c,[]).append((plan,area))
    elif t.get('shop'):
        # A shop drawn as an area inside its building: its middle stands for it.
        x,y=(plan.box[0]+plan.box[2])/2,(plan.box[1]+plan.box[3])/2
        pois.setdefault((math.floor(x*GRID),math.floor(y*GRID*2)),[]).append((x,y,['shop='+t['shop']]))
n=0
with open(sys.argv[2],'w',encoding='utf8') as out:
    for plan,building,levels,h,own in buildings:
        if plan.m2<40:continue
        b=plan.box
        inside=[f for c in cells(b) for x,y,facts in pois.get(c,()) if plan.has(x,y) for f in facts]
        pts=plan.points();x,y=pts[len(pts)//2]
        round_=[a for a in areas.get((math.floor(x*GRID),math.floor(y*GRID*2)),()) if a[0].has(x,y)]
        area=min(round_,key=lambda a:a[0].m2)[1] if round_ else ''
        if building=='yes' and not own and not inside and area in ('','landuse=residential'):continue
        out.write(json.dumps({'p':[[round(x,6),round(y,6)] for x,y in pts],'m2':round(plan.m2),'levels':levels,'h':h,'building':building,'own':own,'inside':inside,'area':area})+'\n');n+=1
print(n,'of',len(buildings),'buildings')
