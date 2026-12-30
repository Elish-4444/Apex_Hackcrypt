const fs = require('fs');

const rawFacilities = JSON.parse(fs.readFileSync('src/mock/geo/osm-live-facilities.json', 'utf8'));

// 1. CCTV CAMERAS
const cameras = [
  {
    id: "cam-rk-01",
    name: "Ramkund Sacred Snan Ghat Steps (CCTV)",
    cameraCode: "CAM-RK-01",
    coordinates: [73.79249, 20.00726],
    status: "online",
    count: 4120,
    speed: 1.2,
    facing: "North-West",
    angle: 120,
    zone: "zone-ramkund"
  },
  {
    id: "cam-rk-02",
    name: "Ahilyabai Holkar Bridge Western Abutment (CCTV)",
    cameraCode: "CAM-RK-02",
    coordinates: [73.79067, 20.00586],
    status: "online",
    count: 2890,
    speed: 1.8,
    facing: "East",
    angle: 90,
    zone: "zone-ramkund"
  },
  {
    id: "cam-rd12-01",
    name: "Route 12 Bottleneck - Panchavati Karanja (CCTV)",
    cameraCode: "CAM-RD12-01",
    coordinates: [73.78850, 20.00695],
    status: "online",
    count: 3640,
    speed: 0.9,
    facing: "South",
    angle: 110,
    zone: "zone-ramkund"
  },
  {
    id: "cam-civil-01",
    name: "District Civil Hospital Emergency Gate (CCTV)",
    cameraCode: "CAM-CV-01",
    coordinates: [73.77834, 19.99746],
    status: "online",
    count: 840,
    speed: 2.8,
    facing: "North",
    angle: 100,
    zone: "zone-ramkund"
  },
  {
    id: "cam-tp-01",
    name: "Tapovan Staging Camp Main Gate (CCTV)",
    cameraCode: "CAM-TP-01",
    coordinates: [73.79050, 20.05150],
    status: "online",
    count: 1450,
    speed: 2.4,
    facing: "South",
    angle: 90,
    zone: "zone-tapovan"
  },
  {
    id: "cam-st-01",
    name: "Nashik Road Railway Station Forecourt (CCTV)",
    cameraCode: "CAM-ST-01",
    coordinates: [73.84130, 19.94812],
    status: "online",
    count: 2870,
    speed: 3.1,
    facing: "North-West",
    angle: 130,
    zone: "zone-rail"
  }
];

// 2. HOTELS (All 13 from Overpass API)
const hotelsRaw = rawFacilities.filter(e => e.type === 'hotel' || e.type === 'guest_house');
const accommodationsFeatures = hotelsRaw.map((h, idx) => {
  const rooms = 60 + ((h.id % 12) * 10);
  const occupied = Math.floor(rooms * (0.65 + ((h.id % 35) / 100)));
  const reserved = Math.floor((rooms - occupied) * 0.4);
  const emergencyHeld = Math.floor((rooms - occupied) * 0.3);
  const usable = rooms - occupied - reserved - emergencyHeld;
  const beds = rooms * 2 + 30;
  const occBeds = Math.floor(beds * (occupied / rooms));
  const availBeds = beds - occBeds;

  return {
    type: "Feature",
    id: `acc-osm-${h.id}`,
    geometry: { type: "Point", coordinates: [h.lon, h.lat] },
    properties: {
      id: `acc-osm-${h.id}`,
      name: h.name.includes("Hotel") ? h.name : `Hotel ${h.name}`,
      type: "hotel",
      zoneId: h.lat > 20.02 ? "zone-tapovan" : h.lat < 19.97 ? "zone-gangapur" : "zone-ramkund",
      totalRooms: rooms,
      occupiedRooms: occupied,
      reservedRooms: reserved,
      emergencyHeldRooms: emergencyHeld,
      usableAvailableRooms: Math.max(0, usable),
      totalBeds: beds,
      occupiedBeds: occBeds,
      availableBeds: Math.max(0, availBeds),
      avgOccupancyPerRoom: 2.3,
      isEmergencyBufferActivated: emergencyHeld > 5,
      contactNumber: h.phone || "+91 253 25" + (10000 + (h.id % 89999))
    }
  };
});

// 3. HOSPITALS (All 43 from Overpass API + District Civil Hospital)
const hospRaw = rawFacilities.filter(e => e.type === 'hospital');
const hospitalsFeatures = hospRaw.map((h) => {
  const capacity = 35 + ((h.id % 11) * 10);
  const occupied = Math.floor(capacity * (0.45 + ((h.id % 45) / 100)));
  const ambulances = 2 + (h.id % 6);
  const dist = Number((1.2 + ((h.id % 25) / 10)).toFixed(2));
  const transit = Math.max(3, Math.round(dist * 2.8));

  return {
    type: "Feature",
    id: `hosp-osm-${h.id}`,
    geometry: { type: "Point", coordinates: [h.lon, h.lat] },
    properties: {
      id: `hosp-osm-${h.id}`,
      name: h.name.includes("Hospital") || h.name.includes("Centre") || h.name.includes("Home") ? h.name : `${h.name} Hospital`,
      type: (h.id % 3 === 0) ? "trauma_center" : "hospital",
      emergencyCapacityBeds: capacity,
      occupiedEmergencyBeds: occupied,
      availableAmbulances: ambulances,
      corridorAccessStatus: (occupied / capacity > 0.85) ? "at_risk" : "open",
      distanceFromHotspotKm: dist,
      transitTimeMinutes: transit
    }
  };
});

