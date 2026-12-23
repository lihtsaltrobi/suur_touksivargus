"""B1790: fire stations and ambulance bases in Estonia from a Geofabrik Estonia extract.
python tools/extract-depots.py estonia-latest.osm.pbf depots-osm.json, then node tools/pack-depots.mjs depots-osm.json <date>"""
import json,sys
import osmium as osm
# The extract's border margin (Ainaži, Valka, Pechory) is cut by the county outlines in pack-depots.mjs.
src,out=sys.argv[1],sys.argv[2]
sites=[]
for o in osm.FileProcessor(src).with_locations('flex_mem').with_areas().with_filter(osm.filter.KeyFilter('amenity','emergency')):
    t=o.tags
    kind='fire' if t.get('amenity')=='fire_station' else 'ambulance' if t.get('emergency')=='ambulance_station' else None
    if not kind:continue
    if o.is_node():line,at=None,[o.location.lon,o.location.lat]
    elif o.is_area():
        ring=next(iter(o.outer_rings()),None)
        if not ring:continue
        line=[[round(n.lon,6),round(n.lat,6)] for n in ring]
        at=[sum(p[i] for p in line[:-1])/(len(line)-1) for i in (0,1)]
    else:continue
    sites.append({'kind':kind,'at':[round(v,6) for v in at],'line':line,'name':t.get('name',''),'old':'disused' in t.get('name','').lower() or t.get('disused')=='yes'})
json.dump(sites,open(out,'w'),ensure_ascii=False)
print(len(sites),sum(s['kind']=='fire' for s in sites),'fire')
