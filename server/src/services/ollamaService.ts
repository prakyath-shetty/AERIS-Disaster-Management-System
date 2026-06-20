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
You are an emergency response AI.
recommendedResources must be an array of strings only.
Do not return objects.
Return ONLY valid JSON.

{
  "severity":"",
  "verified":true,
  "confidence":0-100,
  "summary":"",
  "recommendedResources":["Fire Department",
  "Ambulance"]
}

Incident:
${description}
Severity MUST be one of:
low
medium
high
critical
        `,
      },
    ],
  });

  return response.message.content;
};