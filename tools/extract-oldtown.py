# B1012: colours, roofs, towers and churches of Tallinn's old town from an OpenStreetMap extract, for pack-oldtown.mjs.
# python tools/extract-oldtown.py estonia-latest.osm.pbf oldtown-osm.json   (needs the osmium package)
import json, sys
import osmium

box = (24.7335, 59.4325, 24.7545, 59.4450)
keys = ('building', 'building:part', 'building:colour', 'roof:colour', 'roof:material', 'name', 'historic', 'man_made', 'barrier')


class Houses(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.found = []

    def keep(self, nodes, tags):
        line = [(round(n.lon, 7), round(n.lat, 7)) for n in nodes if n.location.valid()]
        if line and box[0] <= line[0][0] <= box[2] and box[1] <= line[0][1] <= box[3]:
            self.found.append([line, tags])

    def area(self, a):
        tags = {k: v for k, v in a.tags if k in keys}
        if 'building' in tags or 'building:part' in tags or tags.get('historic'):
            for outer in a.outer_rings():
                self.keep(outer, tags)

    def way(self, w):
        tags = {k: v for k, v in w.tags if k in keys}
        if w.is_closed():
            return
        # B1477: some of Toompea's wall is only barrier=city_wall, and the castle's south wall a retaining wall.
        if tags.get('historic') in ('citywalls', 'city_wall') or tags.get('barrier') == 'city_wall':
            self.keep(w.nodes, {**tags, 'wall': 1})
        elif tags.get('barrier') == 'retaining_wall':
            self.keep(w.nodes, {**tags, 'wall': 1, 'retaining': 1})


houses = Houses()
houses.apply_file(sys.argv[1], locations=True)
json.dump(houses.found, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
print(len(houses.found), 'outlines')
