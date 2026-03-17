import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface FoodAnalysis {
  foodName: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  confidence: "high" | "medium" | "low";
}

export async function analyzeFoodImage(base64Image: string): Promise<FoodAnalysis | null> {
  try {
    const model = "gemini-3-flash-preview";
    const prompt = `Analyze this food image and estimate the calories and macronutrients (protein, carbs, fat in grams). 
    Return the result in JSON format with the following structure:
    {
      "foodName": "string",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "confidence": "high" | "medium" | "low"
    }
    Be as accurate as possible. If multiple items are present, provide a total estimate.`;

    const result = await genAI.models.generateContent({
      model: model,
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(",")[1] || base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const responseText = result.text;
    if (!responseText) return null;

    return JSON.parse(responseText) as FoodAnalysis;
  } catch (error) {
    console.error("Error analyzing food image:", error);
    return null;
  }
}
