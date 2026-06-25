interface DispatchResult {
  authorities: string[];
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

export const getDispatchRecommendation = (
  disasterType: string,
  severity: string
): DispatchResult => {

  const authorities: string[] = [];

  switch (disasterType) {

    case "fire":
      authorities.push(
        "Fire Department",
        "Ambulance",
        "Police"
      );
      break;

    case "medical":
      authorities.push(
        "Ambulance",
        "Hospital"
      );
      break;

    case "flood":
      authorities.push(
        "Police",
        "Disaster Response Force",
        "Relief Team"
      );
      break;

    case "earthquake":
      authorities.push(
        "Fire Department",
        "Ambulance",
        "Police",
        "NDRF"
      );
      break;

    default:
      authorities.push("Emergency Control Room");
  }

  let priority:
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL" = "LOW";

  switch (severity) {

    case "critical":
      priority = "CRITICAL";
      break;

    case "high":
      priority = "HIGH";
      break;

    case "medium":
      priority = "MEDIUM";
      break;

    default:
      priority = "LOW";
  }

  return {
    authorities,
    priority,
  };
};