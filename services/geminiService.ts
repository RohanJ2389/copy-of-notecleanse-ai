import { GoogleGenAI } from "@google/genai";

export const generateContent = async (imageBase64: string, prompt: string): Promise<string> => {
  // Use process.env.API_KEY as per guidelines
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not configured in environment variables");

  // Initialize GenAI client
  const ai = new GoogleGenAI({ apiKey });

  // Extract base64 data (remove "data:image/jpeg;base64," prefix if present)
  const base64Data = imageBase64.split(',')[1] || imageBase64;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data
            }
          },
          {
            text: prompt
          }
        ]
      }
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate content from Gemini.");
  }
};