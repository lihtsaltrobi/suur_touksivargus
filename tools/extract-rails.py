"""Run with osmium and an Estonia Geofabrik OSM extract. Only used for map updates.

python3 tools/extract-rails.py estonia-latest.osm.pbf
A JSON list of {tags, line} ways (the crossings survey's ways.json) works in place of the extract.

server/rails.json.gz: every railway=rail way as a [[lon, lat], ...] line, or, where OSM tags it a bridge,
tunnel or layer, as {line, bridge, tunnel, layer}. A bridge also lists the car roads it crosses
(under: [[lon, lat, name], ...]), so the server can lift it over them (B1415). Tunnels go along too,
the server leaves them out.
"""
import sys, json, gzip
from pathlib import Path

CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service',
       'living_street', 'road', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link'}
no = lambda v: not v or v == 'no'


def level(tags):
    try:
        return int(tags.get('layer'))
    except (TypeError, ValueError):
        return 1 if not no(tags.get('bridge')) else -1 if not no(tags.get('tunnel')) else 0


def cross(p, q, r, s):
    """Where segment pq crosses rs, strictly inside both, or None."""
    d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])
    if abs(d) < 1e-14:
        return None
    u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d
    v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d
    if not (0 < u < 1 and 1e-6 < v < 1 - 1e-6):
        return None
    return [round(p[0] + (q[0] - p[0]) * u, 6), round(p[1] + (q[1] - p[1]) * u, 6)]


def pack(ways):
    """ways: (tags, line) pairs of rail and road ways. Returns the shipped list."""
    box = lambda line: (min(p[0] for p in line), min(p[1] for p in line), max(p[0] for p in line), max(p[1] for p in line))
    rails, roads = [], []
    for tags, line in ways:
        if tags.get('railway') == 'rail':
            rails.append((tags, line))
        elif tags.get('highway') in CAR:
            roads.append((tags, line, box(line)))
    out = []
    for tags, line in rails:
        flags = {k: v for k, v in (('bridge', tags.get('bridge')), ('tunnel', tags.get('tunnel'))) if not no(v)}
        if 'layer' in tags:
            flags['layer'] = level(tags)
        if not flags:
            out.append(line)
            continue
        way = {'line': line, **flags}
        if 'bridge' in flags:
            # Car roads under the bridge: a lower layer, not a bridge level with it or above.
            top, (x0, y0, x1, y1), under = level(tags), box(line), []
            for t, road, (a, b, c, d) in roads:
                if a > x1 or c < x0 or b > y1 or d < y0 or level(t) >= top:
                    continue
                for i in range(1, len(line)):
                    for k in range(1, len(road)):
                        hit = cross(line[i - 1], line[i], road[k - 1], road[k])
                        if hit:
                            under.append(hit + [t.get('name') or t.get('ref') or t.get('highway')])
            if under:
                way['under'] = under
        out.append(way)
    return out


def read(src):
    if src.endswith('.json'):
        return [(w['tags'], w['line']) for w in json.load(open(src))]
    import osmium as osm
    reader = (osm.FileProcessor(src).with_locations('flex_mem')
              .with_filter(osm.filter.EntityFilter(osm.osm.WAY)))
    ways = []
    for way in reader:
        if (way.tags.get('railway') != 'rail' and way.tags.get('highway') not in CAR) or not all(n.location.valid() for n in way.nodes):
            continue
        line = [[round(n.lon, 6), round(n.lat, 6)] for n in way.nodes]
        if len(line) > 1:
            ways.append((dict(way.tags), line))
    return ways


if __name__ == '__main__':
    ways = pack(read(sys.argv[1]))
    raw = json.dumps(ways, separators=(',', ':'), ensure_ascii=False).encode()
    Path('server/rails.json.gz').write_bytes(gzip.compress(raw, mtime=0))
    tagged = [w for w in ways if isinstance(w, dict)]
    print(len(ways), 'railways,', sum('bridge' in w for w in tagged), 'bridges,',
          sum('under' in w for w in tagged), 'over roads,', sum('tunnel' in w for w in tagged), 'tunnels')
