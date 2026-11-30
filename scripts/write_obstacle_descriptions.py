#!/usr/bin/env python3
"""Write the per-language descriptions from data/obstacle-descriptions.json into the obstacle layer.

German goes into the field Description, the other languages into desc_fr, desc_it and desc_en
(text fields, length 256; add them on the item page: Daten -> Felder -> Feld hinzufügen).

Usage:
    python3 scripts/write_obstacle_descriptions.py            # dry run: show what would change
    python3 scripts/write_obstacle_descriptions.py --apply    # write via applyEdits

Works anonymously if the layer allows public data editing; otherwise pass --token.
Only the standard library is used.
"""
import argparse
import json
import pathlib
import urllib.parse
import urllib.request

DEFAULT_LAYER = "https://services4.arcgis.com/9hSTcaT2vUglUGs4/arcgis/rest/services/MigrationRoutes/FeatureServer/0"
FIELDS = {"de": "Description", "fr": "desc_fr", "it": "desc_it", "en": "desc_en"}
DATA_FILE = pathlib.Path(__file__).resolve().parent.parent / "data" / "obstacle-descriptions.json"
BATCH_SIZE = 50


def request(url, params=None, token=None):
    params = dict(params or {}, f="json")
    if token:
        params["token"] = token
    body = urllib.parse.urlencode(params).encode()
    with urllib.request.urlopen(urllib.request.Request(url, data=body), timeout=60) as response:
        result = json.load(response)
    if "error" in result:
        raise SystemExit(f"Request to {url} failed: {result['error']}")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--layer", default=DEFAULT_LAYER, help="URL of the obstacle feature layer")
    parser.add_argument("--token", help="ArcGIS token, if the layer is not publicly editable")
    parser.add_argument("--apply", action="store_true", help="write the changes (default: dry run)")
    args = parser.parse_args()

    features = json.loads(DATA_FILE.read_text(encoding="utf-8"))["features"]
    layer = request(args.layer, token=args.token)
    fields = {field["name"]: field for field in layer["fields"]}
    missing = [name for name in FIELDS.values() if name not in fields]
    if missing:
        raise SystemExit("Missing fields in the layer: " + ", ".join(missing) + ". Add them first (type String).")
    for lang, name in FIELDS.items():
        longest = max(len(entry[lang]) for entry in features.values())
        if fields[name].get("length") and longest > fields[name]["length"]:
            raise SystemExit(f"Field {name} is too short ({fields[name]['length']}) for texts of {longest} characters.")

    current = request(f"{args.layer}/query", {
        "where": "1=1", "returnGeometry": "false",
        "outFields": "OBJECTID,Name," + ",".join(FIELDS.values())
    }, args.token)["features"]
    existing = {row["attributes"]["OBJECTID"]: row["attributes"] for row in current}

    updates = []
    for oid, entry in features.items():
        oid = int(oid)
        if oid not in existing:
            print(f"! OBJECTID {oid} ({entry['name']}) is not in the layer - skipped")
            continue
        wanted = {name: entry[lang] for lang, name in FIELDS.items()}
        changed = {key: value for key, value in wanted.items() if existing[oid].get(key) != value}
        if changed:
            updates.append({"attributes": {"OBJECTID": oid, **changed}})
            print(f"~ {oid} {entry['name']}: {', '.join(sorted(changed))}")
    unknown = sorted(set(existing) - {int(oid) for oid in features})
    if unknown:
        print(f"! Features without texts in {DATA_FILE.name}: {unknown}")

    print(f"{len(updates)} of {len(features)} features need an update.")
    if not args.apply or not updates:
        if updates:
            print("Dry run - nothing written. Use --apply to write.")
        return
    failed = 0
    for start in range(0, len(updates), BATCH_SIZE):
        batch = updates[start:start + BATCH_SIZE]
        result = request(f"{args.layer}/applyEdits", {"updates": json.dumps(batch)}, args.token)
        for item in result.get("updateResults", []):
            if not item.get("success"):
                failed += 1
                print(f"! Update of OBJECTID {item.get('objectId')} failed: {item.get('error')}")
    print(f"Written: {len(updates) - failed}, failed: {failed}.")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
