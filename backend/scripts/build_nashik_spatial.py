import json
import re
from pathlib import Path

def clean_js_to_json(js_code: str) -> str:
    # Remove single line comments
    js_code = re.sub(r"//.*$", "", js_code, flags=re.MULTILINE)
    # Quote unquoted property keys: { key: or , key: -> { "key": or , "key":
    js_code = re.sub(r'([{,]\s*)([a-zA-Z0-9_]+)\s*:', r'\1"\2":', js_code)
    # Remove trailing commas
    js_code = re.sub(r",\s*([\]}])", r"\1", js_code)
    return js_code

def extract_js_object(content: str, var_name: str):
    idx = content.find("export const " + var_name)
    if idx == -1:
        return None
    start = content.find("{", idx)
    stack = 0
    in_str = False
    escape = False
    for i in range(start, len(content)):
        c = content[i]
        if escape:
            escape = False
            continue
        if c == "\\":
            escape = True
            continue
        if c == '"':
            in_str = not in_str
            continue
        if not in_str:
            if c == "{":
                stack += 1
            elif c == "}":
                stack -= 1
                if stack == 0:
                    raw_json = content[start : i + 1]
                    cleaned = clean_js_to_json(raw_json)
                    return json.loads(cleaned)
    return None

def extract_js_array(content: str, var_name: str):
    idx = content.find("export const " + var_name)
    if idx == -1:
        return None
    eq_idx = content.find("=", idx)
    if eq_idx == -1:
        return None
    start = content.find("[", eq_idx)
    stack = 0
    in_str = False
    escape = False
    for i in range(start, len(content)):
        c = content[i]
        if escape:
            escape = False
            continue
        if c == "\\":
            escape = True
            continue
        if c == '"':
            in_str = not in_str
            continue
        if not in_str:
            if c == "[":
                stack += 1
            elif c == "]":
                stack -= 1
                if stack == 0:
                    raw_json = content[start : i + 1]
                    cleaned = clean_js_to_json(raw_json)
                    return json.loads(cleaned)
    return None

