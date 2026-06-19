export const verifyIncident = (
  description: string
) => {
  const text = description.toLowerCase();

  const suspiciousWords = [
    "test",
    "hello",
    "checking",
    "fake",
    "nothing",
    "demo",
  ];

  const suspicious = suspiciousWords.some(
    (word) => text.includes(word)
  );

  if (suspicious) {
    return {
      verified: false,
      confidence: 20,
      reason: "Possible fake report",
    };
  }

  return {
    verified: true,
    confidence: 85,
    reason: "Looks like genuine emergency",
  };
};