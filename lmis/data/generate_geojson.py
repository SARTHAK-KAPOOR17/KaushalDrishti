"""Generate a simplified GeoJSON FeatureCollection for pilot districts.

Creates approximate hexagonal boundary polygons centered on each district's
latitude/longitude from ``districts.csv`` so choropleth and map drill-downs
have valid, lightweight polygon geometry without external shapefile dependencies.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parent
DISTRICTS_CSV = DATA_DIR / "districts.csv"
DISTRICTS_GEOJSON = DATA_DIR / "districts.geojson"

# Approximate hex radius in degrees per state based on average district spacing.
STATE_RADIUS_DEG: dict[str, float] = {
    "PB": 0.19,
    "MH": 0.34,
    "TN": 0.21,
}


def make_hexagon(lat: float, lng: float, radius_deg: float) -> list[list[float]]:
    """Return a closed 6-vertex GeoJSON ring ([lng, lat]) around (lat, lng)."""
    cos_lat = max(math.cos(math.radians(lat)), 0.35)
    ring: list[list[float]] = []
    for i in range(6):
        angle = math.radians(60 * i + 30)
        d_lat = radius_deg * math.sin(angle)
        d_lng = (radius_deg / cos_lat) * math.cos(angle)
        ring.append([round(lng + d_lng, 4), round(lat + d_lat, 4)])
    ring.append(ring[0])
    return ring


def build_geojson() -> dict:
    """Build the simplified GeoJSON FeatureCollection from districts.csv."""
    df = pd.read_csv(DISTRICTS_CSV)
    features = []

    for row in df.itertuples(index=False):
        radius = STATE_RADIUS_DEG.get(str(row.state_code), 0.22)
        ring = make_hexagon(float(row.lat), float(row.lng), radius)
        features.append(
            {
                "type": "Feature",
                "id": str(row.district_code),
                "properties": {
                    "state": str(row.state),
                    "state_code": str(row.state_code),
                    "district_code": str(row.district_code),
                    "name": str(row.name),
                    "lat": float(row.lat),
                    "lng": float(row.lng),
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [ring],
                },
            }
        )

    return {
        "type": "FeatureCollection",
        "name": "kaushaldrishti_pilot_districts",
        "features": features,
    }


def main() -> None:
    geojson = build_geojson()
    DISTRICTS_GEOJSON.write_text(json.dumps(geojson, indent=2), encoding="utf-8")
    print(f"Wrote {len(geojson['features'])} district features to {DISTRICTS_GEOJSON}")


if __name__ == "__main__":
    main()
