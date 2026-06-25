import ollama from "ollama";

export const analyzeIncident = async (
  description: string
) => {
  const response = await ollama.chat({
    model: "llama3.1:8b",
    messages: [
      {
        role: "user",
        content: `
You are an emergency disaster response AI.

IMPORTANT RULES:
- Return ONLY a single valid JSON object.
- Do NOT return markdown.
- Do NOT return \`\`\`.
- Do NOT return explanations.
- Do NOT return an array.
- Do NOT return any text before or after the JSON.
- recommendedResources must be an array of strings.
- confidence must be an integer between 0 and 100.
- verified must be either true or false.
- severity must be exactly one of:
  "low"
  "medium"
  "high"
  "critical"

If you are unsure, make your best estimate and STILL return valid JSON.

Return exactly this structure:

{
  "severity": "high",
  "verified": true,
  "confidence": 90,
  "summary": "Brief emergency summary",
  "recommendedResources": [
    "Fire Department",
    "Ambulance"
  ]
}

Incident Description:
${description}
`
      },
    ],
  });

  return response.message.content.trim();
};