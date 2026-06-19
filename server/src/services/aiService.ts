export const predictSeverity = (
  description: string
): "low" | "medium" | "high" => {

  const text = description.toLowerCase();

  if (
    text.includes("flood") ||
    text.includes("earthquake") ||
    text.includes("fire") ||
    text.includes("collapsed") ||
    text.includes("explosion") ||
    text.includes("trapped") ||
    text.includes("building")
  ) {
    return "high";
  }

  if (
    text.includes("injury") ||
    text.includes("medical") ||
    text.includes("accident") ||
    text.includes("ambulance")
  ) {
    return "medium";
  }

  return "low";
};