def main():
    root = Path(__file__).resolve().parent.parent
    frontend_geo = root.parent / "frontend" / "src" / "mock" / "geo"
    
    # 1. Facilities
    fac_text = (frontend_geo / "facilities.geojson.ts").read_text(encoding="utf-8")
    public_cameras = extract_js_object(fac_text, "publicCamerasGeoJson")
    accommodations = extract_js_object(fac_text, "accommodationGeoJson")
    hospitals = extract_js_object(fac_text, "hospitalsGeoJson")
    resources = extract_js_object(fac_text, "resourcesGeoJson")

    # 2. Clusters & Heatpoints
    clust_text = (frontend_geo / "crowd-clusters.geojson.ts").read_text(encoding="utf-8")
    crowd_clusters = extract_js_object(clust_text, "crowdClustersGeoJson")
    crowd_heatpoints = extract_js_array(clust_text, "crowdHeatPointsData")

    # 3. OSRM Routes
    osrm_data = json.loads((root / "data" / "osrm-routes.json").read_text(encoding="utf-8"))
    
    # Build trafficRoutes GeoJson
    traffic_routes = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "id": "route-road-12",
                "geometry": {
                    "type": "LineString",
                    "coordinates": osrm_data.get("route12", []),
                },
                "properties": {
                    "id": "route-road-12",
                    "roadName": "Route 12 (Panchavati Karanja → Ramkund)",
                    "segmentDescription": "High-density pedestrian corridor along Panchavati road into sacred ghats",
                    "congestionLevel": "severe",
                    "congestionPercent": 86,
                    "capacityVehiclesPerHour": 1800,
                    "currentFlowVehiclesPerHour": 280,
                    "delayedBusesCount": 17,
                    "emergencyCorridorStatus": "at_risk",
                    "isPrimaryProcessionRoute": True,
                },
            },
            {
                "type": "Feature",
                "id": "route-old-bridge-split",
                "geometry": {
                    "type": "LineString",
                    "coordinates": osrm_data.get("oldBridgeSplit", []),
                },
                "properties": {
                    "id": "route-old-bridge-split",
                    "roadName": "Ahilyabai Holkar Bridge (Split Pedestrian Route)",
                    "segmentDescription": "Designated secondary pedestrian bridge over Godavari diverting crowd pressure",
                    "congestionLevel": "moderate",
                    "congestionPercent": 48,
                    "capacityVehiclesPerHour": 0,
                    "currentFlowVehiclesPerHour": 0,
                    "delayedBusesCount": 0,
                    "emergencyCorridorStatus": "open",
                    "isPedestrianOnly": True,
                },
            },
            {
                "type": "Feature",
                "id": "route-emergency-corridor",
                "geometry": {
                    "type": "LineString",
                    "coordinates": osrm_data.get("greenCorridor", []),
                },
                "properties": {
                    "id": "route-emergency-corridor",
                    "roadName": "Designated Green Corridor (District Civil Hospital → Ramkund)",
                    "segmentDescription": "Dedicated ambulance corridor connecting Civil Hospital via Tilak Wadi Road to Ramkund",
                    "congestionLevel": "free",
                    "congestionPercent": 15,
                    "capacityVehiclesPerHour": 1400,
                    "currentFlowVehiclesPerHour": 180,
                    "delayedBusesCount": 0,
                    "emergencyCorridorStatus": "open",
                },
            },
            {
                "type": "Feature",
                "id": "route-gangapur-arterial",
                "geometry": {
                    "type": "LineString",
                    "coordinates": osrm_data.get("gangapurRadial", []),
                },
                "properties": {
                    "id": "route-gangapur-arterial",
                    "roadName": "Gangapur Radial Arterial (Hotel Hub → Ramkund)",
                    "segmentDescription": "Connecting Taj Gateway / Radisson hotel belt to the pilgrimage basin",
                    "congestionLevel": "free",
                    "congestionPercent": 22,
                    "capacityVehiclesPerHour": 3200,
                    "currentFlowVehiclesPerHour": 1100,
                    "delayedBusesCount": 0,
                    "emergencyCorridorStatus": "open",
                    "isDivertedRoute": True,
                },
            },
            {
                "type": "Feature",
                "id": "route-station-express-spine",
                "geometry": {
                    "type": "LineString",
                    "coordinates": osrm_data.get("stationSpine", []),
                },
                "properties": {
                    "id": "route-station-express-spine",
                    "roadName": "Nashik Road Station – Panchavati Transit Spine",
                    "segmentDescription": "Primary high-capacity arterial connecting the railway terminal to the Simhastha core precinct",
                    "congestionLevel": "moderate",
                    "congestionPercent": 54,
                    "capacityVehiclesPerHour": 2400,
                    "currentFlowVehiclesPerHour": 1300,
                    "delayedBusesCount": 4,
                    "emergencyCorridorStatus": "open",
                },
            },
        ],
    }

    geo_dir = root / "data" / "geo"
    geo_dir.mkdir(parents=True, exist_ok=True)

    master_model = {
        "crowdClusters": crowd_clusters,
        "crowdHeatPoints": crowd_heatpoints,
        "trafficRoutes": traffic_routes,
        "publicCameras": public_cameras,
        "accommodations": accommodations,
        "hospitals": hospitals,
        "resources": resources,
    }

    out_file = geo_dir / "nashik_spatial.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(master_model, f, indent=2)

    print(f"Successfully generated Nashik Spatial Baseline at: {out_file}")
    for key, val in master_model.items():
        if isinstance(val, dict) and "features" in val:
            print(f"  - {key}: {len(val['features'])} features")
        elif isinstance(val, list):
            print(f"  - {key}: {len(val)} points")

if __name__ == "__main__":
    main()
