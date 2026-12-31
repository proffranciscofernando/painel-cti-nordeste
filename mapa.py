"""Draw the nine Northeast states as SVG paths, from the official IBGE mesh.

Writes docs/mapa.json: {"largura", "altura", "estados": {UF: {"d", "x", "y"}}}.
(x, y) is where the label goes: the centroid of the largest polygon of the state.
"""
import gzip
import json
import math
import urllib.request
from pathlib import Path

URL = ("https://servicodados.ibge.gov.br/api/v3/malhas/regioes/2"
       "?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF")
CODES = {"21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB",
         "26": "PE", "27": "AL", "28": "SE", "29": "BA"}
WIDTH = 440


def centroid(ring):
    """Signed area and centroid of a closed ring (shoelace formula)."""
    area = cx = cy = 0
    for (x0, y0), (x1, y1) in zip(ring, ring[1:]):
        cross = x0 * y1 - x1 * y0
        area += cross / 2
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    return area, cx / (6 * area), cy / (6 * area)


def draw(geojson, width=WIDTH):
    shapes = {}
    for f in geojson["features"]:
        g = f["geometry"]
        polygons = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        shapes[CODES[f["properties"]["codarea"]]] = [r for p in polygons for r in p]
    points = [pt for rings in shapes.values() for r in rings for pt in r]
    west, east = min(p[0] for p in points), max(p[0] for p in points)
    south, north = min(p[1] for p in points), max(p[1] for p in points)
    # Equirectangular projection: a degree of longitude shrinks with latitude.
    shrink = math.cos(math.radians((south + north) / 2))
    scale = width / ((east - west) * shrink)
    out = {}
    for uf, rings in shapes.items():
        rings = [[((x - west) * shrink * scale, (north - y) * scale) for x, y in r] for r in rings]
        _, cx, cy = max((centroid(r) for r in rings), key=lambda c: abs(c[0]))
        out[uf] = {"d": "".join("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in r[:-1]) + "Z" for r in rings),
                   "x": round(cx, 1), "y": round(cy, 1)}
    return {"largura": width, "altura": round((north - south) * scale, 1), "estados": out}


def main():
    with urllib.request.urlopen(URL, timeout=60) as r:
        raw = r.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    result = draw(json.loads(raw))
    if set(result["estados"]) != set(CODES.values()):
        raise ValueError("IBGE mesh does not have the nine states")
    path = Path(__file__).parent / "docs" / "mapa.json"
    path.write_text(json.dumps(result), encoding="utf-8")
    print(path.name, path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
