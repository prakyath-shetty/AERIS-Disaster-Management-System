export const getCommunityConfidence = (
  reportCount: number
) => {
  if (reportCount >= 5) return 95;

  if (reportCount >= 3) return 80;

  if (reportCount >= 2) return 60;

  return 40;
};