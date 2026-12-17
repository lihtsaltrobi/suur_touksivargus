"""B1405: petrol stations, their canopies and shops in Estonia (B1400; Tallinn only before) from a Geofabrik Estonia extract.
python tools/extract-fuel.py estonia-latest.osm.pbf fuel-osm.json, then node tools/pack-fuel.mjs fuel-osm.json <date>"""
import json,math,sys
import osmium as osm
# B1400: the whole of Estonia; the extract's border margin (Pskov, Valka) stays out.
S,W,N,E=57.5,21.6,59.75,28.25
FUEL=('brand','brand:wikidata','name','operator','compressed_air','car_wash','hgv','fuel:diesel','fuel:lpg','fuel:cng','opening_hours','shop')
inbox=lambda lon,lat:W<=lon<=E and S<=lat<=N
def ring(w):
    if len(w.nodes)<4 or not all(n.location.valid() for n in w.nodes):return None
    return [[round(n.lon,7),round(n.lat,7)] for n in w.nodes]
def centre(line):return sum(p[0] for p in line)/len(line),sum(p[1] for p in line)/len(line)
src,out=sys.argv[1],sys.argv[2]
sites,other=[],[]
# Pass 1: the forecourts (node or area) and any shop or car wash node in the box.
for o in osm.FileProcessor(src).with_locations('flex_mem').with_filter(osm.filter.KeyFilter('amenity','shop')):
    t=o.tags
    if o.is_node():
        if not inbox(o.location.lon,o.location.lat):continue
        at=[round(o.location.lon,7),round(o.location.lat,7)];line=None
    elif o.is_way():
        line=ring(o)
        if not line:continue
        at=centre(line)
        if not inbox(*at):continue
    else:continue
    tags={k:t[k] for k in FUEL if k in t}
    if t.get('amenity')=='fuel':sites.append({'id':o.id,'at':at,'line':line,'tags':tags})
    elif t.get('amenity') in ('car_wash','compressed_air','vending_machine') or t.get('shop') in ('convenience','kiosk'):other.append({'kind':t.get('amenity') or 'shop','at':at,'line':line,'tags':{k:t[k] for k in ('amenity','shop','brand','name') if k in t}})
# Sites in 0.01° cells, so the country's million houses each look at a handful of forecourts, not all of them.
cells={}
for s in sites:cells.setdefault((int(s['at'][0]*100),int(s['at'][1]*100)),[]).append(s)
def near(lon,lat,r):
    x,y=int(lon*100),int(lat*100)
    return [s for i in (-1,0,1) for j in (-1,0,1) for s in cells.get((x+i,y+j),[]) if abs(s['at'][0]-lon)*.51*111320<r and abs(s['at'][1]-lat)*111320<r]
# Pass 2: roofs, canopies and small buildings within 90 m of a forecourt.
roofs=[]
for w in osm.FileProcessor(src).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)):
    t=w.tags
    if not('building' in t or t.get('man_made')=='canopy'):continue
    line=ring(w)
    if not line:continue
    c=centre(line)
    if not inbox(*c) or not near(*c,90):continue
    roofs.append({'id':w.id,'line':line,'tags':{k:t[k] for k in ('building','man_made','shop','amenity','name','brand','building:levels','layer') if k in t}})
json.dump({'sites':sites,'other':[o for o in other if near(*o['at'],90)],'roofs':roofs},open(out,'w'),ensure_ascii=False)
print(len(sites),'sites',len(roofs),'roofs')
