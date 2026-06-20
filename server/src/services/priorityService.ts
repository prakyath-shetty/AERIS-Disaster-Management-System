export const calculatePriorityScore = (
  aiConfidence: number,
  communityConfidence: number
) => {
  return Math.round(
    aiConfidence * 0.6 +
    communityConfidence * 0.4
  );
};