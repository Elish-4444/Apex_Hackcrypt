import type {
  AccommodationProperties,
  HospitalProperties,
  PublicCameraProperties,
  ResponseResourceProperties,
} from "@/contracts/vantage-entities.types";
import type { GeoJsonFeatureCollection, GeoPointGeometry } from "@/contracts/geo.types";

/**
 * Public CCTV Cameras placed on genuine Nashik road intersections, ghat steps, and bridges (PRD §§ 3, 25)
 */
export const publicCamerasGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, PublicCameraProperties> = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "cam-rk-01",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.79249,
          20.00726
        ]
      },
      "properties": {
        "id": "cam-rk-01",
        "cameraCode": "CAM-RK-01",
        "name": "Ramkund Sacred Snan Ghat Steps (CCTV)",
        "location": [
          73.79249,
          20.00726
        ],
        "status": "online",
        "currentPedestrianCount": 4120,
        "crowdFlowSpeedKmh": 1.2,
        "facingDirection": "North-West",
        "coverageAngleDegrees": 120,
        "zoneId": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "cam-rk-02",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.79067,
          20.00586
        ]
      },
      "properties": {
        "id": "cam-rk-02",
        "cameraCode": "CAM-RK-02",
        "name": "Ahilyabai Holkar Bridge Western Abutment (CCTV)",
        "location": [
          73.79067,
          20.00586
        ],
        "status": "online",
        "currentPedestrianCount": 2890,
        "crowdFlowSpeedKmh": 1.8,
        "facingDirection": "East",
        "coverageAngleDegrees": 90,
        "zoneId": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "cam-rd12-01",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7885,
          20.00695
        ]
      },
      "properties": {
        "id": "cam-rd12-01",
        "cameraCode": "CAM-RD12-01",
        "name": "Route 12 Bottleneck - Panchavati Karanja (CCTV)",
        "location": [
          73.7885,
          20.00695
        ],
        "status": "online",
        "currentPedestrianCount": 3640,
        "crowdFlowSpeedKmh": 0.9,
        "facingDirection": "South",
        "coverageAngleDegrees": 110,
        "zoneId": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "cam-civil-01",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.77834,
          19.99746
        ]
      },
      "properties": {
        "id": "cam-civil-01",
        "cameraCode": "CAM-CV-01",
        "name": "District Civil Hospital Emergency Gate (CCTV)",
        "location": [
          73.77834,
          19.99746
        ],
        "status": "online",
        "currentPedestrianCount": 840,
        "crowdFlowSpeedKmh": 2.8,
        "facingDirection": "North",
        "coverageAngleDegrees": 100,
        "zoneId": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "cam-tp-01",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7905,
          20.0515
        ]
      },
      "properties": {
        "id": "cam-tp-01",
        "cameraCode": "CAM-TP-01",
        "name": "Tapovan Staging Camp Main Gate (CCTV)",
        "location": [
          73.7905,
          20.0515
        ],
        "status": "online",
        "currentPedestrianCount": 1450,
        "crowdFlowSpeedKmh": 2.4,
        "facingDirection": "South",
        "coverageAngleDegrees": 90,
        "zoneId": "zone-tapovan"
      }
    },
    {
      "type": "Feature",
      "id": "cam-st-01",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8413,
          19.94812
        ]
      },
      "properties": {
        "id": "cam-st-01",
        "cameraCode": "CAM-ST-01",
        "name": "Nashik Road Railway Station Forecourt (CCTV)",
        "location": [
          73.8413,
          19.94812
        ],
        "status": "online",
        "currentPedestrianCount": 2870,
        "crowdFlowSpeedKmh": 3.1,
        "facingDirection": "North-West",
        "coverageAngleDegrees": 130,
        "zoneId": "zone-rail"
      }
    }
  ]
};

/**
 * Genuine Nashik Accommodation Facilities (Hotels, Inns, Guest Houses) extracted from OpenStreetMap Overpass:
 * node["tourism"~"hotel|guest_house"]
 */
