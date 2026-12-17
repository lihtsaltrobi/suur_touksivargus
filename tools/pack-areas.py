"""python tools/pack-areas.py asustusyksus_shp.zip knr.json (pyshp, shapely 2).
Maa- ja Ruumiamet, EPSG:3301
https://s3.pilw.io/rp-kemit-kataster/EHAK/asustusyksus_shp.zip
https://gsavalik.envir.ee/geoserver/knr/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=knr:knr_mitteametlik_ala&outputFormat=application/json&srsName=EPSG:3301
"""
import gzip
import json
import sys
import shapefile
from shapely.geometry import shape

areas = []
def add(labels, geometry, tolerance):
    geom = shape(geometry).simplify(tolerance)
    for poly in geom.geoms if geom.geom_type == "MultiPolygon" else [geom]:
        if poly.area < 20:
            continue
        rings = [[round(n) for p in ring.coords for n in p[:2]]
                 for ring in [poly.exterior, *poly.interiors]]
        areas.append([labels, rings])

with shapefile.Reader(sys.argv[1], encoding='cp1257') as reader:
    for feature in reader.iterShapeRecords():
        r = feature.record
        district = r.TYYP == '6'
        town = (r.ONIMI if district else r.ANIMI).removesuffix(' linn')
        labels = [r.MNIMI, town]
        if district:
            labels.append(r.ANIMI)
        add(labels, feature.shape, 3 if r.TYYP != '8' else 10)

with open(sys.argv[2], encoding='utf8') as src:
    data = json.load(src)
    if len(data['features']) != data['totalFeatures']:
        raise ValueError('Incomplete KNR layer')
    for f in data['features']:
        p = f['properties']
        kind = p['nimeobjekt_liik']
        if p['olek'] != 'kehtiv' or kind not in ('mitteametlik asum', 'mitteametlik linnaosa'):
            continue
        name = p['mitteametlik_esinimi'] or p['ametlik_nimi']
        labels = ['', '', name] if kind.endswith('linnaosa') else ['', '', '', name]
        add(labels, f['geometry'], 2)

if len(areas) < 4700:
    raise ValueError('Incomplete area data')
with gzip.open('server/areas.json.gz','wt',encoding='utf8') as out:
    json.dump(areas, out, ensure_ascii=False, separators=(',', ':'))
print(len(areas), 'areas')
