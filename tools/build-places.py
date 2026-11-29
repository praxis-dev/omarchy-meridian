#!/usr/bin/env python3
"""Builds places.json, the city list the search reads, from GeoNames.

    curl -LO https://download.geonames.org/export/dump/cities15000.zip && unzip cities15000.zip
    curl -LO https://download.geonames.org/export/dump/admin1CodesASCII.txt
    tools/build-places.py cities15000.txt admin1CodesASCII.txt > places.json

Output: { zones: [id], regions: [text], cities: [[name, ascii or 0, zone,
lat, lon, region]] }, largest city first; zone and region are indexes.
GeoNames data is CC BY 4.0, https://www.geonames.org/.
"""
import json
import sys


def main(cities_path, admin_path):
    admin = {}
    with open(admin_path, encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 2:
                admin[parts[0]] = parts[1]

    rows = []
    with open(cities_path, encoding="utf-8") as f:
        for line in f:
            p = line.rstrip("\n").split("\t")
            if len(p) < 18 or "/" not in p[17]:
                continue
            name, ascii_name, country = p[1].strip(), p[2].strip(), p[8]
            if not name:
                continue
            state = admin.get(country + "." + p[10], "")
            region = ", ".join(x for x in (state if state != name else "", country) if x)
            rows.append((int(p[14] or 0), name, ascii_name, p[17], float(p[4]), float(p[5]), region))

    rows.sort(key=lambda r: (-r[0], r[1]))
    zones, regions, cities = {}, {}, []
    for _, name, ascii_name, zone, lat, lon, region in rows:
        z = zones.setdefault(zone, len(zones))
        r = regions.setdefault(region, len(regions))
        plain = ascii_name if ascii_name and ascii_name.lower() != name.lower() else 0
        cities.append([name, plain, z, round(lat, 2), round(lon, 2), r])

    json.dump({"zones": list(zones), "regions": list(regions), "cities": cities},
              sys.stdout, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
