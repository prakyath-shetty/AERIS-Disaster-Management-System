import { analyzeIncident }
from "./src/services/ollamaService.js";

const test = async () => {
  try {
    const result = await analyzeIncident(
      "Flood water reached first floor and people are trapped"
    );

    console.log(result);
  } catch (error) {
    console.error(error);
  }
};

test();