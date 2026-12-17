"""Optional data rebuild only. Run from the repository root with Python and osmium.
--belt: the outer Tallinn belt. --rural (B1400): every way in the extract, one JSON array a line, for
tools/pack-cities.mjs --rural (all of Estonia does not fit one JSON string)."""
import sys, re, json, math
from pathlib import Path
import osmium as osm
# The extra Tallinn belt overlaps the city archive by a kilometre at the seam.
belt='--belt' in sys.argv
rural='--rural' in sys.argv
lines=open(sys.argv[2],'w',encoding='utf8') if rural else None
count={'ways':0,'blocks':0}
stations={}
for name,lon,lat in re.findall(r"\['([^']+)',([0-9.]+),([0-9.]+),[-0-9.]+\]",Path('public/rail.js').read_text(encoding='utf8')):
    if belt and name!='Tallinn':continue
    dx,dy=(42,22) if belt else (20,20)
    for i in range(-dx,dx+1):
        for j in range(-dy,dy+1):
            stations.setdefault((int(float(lon)*100)+i,int(float(lat)*100)+j),[]).append((name,float(lon),float(lat)))
data={'source':'© OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0, '+sys.argv[3],'areas':{}}
for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway','building')):
    if len(w.nodes)<2 or not w.nodes[0].location.valid():continue
    if rural:
        # The pack keeps only tiles the city and belt archives lack or hold less of.
        if not all(n.location.valid() for n in w.nodes):continue
        out=count
    else:
        x=w.nodes[0].lon
        y=w.nodes[0].lat
        s=stations.get((int(x*100),int(y*100)))
        if not s:continue
        name,lon,lat=min(s,key=lambda t:(x-t[1])**2+4*(y-t[2])**2)
        radius=20000 if belt else 11000 if name=='Tallinn' else 6600 if name in ('Tartu','Narva') else 4600 if name in ('Viljandi','Rakvere','Valga','Jõhvi','Põlva','Paldiski','Keila') else 3400
        def dist(node):return math.hypot((node.lon-lon)*57600,(node.lat-lat)*111000)
        if dist(w.nodes[0])>radius+2500 or not all(n.location.valid() for n in w.nodes):continue
        if not any(dist(n)<radius for n in w.nodes):continue
        if belt and all(dist(n)<10000 for n in w.nodes):continue
        out=data['areas'].setdefault(name,{'ways':[],'blocks':[]})
    highway=w.tags.get('highway')
    points=[[round(n.lon,5),round(n.lat,5)] for n in w.nodes]
    if highway:
        if highway in ['proposed','construction','raceway']:continue
        width=2 if highway in ['cycleway','footway','steps','path','pedestrian','bridleway'] else 4 if highway in ['service','track','living_street'] else 5.5 if highway=='residential' else 7
        passage=any(w.tags.get(k,'no')!='no' for k in ('tunnel','covered','indoor')) or w.tags.get('location')=='underground' or w.tags.get('layer','0').lstrip('-').isdigit() and int(w.tags.get('layer','0'))<0
        # B1411: what the road is made of; tools/pack-cities.mjs turns these into a class (public/road-surface.js).
        made={k:w.tags[k] for k in ('surface','tracktype','smoothness') if k in w.tags}
        if highway=='track':made['highway']='track'
        row=[points,width,w.tags.get('name',''),w.tags.get('bridge','no')!='no',passage]+([made] if made else [])
        if rural:lines.write(json.dumps(['w']+row,separators=(',',':'),ensure_ascii=False)+'\n');count['ways']+=1
        else:out['ways'].append(row)
    elif len(points)>=4 and points[0]==points[-1] and w.tags.get('building') not in ('no','roof'):
        try:height=round(float(w.tags.get('height') or float(w.tags.get('building:levels','2'))*3.2),1)
        except ValueError:height=7
        # B1431: as public/storeys.js, a shed or garage over 6 m is a typo (Jõgeva: height=25 for 2.5).
        if w.tags.get('building') in ('shed','garage','garages','carport','greenhouse','kiosk','hut','toilets') and height>6:
            try:levels=float(w.tags.get('building:levels','0'))
            except ValueError:levels=0
            height=levels*3.2 if 0<levels<=2 else 3
        if rural:lines.write(json.dumps(['b',points,max(2,min(height,70))],separators=(',',':'))+'\n');count['blocks']+=1
        else:out['blocks'].append([points,max(2,min(height,70))])
if rural:
    lines.write(json.dumps(['source',data['source']],ensure_ascii=False)+'\n');lines.close();print(count);sys.exit()
print([(name,len(v['ways']),len(v['blocks'])) for name,v in data['areas'].items()])
Path(sys.argv[2]).write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False),encoding='utf8')
