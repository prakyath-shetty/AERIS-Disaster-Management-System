export const calculateDistance = (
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

  return R * c;
};

export const detectHotspots = (
  incidents: any[]
) => {
  const hotspots: any[] = [];

  incidents.forEach(
    (incident: any) => {
      const nearby =
        incidents.filter(
          (other: any) => {
            const distance =
              calculateDistance(
                incident.latitude,
                incident.longitude,
                other.latitude,
                other.longitude
              );

            return distance <= 2;
          }
        );

      if (nearby.length >= 3) {
        hotspots.push({
          location:
            incident.locationName,
          incidentCount:
            nearby.length,
          latitude:
            incident.latitude,
          longitude:
            incident.longitude,
        });
      }
    }
  );

  return hotspots;
};