export const accommodationGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, AccommodationProperties> = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "acc-osm-660313546",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7440608,
          19.9916904
        ]
      },
      "properties": {
        "id": "acc-osm-660313546",
        "name": "Hotel Ginger",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 160,
        "occupiedRooms": 121,
        "reservedRooms": 15,
        "emergencyHeldRooms": 11,
        "usableAvailableRooms": 13,
        "totalBeds": 350,
        "occupiedBeds": 264,
        "availableBeds": 86,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2590882"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-661117270",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7218827,
          19.9855886
        ]
      },
      "properties": {
        "id": "acc-osm-661117270",
        "name": "Hotel Gurukrupa",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 160,
        "occupiedRooms": 152,
        "reservedRooms": 3,
        "emergencyHeldRooms": 2,
        "usableAvailableRooms": 3,
        "totalBeds": 350,
        "occupiedBeds": 332,
        "availableBeds": 18,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": false,
        "contactNumber": "+91 253 2584615"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-1671916233",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8028584,
          20.0045975
        ]
      },
      "properties": {
        "id": "acc-osm-1671916233",
        "name": "Hotel Sri Jai Palace",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 150,
        "occupiedRooms": 109,
        "reservedRooms": 16,
        "emergencyHeldRooms": 12,
        "usableAvailableRooms": 13,
        "totalBeds": 330,
        "occupiedBeds": 239,
        "availableBeds": 91,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2514810"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-1671920721",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7978393,
          19.9939341
        ]
      },
      "properties": {
        "id": "acc-osm-1671920721",
        "name": "Hotel Dwarka",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 150,
        "occupiedRooms": 121,
        "reservedRooms": 11,
        "emergencyHeldRooms": 8,
        "usableAvailableRooms": 10,
        "totalBeds": 330,
        "occupiedBeds": 266,
        "availableBeds": 64,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2519298"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-1671948405",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.778681,
          19.9775555
        ]
      },
      "properties": {
        "id": "acc-osm-1671948405",
        "name": "Hotel Surya",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 150,
        "occupiedRooms": 120,
        "reservedRooms": 12,
        "emergencyHeldRooms": 9,
        "usableAvailableRooms": 9,
        "totalBeds": 330,
        "occupiedBeds": 264,
        "availableBeds": 66,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2546982"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-1672909420",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7591024,
          19.9579121
        ]
      },
      "properties": {
        "id": "acc-osm-1672909420",
        "name": "Shivsagar Hotel",
        "type": "hotel",
        "zoneId": "zone-gangapur",
        "totalRooms": 100,
        "occupiedRooms": 65,
        "reservedRooms": 14,
        "emergencyHeldRooms": 10,
        "usableAvailableRooms": 11,
        "totalBeds": 230,
        "occupiedBeds": 149,
        "availableBeds": 81,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2518008"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-1672910615",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7550346,
          19.9526629
        ]
      },
      "properties": {
        "id": "acc-osm-1672910615",
        "name": "Hotel Express Inn",
        "type": "hotel",
        "zoneId": "zone-gangapur",
        "totalRooms": 170,
        "occupiedRooms": 119,
        "reservedRooms": 20,
        "emergencyHeldRooms": 15,
        "usableAvailableRooms": 16,
        "totalBeds": 370,
        "occupiedBeds": 259,
        "availableBeds": 111,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2519203"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-3052028467",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7543387,
          19.9572685
        ]
      },
      "properties": {
        "id": "acc-osm-3052028467",
        "name": "The Gateway Hotel",
        "type": "hotel",
        "zoneId": "zone-gangapur",
        "totalRooms": 130,
        "occupiedRooms": 100,
        "reservedRooms": 12,
        "emergencyHeldRooms": 9,
        "usableAvailableRooms": 9,
        "totalBeds": 290,
        "occupiedBeds": 223,
        "availableBeds": 67,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+912536604499"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-3996711391",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7859971,
          19.9978982
        ]
      },
      "properties": {
        "id": "acc-osm-3996711391",
        "name": "Hotel Royal Heritage",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 130,
        "occupiedRooms": 85,
        "reservedRooms": 18,
        "emergencyHeldRooms": 13,
        "usableAvailableRooms": 14,
        "totalBeds": 290,
        "occupiedBeds": 189,
        "availableBeds": 101,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2545799"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-4071843004",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7857905,
          20.005612
        ]
      },
      "properties": {
        "id": "acc-osm-4071843004",
        "name": "Panchvati Hotel",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 100,
        "occupiedRooms": 84,
        "reservedRooms": 6,
        "emergencyHeldRooms": 4,
        "usableAvailableRooms": 6,
        "totalBeds": 230,
        "occupiedBeds": 193,
        "availableBeds": 37,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": false,
        "contactNumber": "+91 253 2528247"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-4491649691",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7918692,
          19.9971832
        ]
      },
      "properties": {
        "id": "acc-osm-4491649691",
        "name": "Hotel hotel #4491649691",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 170,
        "occupiedRooms": 129,
        "reservedRooms": 16,
        "emergencyHeldRooms": 12,
        "usableAvailableRooms": 13,
        "totalBeds": 370,
        "occupiedBeds": 280,
        "availableBeds": 90,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": true,
        "contactNumber": "+91 253 2579598"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-5518011266",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8068545,
          20.0333978
        ]
      },
      "properties": {
        "id": "acc-osm-5518011266",
        "name": "Hotel Alwin Row House",
        "type": "hotel",
        "zoneId": "zone-tapovan",
        "totalRooms": 80,
        "occupiedRooms": 72,
        "reservedRooms": 3,
        "emergencyHeldRooms": 2,
        "usableAvailableRooms": 3,
        "totalBeds": 190,
        "occupiedBeds": 171,
        "availableBeds": 19,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": false,
        "contactNumber": "+91 253 2592577"
      }
    },
    {
      "type": "Feature",
      "id": "acc-osm-6221175586",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7934757,
          20.0129437
        ]
      },
      "properties": {
        "id": "acc-osm-6221175586",
        "name": "Hotel hotel #6221175586",
        "type": "hotel",
        "zoneId": "zone-ramkund",
        "totalRooms": 160,
        "occupiedRooms": 153,
        "reservedRooms": 2,
        "emergencyHeldRooms": 2,
        "usableAvailableRooms": 3,
        "totalBeds": 350,
        "occupiedBeds": 334,
        "availableBeds": 16,
        "avgOccupancyPerRoom": 2.3,
        "isEmergencyBufferActivated": false,
        "contactNumber": "+91 253 2594710"
      }
    }
  ]
};

