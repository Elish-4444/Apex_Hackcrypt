from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import copy
import logging

logger = logging.getLogger(__name__)

# Canonical Nashik Event Accommodation Inventory Seed
# Covers Hotels, Dharamshalas, Pilgrim Ashrams, and Tent Cities
INITIAL_LODGING_FACILITIES: List[Dict[str, Any]] = [
    # Sector 1: Panchavati / Ramkund (Sacred Basin - High Demand / Zero Slack Target)
    {
        "id": "ACC-PANCH-001",
        "name": "Kalaram Bhakt Niwas Dharamshala",
        "type": "dharamshala",
        "sectorId": "zone-panchavati",
        "sectorName": "Panchavati Temple Cluster",
        "latitude": 20.0065,
        "longitude": 73.7932,
        "totalCapacityBeds": 850,
        "occupiedBeds": 830,
        "basePriceInr": 150,
        "currentPriceInr": 150,
        "surgePriceCapInr": 200,
        "amenities": ["community_hall", "drinking_water", "luggage_cloakroom", "first_aid"],
        "contactPhone": "+91-253-2511201"
    },
    {
        "id": "ACC-PANCH-002",
        "name": "Shri Ramkund Pilgrim Ashram",
        "type": "ashram",
        "sectorId": "zone-ramkund",
        "sectorName": "Ramkund Sacred Ghats",
        "latitude": 20.0078,
        "longitude": 73.7915,
        "totalCapacityBeds": 1200,
        "occupiedBeds": 1180,
        "basePriceInr": 100,
        "currentPriceInr": 100,
        "surgePriceCapInr": 150,
        "amenities": ["langar_prasad", "drinking_water", "security"],
        "contactPhone": "+91-253-2511202"
    },
    {
        "id": "ACC-PANCH-003",
        "name": "Hotel Panchavati Yatri",
        "type": "hotel",
        "sectorId": "zone-panchavati",
        "sectorName": "Panchavati",
        "latitude": 20.0042,
        "longitude": 73.7928,
        "totalCapacityBeds": 240,
        "occupiedBeds": 235,
        "basePriceInr": 1800,
        "currentPriceInr": 2400,
        "surgePriceCapInr": 2500,
        "amenities": ["attached_bath", "generator_backup", "ac", "restaurant"],
        "contactPhone": "+91-253-2512222"
    },

    # Sector 2: Tapovan / Kapila Sangam (Designated Overflow Relief Sector)
    {
        "id": "ACC-TAPO-001",
        "name": "Tapovan Mega Pilgrim Tent City A",
        "type": "tent_city",
        "sectorId": "zone-tapovan",
        "sectorName": "Tapovan Overflow Grounds",
        "latitude": 19.9982,
        "longitude": 73.8055,
        "totalCapacityBeds": 15000,
        "occupiedBeds": 4200,
        "basePriceInr": 0,
        "currentPriceInr": 0,
        "surgePriceCapInr": 0,
        "amenities": ["medical_post", "sanitation_blocks", "drinking_water", "charging_stations", "bus_shuttle_feeder"],
        "contactPhone": "+91-253-2513301"
    },
    {
        "id": "ACC-TAPO-002",
        "name": "Kapila Sangam Sadhu Gram Complex",
        "type": "ashram",
        "sectorId": "zone-tapovan",
        "sectorName": "Kapila Sangam Sector",
        "latitude": 19.9960,
        "longitude": 73.8080,
        "totalCapacityBeds": 8000,
        "occupiedBeds": 2900,
        "basePriceInr": 50,
        "currentPriceInr": 50,
        "surgePriceCapInr": 100,
        "amenities": ["annakshetra", "bath_cubicles", "ambulance_point"],
        "contactPhone": "+91-253-2513302"
    },

    # Sector 3: CBS / Old City Commercial District
    {
        "id": "ACC-CBS-001",
        "name": "Hotel Grand Panchavati Heritage",
        "type": "hotel",
        "sectorId": "zone-cbs",
        "sectorName": "Central Bus Stand / Old City",
        "latitude": 19.9972,
        "longitude": 73.7845,
        "totalCapacityBeds": 350,
        "occupiedBeds": 320,
        "basePriceInr": 2800,
        "currentPriceInr": 3500,
        "surgePriceCapInr": 3800,
        "amenities": ["ac", "wifi", "elevator", "transit_shuttle"],
        "contactPhone": "+91-253-2570010"
    },
    {
        "id": "ACC-CBS-002",
        "name": "Jain Shwetambar Dharamshala Old City",
        "type": "dharamshala",
        "sectorId": "zone-cbs",
        "sectorName": "Old City",
        "latitude": 19.9950,
        "longitude": 73.7820,
        "totalCapacityBeds": 600,
        "occupiedBeds": 510,
        "basePriceInr": 200,
        "currentPriceInr": 200,
        "surgePriceCapInr": 300,
        "amenities": ["bhojanalaya", "drinking_water", "security"],
        "contactPhone": "+91-253-2570020"
    },

    # Sector 4: Nashik Road Railway Terminal (Inflow Intercept Hub)
    {
        "id": "ACC-NSKRD-001",
        "name": "Railway Yatri Niwas Terminal Complex",
        "type": "dharamshala",
        "sectorId": "zone-nashik-road",
        "sectorName": "Nashik Road Station Hub",
        "latitude": 19.9542,
        "longitude": 73.8430,
        "totalCapacityBeds": 3500,
        "occupiedBeds": 1850,
        "basePriceInr": 150,
        "currentPriceInr": 150,
        "surgePriceCapInr": 200,
        "amenities": ["transit_direct_bus", "cloakroom", "food_stalls", "ticket_assistance"],
        "contactPhone": "+91-253-2461111"
    },
    {
        "id": "ACC-NSKRD-002",
        "name": "Hotel Express Inn Gateway",
        "type": "hotel",
        "sectorId": "zone-nashik-road",
        "sectorName": "Nashik Road Corridor",
        "latitude": 19.9580,
        "longitude": 73.8400,
        "totalCapacityBeds": 400,
        "occupiedBeds": 310,
        "basePriceInr": 4200,
        "currentPriceInr": 5000,
        "surgePriceCapInr": 5500,
        "amenities": ["luxury_ac", "conference_hall", "parking", "restaurant"],
        "contactPhone": "+91-253-2462222"
    },

    # Sector 5: Trimbakeshwar Corridor (Western Pilgrim Pathway)
    {
        "id": "ACC-TRIMB-001",
        "name": "Trimbakeshwar Devasthan Bhakt Niwas",
        "type": "dharamshala",
        "sectorId": "zone-trimbak",
        "sectorName": "Trimbak Pilgrim Highway",
        "latitude": 19.9320,
        "longitude": 73.5310,
        "totalCapacityBeds": 2200,
        "occupiedBeds": 1980,
        "basePriceInr": 200,
        "currentPriceInr": 200,
        "surgePriceCapInr": 250,
        "amenities": ["prasad_alaya", "cloakroom", "information_desk"],
        "contactPhone": "+91-253-294001"
    }
]


