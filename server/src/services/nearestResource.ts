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
export const findNearestResources = async (
  latitude: number,
  longitude: number
) => {
  const apiKey =
    process.env.GEOAPIFY_API_KEY;

  const response = await axios.get(
    "https://api.geoapify.com/v2/places",
    {
      params: {
        categories:
          "healthcare.hospital,service.police,service.fire_station",
        filter: `circle:${longitude},${latitude},20000`,
        limit: 10,
        apiKey,
      },
    }
  );

const resources =
  response.data.features.map(
    (place: any) => ({
      name:
        place.properties.name ||
        "Unknown Resource",

      type:
        place.properties.categories?.[0] ||
        "resource",

      latitude:
        place.properties.lat,

      longitude:
        place.properties.lon,

      distance:
        calculateDistance(
          latitude,
          longitude,
          place.properties.lat,
          place.properties.lon
        ),
    })
  );

resources.sort(
  (a: any, b: any) =>
    a.distance - b.distance
);

console.log(
  "SORTED RESOURCES:",
  resources
);

return resources.slice(0, 10);
};