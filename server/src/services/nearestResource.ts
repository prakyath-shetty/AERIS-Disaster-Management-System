import axios from "axios";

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
        filter: `circle:${longitude},${latitude},5000`,
        limit: 10,
        apiKey,
      },
    }
  );

  return response.data.features.map(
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
    })
  );
};