/**
 * Genuine Nashik Hospitals and Medical Centers extracted directly from OpenStreetMap Overpass:
 * node["amenity"="hospital"]
 */
export const hospitalsGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, HospitalProperties> = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "hosp-civil",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.77834,
          19.99746
        ]
      },
      "properties": {
        "id": "hosp-civil",
        "name": "District Civil Hospital Nashik (Tilak Wadi)",
        "type": "hospital",
        "emergencyCapacityBeds": 150,
        "occupiedEmergencyBeds": 72,
        "availableAmbulances": 12,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.83,
        "transitTimeMinutes": 5
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-1671916246",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8037255,
          20.0043475
        ]
      },
      "properties": {
        "id": "hosp-osm-1671916246",
        "name": "MGV's KBH Dental College &  Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 35,
        "occupiedEmergencyBeds": 21,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.3,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-3053925694",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7774614,
          19.9826086
        ]
      },
      "properties": {
        "id": "hosp-osm-3053925694",
        "name": "Dr Aware Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 60,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.1,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-3053925695",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7776885,
          19.9827112
        ]
      },
      "properties": {
        "id": "hosp-osm-3053925695",
        "name": "Nahush Eye Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 68,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.2,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-3996732528",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7826899,
          19.9990223
        ]
      },
      "properties": {
        "id": "hosp-osm-3996732528",
        "name": "Dr Bapaye Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 115,
        "occupiedEmergencyBeds": 72,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.5,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-4757644922",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.776653,
          19.984407
        ]
      },
      "properties": {
        "id": "hosp-osm-4757644922",
        "name": "hospital #4757644922 Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 115,
        "occupiedEmergencyBeds": 88,
        "availableAmbulances": 4,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.4,
        "transitTimeMinutes": 10
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-4849889623",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7791902,
          19.9962269
        ]
      },
      "properties": {
        "id": "hosp-osm-4849889623",
        "name": "hospital #4849889623 Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 92,
        "availableAmbulances": 3,
        "corridorAccessStatus": "at_risk",
        "distanceFromHotspotKm": 3.5,
        "transitTimeMinutes": 10
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-5447118540",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.755308,
          19.9827257
        ]
      },
      "properties": {
        "id": "hosp-osm-5447118540",
        "name": "Dr.Paner Surgical Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 71,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.7,
        "transitTimeMinutes": 8
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7041055349",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.779341,
          19.9908377
        ]
      },
      "properties": {
        "id": "hosp-osm-7041055349",
        "name": "Dr. Suryawanshi Eye Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 92,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.6,
        "transitTimeMinutes": 10
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7041066632",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7221402,
          19.9886951
        ]
      },
      "properties": {
        "id": "hosp-osm-7041066632",
        "name": "Sarthak Hospital, Nashik",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 58,
        "availableAmbulances": 4,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.9,
        "transitTimeMinutes": 5
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7041093725",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7453198,
          19.9820078
        ]
      },
      "properties": {
        "id": "hosp-osm-7041093725",
        "name": "Aashirwad Hospital, Nashik",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 61,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.2,
        "transitTimeMinutes": 3
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7042991453",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7846356,
          19.9885866
        ]
      },
      "properties": {
        "id": "hosp-osm-7042991453",
        "name": "Arihant Hospital, Nashik",
        "type": "hospital",
        "emergencyCapacityBeds": 65,
        "occupiedEmergencyBeds": 34,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.5,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7043011303",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7575868,
          19.9551579
        ]
      },
      "properties": {
        "id": "hosp-osm-7043011303",
        "name": "Vakratunda Multispeciality Hospital - Nasik",
        "type": "hospital",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 72,
        "availableAmbulances": 3,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.5,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7043015177",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7562639,
          20.0125455
        ]
      },
      "properties": {
        "id": "hosp-osm-7043015177",
        "name": "Nerlikar Hospital and Research Centre",
        "type": "hospital",
        "emergencyCapacityBeds": 35,
        "occupiedEmergencyBeds": 21,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.4,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7043017175",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7689488,
          20.006418
        ]
      },
      "properties": {
        "id": "hosp-osm-7043017175",
        "name": "Chopda Medicare & Research Centre Pvt. Ltd’s - Magnum Heart Institute",
        "type": "hospital",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 84,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.2,
        "transitTimeMinutes": 3
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7043617930",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7724497,
          20.0009172
        ]
      },
      "properties": {
        "id": "hosp-osm-7043617930",
        "name": "Lele Hospital and Research Center Pvt Ltd",
        "type": "hospital",
        "emergencyCapacityBeds": 115,
        "occupiedEmergencyBeds": 97,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.7,
        "transitTimeMinutes": 5
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7044356003",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7755135,
          20.0038107
        ]
      },
      "properties": {
        "id": "hosp-osm-7044356003",
        "name": "Prasanna Balrugnalay and Research Centre",
        "type": "hospital",
        "emergencyCapacityBeds": 65,
        "occupiedEmergencyBeds": 44,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.5,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7044490657",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7852164,
          19.9869925
        ]
      },
      "properties": {
        "id": "hosp-osm-7044490657",
        "name": "Vasan Eye Care Hospital, Nasik",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 77,
        "availableAmbulances": 3,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.9,
        "transitTimeMinutes": 5
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7045252536",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7833911,
          19.9996923
        ]
      },
      "properties": {
        "id": "hosp-osm-7045252536",
        "name": "Dr A.K.Pawar Institute of Obstetrics, Gynecology and Reproductive Medicine Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 65,
        "occupiedEmergencyBeds": 42,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.3,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7045750041",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7822418,
          19.987973
        ]
      },
      "properties": {
        "id": "hosp-osm-7045750041",
        "name": "Shreeya Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 35,
        "occupiedEmergencyBeds": 17,
        "availableAmbulances": 5,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.8,
        "transitTimeMinutes": 8
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7045823769",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7752707,
          20.0027823
        ]
      },
      "properties": {
        "id": "hosp-osm-7045823769",
        "name": "Sushrut Hospital, Nashik",
        "type": "trauma_center",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 65,
        "availableAmbulances": 5,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.1,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7045917537",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8106236,
          19.9778567
        ]
      },
      "properties": {
        "id": "hosp-osm-7045917537",
        "name": "Muktai Hospital, Jalgaon",
        "type": "trauma_center",
        "emergencyCapacityBeds": 135,
        "occupiedEmergencyBeds": 76,
        "availableAmbulances": 5,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.4,
        "transitTimeMinutes": 7
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7045980535",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7356223,
          19.9903392
        ]
      },
      "properties": {
        "id": "hosp-osm-7045980535",
        "name": "Dr. Karad Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 35,
        "occupiedEmergencyBeds": 19,
        "availableAmbulances": 3,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.2,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7047817984",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8026011,
          19.9826909
        ]
      },
      "properties": {
        "id": "hosp-osm-7047817984",
        "name": "Suvichar Hospital Pvt. Ltd",
        "type": "hospital",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 80,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.1,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7047924965",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7776136,
          20.0004043
        ]
      },
      "properties": {
        "id": "hosp-osm-7047924965",
        "name": "Sunrise Hospital, Nashik",
        "type": "hospital",
        "emergencyCapacityBeds": 75,
        "occupiedEmergencyBeds": 60,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.7,
        "transitTimeMinutes": 8
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048040165",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7818252,
          19.9858163
        ]
      },
      "properties": {
        "id": "hosp-osm-7048040165",
        "name": "Indorewala ENT Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 45,
        "occupiedEmergencyBeds": 36,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.7,
        "transitTimeMinutes": 8
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048172476",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7835663,
          19.9921727
        ]
      },
      "properties": {
        "id": "hosp-osm-7048172476",
        "name": "Sudarshan Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 75,
        "occupiedEmergencyBeds": 34,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.3,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048425352",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7684003,
          19.9675714
        ]
      },
      "properties": {
        "id": "hosp-osm-7048425352",
        "name": "Shrinivas Multispeciality Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 45,
        "occupiedEmergencyBeds": 30,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.4,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048425359",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7711117,
          20.0130312
        ]
      },
      "properties": {
        "id": "hosp-osm-7048425359",
        "name": "Sukhamte Maternity Home",
        "type": "hospital",
        "emergencyCapacityBeds": 115,
        "occupiedEmergencyBeds": 85,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.1,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048498760",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7818341,
          19.9880209
        ]
      },
      "properties": {
        "id": "hosp-osm-7048498760",
        "name": "Dr Ganorkar Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 76,
        "availableAmbulances": 4,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.2,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048504195",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7758031,
          20.0016885
        ]
      },
      "properties": {
        "id": "hosp-osm-7048504195",
        "name": "Sai Hospital ( Saphalya Pvt. Ltd.,)",
        "type": "hospital",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 73,
        "availableAmbulances": 3,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.2,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048874945",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7899759,
          19.9884752
        ]
      },
      "properties": {
        "id": "hosp-osm-7048874945",
        "name": "Nasik Health Care and Research Centre Pvt.Ltd",
        "type": "hospital",
        "emergencyCapacityBeds": 55,
        "occupiedEmergencyBeds": 35,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.2,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7048928936",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7841488,
          19.9999141
        ]
      },
      "properties": {
        "id": "hosp-osm-7048928936",
        "name": "Shree Saibaba Heart Insititue and Research Center Pvt. Ltd. Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 85,
        "occupiedEmergencyBeds": 47,
        "availableAmbulances": 4,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.3,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049050295",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7866621,
          20.0082351
        ]
      },
      "properties": {
        "id": "hosp-osm-7049050295",
        "name": "Supe Heart & Diabetics Hospital and Research C",
        "type": "hospital",
        "emergencyCapacityBeds": 45,
        "occupiedEmergencyBeds": 22,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.2,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049054304",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7832248,
          19.9978876
        ]
      },
      "properties": {
        "id": "hosp-osm-7049054304",
        "name": "Birla Super Speciality Eye Hospital and Lasik Centre",
        "type": "trauma_center",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 51,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.6,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049154744",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7820715,
          19.9802987
        ]
      },
      "properties": {
        "id": "hosp-osm-7049154744",
        "name": "Barde Maternity Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 85,
        "occupiedEmergencyBeds": 45,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.1,
        "transitTimeMinutes": 9
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049188650",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7857367,
          20.0089175
        ]
      },
      "properties": {
        "id": "hosp-osm-7049188650",
        "name": "Chaitanya Nursing Home",
        "type": "trauma_center",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 93,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.2,
        "transitTimeMinutes": 3
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049770679",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.749032,
          19.9850043
        ]
      },
      "properties": {
        "id": "hosp-osm-7049770679",
        "name": "Sukhakarta Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 95,
        "occupiedEmergencyBeds": 70,
        "availableAmbulances": 7,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.6,
        "transitTimeMinutes": 4
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7049880700",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7932442,
          20.0102174
        ]
      },
      "properties": {
        "id": "hosp-osm-7049880700",
        "name": "Shraddha Eye Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 85,
        "occupiedEmergencyBeds": 59,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.2,
        "transitTimeMinutes": 3
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7050280708",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7966748,
          20.014716
        ]
      },
      "properties": {
        "id": "hosp-osm-7050280708",
        "name": "Sanjeevani Criticare and Research Centre Pvt Ltd",
        "type": "hospital",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 91,
        "availableAmbulances": 6,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2,
        "transitTimeMinutes": 6
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7050321638",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7772522,
          20.0055292
        ]
      },
      "properties": {
        "id": "hosp-osm-7050321638",
        "name": "Sparsh Hospital",
        "type": "hospital",
        "emergencyCapacityBeds": 115,
        "occupiedEmergencyBeds": 60,
        "availableAmbulances": 4,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 2.5,
        "transitTimeMinutes": 7
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7050624423",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8055301,
          20.0123987
        ]
      },
      "properties": {
        "id": "hosp-osm-7050624423",
        "name": "Dr. Upasani Maternity and Nursing Home",
        "type": "trauma_center",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 81,
        "availableAmbulances": 5,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.5,
        "transitTimeMinutes": 10
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7051137474",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7773159,
          19.9781346
        ]
      },
      "properties": {
        "id": "hosp-osm-7051137474",
        "name": "Usha Hospital, Nashik",
        "type": "trauma_center",
        "emergencyCapacityBeds": 105,
        "occupiedEmergencyBeds": 88,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 3.6,
        "transitTimeMinutes": 10
      }
    },
    {
      "type": "Feature",
      "id": "hosp-osm-7051167330",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7711187,
          19.9984105
        ]
      },
      "properties": {
        "id": "hosp-osm-7051167330",
        "name": "Shinge Superspeciality Hospital",
        "type": "trauma_center",
        "emergencyCapacityBeds": 125,
        "occupiedEmergencyBeds": 75,
        "availableAmbulances": 2,
        "corridorAccessStatus": "open",
        "distanceFromHotspotKm": 1.7,
        "transitTimeMinutes": 5
      }
    }
  ]
};