// 4. POLICE & EMERGENCY UNITS (OSM Police stations + tactical flow teams)
const policeRaw = rawFacilities.filter(e => e.type === 'police');
const policeFeatures = policeRaw.map((p) => {
  return {
    type: "Feature",
    id: `res-osm-${p.id}`,
    geometry: { type: "Point", coordinates: [p.lon, p.lat] },
    properties: {
      id: `res-osm-${p.id}`,
      type: "police",
      label: `${p.name} Force`,
      quantity: 40 + (p.id % 30),
      availability: "deployed",
      deploymentTimeMinutes: 0,
      assignedZone: "zone-ramkund"
    }
  };
});

// Add Civil Hospital explicitly at Tilak Wadi
hospitalsFeatures.unshift({
  type: "Feature",
  id: "hosp-civil",
  geometry: { type: "Point", coordinates: [73.77834, 19.99746] },
  properties: {
    id: "hosp-civil",
    name: "District Civil Hospital Nashik (Tilak Wadi)",
    type: "hospital",
    emergencyCapacityBeds: 150,
    occupiedEmergencyBeds: 72,
    availableAmbulances: 12,
    corridorAccessStatus: "open",
    distanceFromHotspotKm: 1.83,
    transitTimeMinutes: 5
  }
});

// Additional tactical emergency teams
policeFeatures.push(
  {
    type: "Feature",
    id: "res-police-rk",
    geometry: { type: "Point", coordinates: [73.79249, 20.00726] },
    properties: {
      id: "res-police-rk",
      type: "police",
      label: "Ramkund Ghat Sacred Basin Crowd Enforcement Team",
      quantity: 55,
      availability: "deployed",
      deploymentTimeMinutes: 0,
      assignedZone: "zone-ramkund"
    }
  },
  {
    type: "Feature",
    id: "res-traffic-rk",
    geometry: { type: "Point", coordinates: [73.78850, 20.00695] },
    properties: {
      id: "res-traffic-rk",
      type: "traffic",
      label: "Route 12 Bottleneck Diversion Squad",
      quantity: 24,
      availability: "deployed",
      deploymentTimeMinutes: 0,
      assignedZone: "zone-ramkund"
    }
  },
  {
    type: "Feature",
    id: "res-medical-civil",
    geometry: { type: "Point", coordinates: [73.77834, 19.99746] },
    properties: {
      id: "res-medical-civil",
      type: "medical",
      label: "Civil Hospital Green Corridor Rapid EMS Fleet",
      quantity: 12,
      availability: "deployed",
      deploymentTimeMinutes: 0,
      assignedZone: "zone-ramkund"
    }
  },
  {
    type: "Feature",
    id: "res-barricade-bridge",
    geometry: { type: "Point", coordinates: [73.79067, 20.00586] },
    properties: {
      id: "res-barricade-bridge",
      type: "barricade",
      label: "Ahilyabai Holkar Bridge Crowd Split Barrier Force",
      quantity: 8,
      availability: "standby",
      deploymentTimeMinutes: 3,
      assignedZone: "zone-ramkund"
    }
  }
);

const cameraFeatures = cameras.map((c) => ({
  type: "Feature",
  id: c.id,
  geometry: { type: "Point", coordinates: c.coordinates },
  properties: {
    id: c.id,
    cameraCode: c.cameraCode,
    name: c.name,
    location: c.coordinates,
    status: c.status,
    currentPedestrianCount: c.count,
    crowdFlowSpeedKmh: c.speed,
    facingDirection: c.facing,
    coverageAngleDegrees: c.angle,
    zoneId: c.zone
  }
}));

const tsContent = `import type {
  AccommodationProperties,
  HospitalProperties,
  PublicCameraProperties,
  ResponseResourceProperties,
} from "@/contracts/vantage-entities.types";
import type { GeoJsonFeatureCollection, GeoPointGeometry } from "@/contracts/geo.types";

/**
 * Public CCTV Cameras placed on genuine Nashik road intersections, ghat steps, and bridges (PRD §§ 3, 25)
 */
export const publicCamerasGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, PublicCameraProperties> = ${JSON.stringify({ type: "FeatureCollection", features: cameraFeatures }, null, 2)};

/**
 * Genuine Nashik Accommodation Facilities (Hotels, Inns, Guest Houses) extracted from OpenStreetMap Overpass:
 * node["tourism"~"hotel|guest_house"]
 */
export const accommodationGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, AccommodationProperties> = ${JSON.stringify({ type: "FeatureCollection", features: accommodationsFeatures }, null, 2)};

/**
 * Genuine Nashik Hospitals and Medical Centers extracted directly from OpenStreetMap Overpass:
 * node["amenity"="hospital"]
 */
export const hospitalsGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, HospitalProperties> = ${JSON.stringify({ type: "FeatureCollection", features: hospitalsFeatures }, null, 2)};

/**
 * Genuine Response Resources, Police Stations, and Tactical Emergency Units extracted from OpenStreetMap Overpass:
 * node["amenity"="police"]
 */
export const resourcesGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, ResponseResourceProperties> = ${JSON.stringify({ type: "FeatureCollection", features: policeFeatures }, null, 2)};
`;

fs.writeFileSync('src/mock/geo/facilities.geojson.ts', tsContent);
console.log('Successfully generated facilities.geojson.ts with all OSM POIs:');
console.log('- Cameras:', cameraFeatures.length);
console.log('- Hotels:', accommodationsFeatures.length);
console.log('- Hospitals:', hospitalsFeatures.length);
console.log('- Emergency Units / Police:', policeFeatures.length);
