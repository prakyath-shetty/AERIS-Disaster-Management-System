import axios from "axios";

export const findNearbyResources = async (
  latitude: number,
  longitude: number
) => {
  const query = `
[out:json];
(
  node["amenity"="hospital"](around:5000,${latitude},${longitude});
  node["amenity"="police"](around:5000,${latitude},${longitude});
  node["amenity"="fire_station"](around:5000,${latitude},${longitude});
  node["amenity"="school"](around:5000,${latitude},${longitude});
  node["amenity"="community_centre"](around:5000,${latitude},${longitude});
);
out;
`;

  const response = await axios.get(
    "https://overpass-api.de/api/interpreter",
    {
      params: {
        data: query,
      },
    }
  );

  return response.data.elements;
};