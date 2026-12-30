async function run() {
  const query = `[out:json][timeout:30];
(
  node["amenity"="hospital"](19.95,73.74,20.04,73.85);
  node["amenity"="pharmacy"](19.98,73.76,20.02,73.82);
  node["tourism"~"hotel|guest_house"](19.95,73.74,20.04,73.85);
);
out center 60;`;

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: "data=" + encodeURIComponent(query),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    const data = await res.json();
    const named = data.elements
      .filter((e) => e.tags && e.tags.name)
      .map((e) => ({
        id: e.id,
        type: e.tags.amenity || e.tags.tourism,
        name: e.tags.name,
        lat: e.lat,
        lon: e.lon,
      }));
    console.log(`Found ${named.length} named facilities in Nashik on OSM:`);
    console.log(JSON.stringify(named, null, 2));
  } catch (err) {
    console.error(err);
  }
}

run();
