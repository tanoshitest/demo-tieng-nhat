import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { KanjiInfo } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const kanjiInfoSchema = {
  type: Type.OBJECT,
  properties: {
    onyomi: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Array of On'yomi (Chinese-derived) readings in Katakana.",
    },
    kunyomi: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Array of Kun'yomi (native Japanese) readings in Hiragana.",
    },
    image_prompt: {
        type: Type.STRING,
        description: "A simple, artistic, and descriptive prompt in English for an image generation model to create a visual representation of the kanji's meaning. For example: 'A serene zen garden with a single cherry blossom tree.'"
    },
    examples: {
      type: Type.ARRAY,
      description: "An array of exactly 10 example vocabulary words using the kanji.",
      items: {
        type: Type.OBJECT,
        properties: {
          word: {
            type: Type.STRING,
            description: "The vocabulary word containing the kanji.",
          },
          reading: {
            type: Type.STRING,
            description: "The furigana reading for the vocabulary word in Hiragana.",
          },
          sentence: {
            type: Type.STRING,
            description: "An example Japanese sentence using the vocabulary word.",
          },
          vietnamese_meaning: {
            type: Type.STRING,
            description: "The Vietnamese translation of the example sentence.",
          },
          image_prompt: {
            type: Type.STRING,
            description: "A detailed, photorealistic image prompt in English that visually describes the scene in the example sentence. For example: 'A photo of a student writing kanji in a notebook with a pencil under a desk lamp.'"
          }
        },
        required: ["word", "reading", "sentence", "vietnamese_meaning", "image_prompt"],
      },
    },
  },
  required: ["onyomi", "kunyomi", "image_prompt", "examples"],
};


export const fetchKanjiInfo = async (kanji: string): Promise<KanjiInfo> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Provide detailed information for the Kanji character: ${kanji}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: kanjiInfoSchema,
      },
    });
    const jsonString = response.text;
    const parsedData = JSON.parse(jsonString);
    
    // Basic validation
    if (!parsedData.onyomi || !parsedData.kunyomi || !parsedData.examples || parsedData.examples.length === 0) {
        throw new Error("Invalid data structure received from API.");
    }
    
    return parsedData as KanjiInfo;
  } catch (error) {
    console.error("Error fetching Kanji info:", error);
    throw new Error("Failed to fetch Kanji information. Please try again.");
  }
};

export const generateKanjiImage = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
              parts: [{ text: prompt }],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
              const base64ImageBytes: string = part.inlineData.data;
              return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
            }
        }
        throw new Error("No image data found in API response.");
    } catch (error) {
        console.error("Error generating Kanji image:", error);
        throw new Error("Failed to generate an illustrative image.");
    }
};
