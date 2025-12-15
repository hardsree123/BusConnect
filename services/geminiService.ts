import { GoogleGenAI } from "@google/genai";

const getClient = () => {
    // In a real app, strict error handling would be here if key is missing.
    // We rely on the env var being present as per instructions.
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateRouteDescription = async (origin: string, destination: string): Promise<{description: string, duration: string}> => {
  try {
    const ai = getClient();
    const prompt = `
      I am a bus operator creating a new bus route from ${origin} to ${destination}.
      Please generate a short, appealing marketing description (max 1 sentence) for this journey, highlighting scenery or convenience.
      Also estimate a realistic bus travel time (e.g. "4h 30m").
      
      Return JSON:
      {
        "description": "...",
        "duration": "..."
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error('No response from AI');
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      description: `Direct service from ${origin} to ${destination}.`,
      duration: 'TBD'
    };
  }
};
