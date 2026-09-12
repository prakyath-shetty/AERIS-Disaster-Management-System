import axios from "axios";
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371;

  const dLat =
    ((lat2 - lat1) * Math.PI) / 180;

  const dLon =
    ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return Number((R * c).toFixed(2));
};
const findNearestCategory = async (
  latitude: number,
  longitude: number,
  category: string
) => {
  const apiKey = process.env.GEOAPIFY_API_KEY;

  const response = await axios.get(
    "https://api.geoapify.com/v2/places",
    {
      params: {
        categories: category,
        filter: `circle:${longitude},${latitude},50000`,
        limit: 1,
        apiKey,
      },
    }
  );

  if (response.data.features.length === 0) {
    return null;
  }

  const place = response.data.features[0];

  return {
    name: place.properties.name || "Unknown Resource",
    type:
      place.properties.categories?.join(",") ||
      "resource",
    latitude: place.properties.lat,
    longitude: place.properties.lon,
    distance: calculateDistance(
      latitude,
      longitude,
      place.properties.lat,
      place.properties.lon
    ),
  };
};
export const findNearestResources = async (
  latitude: number,
  longitude: number
): Promise<{
  nearestHospital: any | null;
  nearestFireStation: any | null;
  nearestPoliceStation: any | null;
  nearestShelter: any | null;
  allResources: any[];
}> => {

 let nearestHospital = null;
try {
  nearestHospital = await findNearestCategory(
    latitude,
    longitude,
    "healthcare.hospital"
  );
} catch (e) {
  console.log("Hospital lookup failed");
}

let nearestFireStation = null;
try {
  nearestFireStation = await findNearestCategory(
    latitude,
    longitude,
    "service.fire_station"
  );
} catch (e) {
  console.log("Fire station lookup failed");
}

let nearestPoliceStation = null;
try {
  nearestPoliceStation = await findNearestCategory(
    latitude,
    longitude,
    "service.police"
  );
} catch (e) {
  console.log("Police lookup failed");
}

let nearestShelter = null;
try {
  nearestShelter = await findNearestCategory(
    latitude,
    longitude,
    "accommodation.shelter"
  );
} catch (e) {
  console.log("Shelter lookup failed");
}

  const allResources: any[] = [
    nearestHospital,
    nearestFireStation,
    nearestPoliceStation,
    nearestShelter,
  ].filter(Boolean);

  console.log("NEAREST HOSPITAL:", nearestHospital);
  console.log("NEAREST FIRE STATION:", nearestFireStation);
  console.log("NEAREST POLICE STATION:", nearestPoliceStation);
  console.log("NEAREST SHELTER:", nearestShelter);

  return {
    nearestHospital,
    nearestFireStation,
    nearestPoliceStation,
    nearestShelter,
    allResources,
  };
};