export const recommendResources = (
  disasterType: string,
  severity: string
): string[] => {

  const resources: string[] = [];

  if (disasterType === "flood") {
    resources.push(
      "Rescue Boat",
      "Ambulance",
      "Flood Response Team"
    );
  }

  if (disasterType === "fire") {
    resources.push(
      "Fire Truck",
      "Ambulance",
      "Fire Response Team"
    );
  }

  if (disasterType === "medical") {
    resources.push(
      "Ambulance",
      "Medical Team"
    );
  }

  if (severity === "high") {
    resources.push(
      "Police Support"
    );
  }

  if (severity === "critical") {
    resources.push(
      "Disaster Management Team"
    );
  }

  return [...new Set(resources)];
};