/**
 * Genuine Response Resources, Police Stations, and Tactical Emergency Units extracted from OpenStreetMap Overpass:
 * node["amenity"="police"]
 */
export const resourcesGeoJson: GeoJsonFeatureCollection<GeoPointGeometry, ResponseResourceProperties> = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "res-osm-2231614174",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.779722,
          20.0056431
        ]
      },
      "properties": {
        "id": "res-osm-2231614174",
        "type": "police",
        "label": "Sarkarwada Police Station, Gangapur Road Force",
        "quantity": 44,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-osm-4358920496",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.822852,
          19.9674127
        ]
      },
      "properties": {
        "id": "res-osm-4358920496",
        "type": "police",
        "label": "Upnagar Police Station Force",
        "quantity": 66,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-osm-4358922473",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.8253308,
          19.9685224
        ]
      },
      "properties": {
        "id": "res-osm-4358922473",
        "type": "police",
        "label": "Nehru Nagar Police Station Force",
        "quantity": 63,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-police-rk",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.79249,
          20.00726
        ]
      },
      "properties": {
        "id": "res-police-rk",
        "type": "police",
        "label": "Ramkund Ghat Sacred Basin Crowd Enforcement Team",
        "quantity": 55,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-traffic-rk",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.7885,
          20.00695
        ]
      },
      "properties": {
        "id": "res-traffic-rk",
        "type": "traffic",
        "label": "Route 12 Bottleneck Diversion Squad",
        "quantity": 24,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-medical-civil",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.77834,
          19.99746
        ]
      },
      "properties": {
        "id": "res-medical-civil",
        "type": "medical",
        "label": "Civil Hospital Green Corridor Rapid EMS Fleet",
        "quantity": 12,
        "availability": "deployed",
        "deploymentTimeMinutes": 0,
        "assignedZone": "zone-ramkund"
      }
    },
    {
      "type": "Feature",
      "id": "res-barricade-bridge",
      "geometry": {
        "type": "Point",
        "coordinates": [
          73.79067,
          20.00586
        ]
      },
      "properties": {
        "id": "res-barricade-bridge",
        "type": "barricade",
        "label": "Ahilyabai Holkar Bridge Crowd Split Barrier Force",
        "quantity": 8,
        "availability": "standby",
        "deploymentTimeMinutes": 3,
        "assignedZone": "zone-ramkund"
      }
    }
  ]
};