class AccommodationConnector:
    """
    Accommodation and Lodging Inventory Connector for Vantage (FR-DAT-01, FR-HOS-01).
    Ingests live lodging supply across Hotels, Dharamshalas, Ashrams, and Tent Cities.
    Tracks total beds, occupancy rates, available slack, and flags surge pricing gouging.
    """

    def __init__(self):
        self._inventory: List[Dict[str, Any]] = copy.deepcopy(INITIAL_LODGING_FACILITIES)

    def fetch_records(self, sector_id: Optional[str] = None) -> List[Dict[str, Any]]:
        """Returns normalized accommodation inventory records with computed metrics."""
        now_iso = datetime.now(timezone.utc).isoformat()
        records = []

        for item in self._inventory:
            if sector_id and item["sectorId"] != sector_id:
                continue

            total = max(1, item["totalCapacityBeds"])
            occ = item["occupiedBeds"]
            slack = max(0, total - occ)
            occ_rate = round((occ / total) * 100.0, 1)

            # Price gouging detection: price exceeds surge cap
            gouging = item["currentPriceInr"] > item["surgePriceCapInr"] and item["surgePriceCapInr"] > 0

            records.append({
                "propertyId": item["id"],
                "name": item["name"],
                "propertyType": item["type"],
                "sectorId": item["sectorId"],
                "sectorName": item["sectorName"],
                "latitude": item["latitude"],
                "longitude": item["longitude"],
                "totalCapacityBeds": total,
                "occupiedBeds": occ,
                "availableSlackBeds": slack,
                "occupancyPercent": occ_rate,
                "basePriceInr": item["basePriceInr"],
                "currentPriceInr": item["currentPriceInr"],
                "surgePriceCapInr": item["surgePriceCapInr"],
                "priceGougingFlagged": gouging,
                "amenities": item["amenities"],
                "contactPhone": item["contactPhone"],
                "provenance": "seeded_accommodation_inventory",
                "sourceType": "simulated",
                "observedAt": now_iso
            })

        return records

    def get_sector_summary(self) -> List[Dict[str, Any]]:
        """Aggregates capacity and slack per operational sector."""
        records = self.fetch_records()
        sectors: Dict[str, Dict[str, Any]] = {}

        for r in records:
            sid = r["sectorId"]
            if sid not in sectors:
                sectors[sid] = {
                    "sectorId": sid,
                    "sectorName": r["sectorName"],
                    "facilityCount": 0,
                    "totalBeds": 0,
                    "occupiedBeds": 0,
                    "availableSlackBeds": 0,
                    "avgOccupancyPercent": 0.0,
                    "criticalSaturation": False
                }

            s = sectors[sid]
            s["facilityCount"] += 1
            s["totalBeds"] += r["totalCapacityBeds"]
            s["occupiedBeds"] += r["occupiedBeds"]
            s["availableSlackBeds"] += r["availableSlackBeds"]

        summary = []
        for s in sectors.values():
            tot = max(1, s["totalBeds"])
            occ_rate = round((s["occupiedBeds"] / tot) * 100.0, 1)
            s["avgOccupancyPercent"] = occ_rate
            s["criticalSaturation"] = occ_rate >= 90.0
            summary.append(s)

        return sorted(summary, key=lambda x: x["avgOccupancyPercent"], reverse=True)

    def update_occupancy(self, property_id: str, delta_beds: int) -> Optional[Dict[str, Any]]:
        """Updates occupancy dynamically (simulating bookings or allocations)."""
        for item in self._inventory:
            if item["id"] == property_id:
                new_occ = max(0, min(item["totalCapacityBeds"], item["occupiedBeds"] + delta_beds))
                item["occupiedBeds"] = new_occ
                return item
        return None
