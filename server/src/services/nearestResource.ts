import axios from "axios";

export const findNearestResources = async (
  latitude: number,
  longitude: number
) => {
  const query = `
[out:json];
(
  node["amenity"="hospital"](around:5000,${latitude},${longitude});
  node["amenity"="police"](around:5000,${latitude},${longitude});
);
out body;
`;

  const response = await axios({
    method: "POST",
    url: "https://overpass-api.de/api/interpreter",
    data: query,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  return response.data.elements;
};