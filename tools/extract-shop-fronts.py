"""B1902: the shops, eating places and counters of Estonia from OSM, a JSON row each: {x: lon, y: lat, t: [key=value]}. One
drawn as an area stands for its middle. tools/pack-shop-fronts.mjs picks the kinds (public/shop-place-rules.js).
Optional data rebuild only, from the repository root:
python tools/extract-shop-fronts.py estonia.osm.pbf shops.ndjson, then node tools/pack-shop-fronts.mjs shops.ndjson YYYY-MM-DD."""
import sys, json
import osmium as osm

AMENITY={'cafe','restaurant','fast_food','bar','pub','nightclub','ice_cream','pharmacy','bank','post_office'}
def wanted(t):
    out=[]
    if t.get('shop') and t['shop'] not in ('no','vacant'):out.append('shop='+t['shop'])
    if t.get('amenity') in AMENITY:out.append('amenity='+t['amenity'])
    if t.get('craft'):out.append('craft='+t['craft'])
    return out
n=0
with open(sys.argv[2],'w',encoding='utf8') as f:
    for o in osm.FileProcessor(sys.argv[1]).with_locations():
        if o.is_relation():continue
        t=wanted(o.tags)
        if not t:continue
        if o.is_node():x,y=o.location.lon,o.location.lat
        else:
            p=[(q.location.lon,q.location.lat) for q in o.nodes if q.location.valid()]
            if not p:continue
            x=(min(a for a,_ in p)+max(a for a,_ in p))/2;y=(min(b for _,b in p)+max(b for _,b in p))/2
        f.write(json.dumps({'x':round(x,7),'y':round(y,7),'t':t},ensure_ascii=False)+'\n');n+=1
print(n)
