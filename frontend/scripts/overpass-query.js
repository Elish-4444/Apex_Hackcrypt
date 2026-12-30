const fs = require('fs');

async function run() {
  const overpassQuery = `[out:json][timeout:30];
(
  node["amenity"="hospital"](19.92,73.70,20.08,73.88);
  node["amenity"="pharmacy"](19.95,73.74,20.05,73.84);
  node["tourism"~"hotel|guest_house"](19.92,73.70,20.08,73.88);
  node["amenity"="police"](19.95,73.74,20.05,73.84);
);
out center 60;`;

  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ];

  for (const ep of endpoints) {
    try {
      console.log(`Querying Overpass endpoint: ${ep}...`);
      const res = await fetch(ep, {
        method: "POST",
        body: "data=" + encodeURIComponent(overpassQuery),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "VantageApp/2.0"
        }
      });
      if (!res.ok) {
        console.log(`Failed with status ${res.status}`);
        continue;
      }
      const data = await res.json();
      if (data && data.elements && data.elements.length > 0) {
        console.log(`Success! Retrieved ${data.elements.length} elements from ${ep}`);
        const parsed = data.elements
          .filter(e => e.tags && (e.tags.name || e.tags.amenity || e.tags.tourism))
          .map(e => ({
            id: e.id,
            lat: e.lat,
            lon: e.lon,
            type: e.tags.amenity || e.tags.tourism,
            name: e.tags.name || `${e.tags.amenity || e.tags.tourism} #${e.id}`,
            operator: e.tags.operator,
            address: e.tags["addr:street"] || e.tags["addr:suburb"],
            phone: e.tags.phone || e.tags["contact:phone"],
          }));
        fs.writeFileSync("src/mock/geo/osm-live-facilities.json", JSON.stringify(parsed, null, 2));
        console.log(`Saved ${parsed.length} facilities to src/mock/geo/osm-live-facilities.json`);
        return;
      }
    } catch (e) {
      console.log(`Endpoint error: ${e.message}`);
    }
  }
}

run();
