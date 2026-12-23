"""B1751: the car roads of the whole extract with the tags that say whether one runs under a house, one JSON array a line
[points, highway, name, {tags}], for tools/pack-under.mjs and dev/road-walls.mjs --tags.
python tools/extract-under.py estonia-latest.osm.pbf under.jsonl"""
import sys, json
import osmium as osm
keep=('tunnel','covered','indoor','layer','level','location','service','access','maxheight','bridge')
cars=('motorway','trunk','primary','secondary','tertiary','unclassified','residential','service','living_street','track','road',
    # Not for cars, but tools/extract-cities.py packed them 7 m wide: a mall's corridor is no street under a house.
    'corridor','platform','elevator')
n=0
with open(sys.argv[2],'w',encoding='utf8') as out:
    for w in osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.KeyFilter('highway')):
        kind=w.tags['highway']
        if kind.replace('_link','') not in cars or len(w.nodes)<2 or not all(q.location.valid() for q in w.nodes):continue
        out.write(json.dumps([[[round(q.lon,5),round(q.lat,5)] for q in w.nodes],kind,w.tags.get('name',''),{k:w.tags[k] for k in keep if k in w.tags}],separators=(',',':'),ensure_ascii=False)+'\n');n+=1
print(n,'ways')
