import type { CrowdClusterProperties, CrowdHeatPoint } from "@/contracts/vantage-entities.types";
import type { GeoJsonFeatureCollection, GeoPolygonGeometry } from "@/contracts/geo.types";

/**
 * Genuine Nashik Godavari Ghats and transit precinct polygons matching OpenStreetMap landmarks
 */
export const crowdClustersGeoJson: GeoJsonFeatureCollection<GeoPolygonGeometry, CrowdClusterProperties> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "zone-ramkund",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [73.7895, 20.0055],
            [73.7915, 20.0075],
            [73.7945, 20.0078],
            [73.7955, 20.0050],
            [73.7930, 20.0040],
            [73.7905, 20.0045],
            [73.7895, 20.0055],
          ],
        ],
      },
      properties: {
        id: "zone-ramkund",
        name: "Ramkund-Panchavati Ghats",
        timestamp: "2026-09-23T14:37:00.000Z",
        location: [73.79249, 20.00726],
        estimatedPopulation: 18400,
        density: "critical",
        growthRate: "+22% / 15 min",
        growthRatePercent: 22,
        velocityKmH: 1.6,
        direction: "North-East",
        origin: "Old City & Nashik Road Artery",
        destination: "Godavari Sacred Basin / Ahilyabai Ghat",
        probableCause: "Shahi Snan Procession / Ghat Gathering",
        confidence: 0.87,
        criticalThreshold: 15000,
        timeToCriticalMinutes: 11,
        impactBullets: [
          "Route 12 (Panchavati Karanja → Ghat) operating at 86% congestion",
          "17 BEST / MSRTC buses delayed behind advancing procession front",
          "Emergency vehicle access to river corridor reduced to critical single lane",
          "Lane 3 expected to reach critical pedestrian crush within 11 minutes",
          "Nearby local dharmashalas completely saturated; Gangapur reserve needed",
        ],
        forecastSummary: "Crowd projected to spread toward Road 12 within 11–15 minutes, saturating pedestrian spillover lanes unless split route is opened.",
      },
    },
    {
      type: "Feature",
      id: "zone-rail",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [73.8370, 19.9540],
            [73.8420, 19.9590],
            [73.8475, 19.9570],
            [73.8460, 19.9520],
            [73.8400, 19.9510],
            [73.8370, 19.9540],
          ],
        ],
      },
      properties: {
        id: "zone-rail",
        name: "Nashik Road Station Precinct",
        timestamp: "2026-09-23T14:37:00.000Z",
        location: [73.84250, 19.95650],
        estimatedPopulation: 14200,
        density: "high",
        growthRate: "+12% / 15 min",
        growthRatePercent: 12,
        velocityKmH: 2.1,
        direction: "West toward Ghats",
        origin: "Rail Network Platform Disembarkation",
        destination: "Central Procession Concourse",
        probableCause: "Special Pilgrimage Express Arrivals",
        confidence: 0.79,
        criticalThreshold: 18000,
        timeToCriticalMinutes: 42,
        impactBullets: [
          "Connecting shuttle headways slipping from 6m to 14m",
          "Station forecourt circulating area approaching Level of Service D",
          "3,200 incoming passengers expected on incoming special service",
        ],
        forecastSummary: "Inflow wave from platforms will reach Panchavati arterial within 35 minutes.",
      },
    },
    {
      type: "Feature",
      id: "zone-tapovan",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [73.7840, 20.0460],
            [73.7910, 20.0540],
            [73.7980, 20.0520],
            [73.7960, 20.0440],
            [73.7870, 20.0420],
            [73.7840, 20.0460],
          ],
        ],
      },
      properties: {
        id: "zone-tapovan",
        name: "Tapovan Pilgrim Staging Grounds",
        timestamp: "2026-09-23T14:37:00.000Z",
        location: [73.79050, 20.05150],
        estimatedPopulation: 9600,
        density: "moderate",
        growthRate: "+6% / 15 min",
        growthRatePercent: 6,
        velocityKmH: 1.2,
        direction: "North toward Ramkund",
        origin: "Northern Highway Transit Depot",
        destination: "Panchavati Outer Perimeter",
        probableCause: "Staging Camp Accommodation & Holding",
        confidence: 0.73,
        criticalThreshold: 22000,
        timeToCriticalMinutes: 120,
        impactBullets: [
          "Holding sheds operating at 64% capacity with 8,300 beds in reserve",
          "Can stage 22 buses for emergency diversion and crowd dispersal",
        ],
        forecastSummary: "Holding capacity secure; ready to buffer diverted pedestrian traffic.",
      },
    },
    {
      type: "Feature",
      id: "zone-gangapur",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [73.7480, 19.9400],
            [73.7620, 19.9650],
            [73.7720, 19.9600],
            [73.7700, 19.9420],
            [73.7540, 19.9380],
            [73.7480, 19.9400],
          ],
        ],
      },
      properties: {
        id: "zone-gangapur",
        name: "Ambad & Gangapur Lodging Belt",
        timestamp: "2026-09-23T14:37:00.000Z",
        location: [73.75434, 19.95727],
        estimatedPopulation: 3100,
        density: "low",
        growthRate: "-2% / 15 min",
        growthRatePercent: -2,
        velocityKmH: 0.4,
        direction: "Stationary / Dispersed",
        origin: "Accommodation Facilities",
        destination: "Local Amenities",
        probableCause: "Hospitality & Staging Buffer",
        confidence: 0.91,
        criticalThreshold: 12000,
        timeToCriticalMinutes: null,
        impactBullets: [
          "Taj Gateway & Radisson Blu beds immediately available for redistribution",
          "Ambulance green corridor and shuttle access operating with zero delays",
        ],
        forecastSummary: "Surplus accommodation buffer remains stable for the next 4 hours.",
      },
    },
  ],
};

/**
 * Crowd Heatmap points strictly centered on real Godavari river steps and Ghat walkways
 */
export const crowdHeatPointsData: CrowdHeatPoint[] = [
  // Ramkund Ghat core steps & sacred bathing pool
  { position: [73.79249, 20.00726], weight: 100 },
  { position: [73.79214, 20.00902], weight: 92 },
  { position: [73.79188, 20.00947], weight: 88 },
  { position: [73.79278, 20.00647], weight: 95 },
  { position: [73.79315, 20.00692], weight: 89 },
  { position: [73.79067, 20.00586], weight: 84 },
  { position: [73.79158, 20.00643], weight: 86 },
  { position: [73.78957, 20.00409], weight: 78 },
  { position: [73.78850, 20.00695], weight: 82 },
  { position: [73.78650, 20.00705], weight: 75 },

  // Route 12 approach bottleneck
  { position: [73.78450, 20.01180], weight: 70 },
  { position: [73.78800, 20.00850], weight: 76 },

  // Tapovan holding camp
  { position: [73.79050, 20.05150], weight: 62 },
  { position: [73.78900, 20.04900], weight: 58 },

  // Nashik Road Station platforms & circulating area
  { position: [73.84250, 19.95650], weight: 80 },
  { position: [73.84400, 19.95800], weight: 65 },

  // Hotel buffer
  { position: [73.75434, 19.95727], weight: 30 },
  { position: [73.75582, 19.94616], weight: 26 },
];
