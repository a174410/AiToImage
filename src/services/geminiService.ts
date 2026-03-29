import { GoogleGenAI } from "@google/genai";

export interface GenerateImageParams {
  imageBytes: string;
  mimeType: string;
  category: string;
  sellingPoint: string;
  style: string;
}

export async function generateCommerceImages(params: GenerateImageParams): Promise<string[]> {
  const { imageBytes, mimeType, category, sellingPoint, style } = params;

  // Enhance prompt based on selling point
  let enhancedPrompt = `A high-quality, professional e-commerce product photograph of a ${category}. `;
  
  if (sellingPoint.includes("轻便") || sellingPoint.includes("lightweight")) {
    enhancedPrompt += "floating effect, soft feathers, airy atmosphere, weightless feel. ";
  } else if (sellingPoint) {
    enhancedPrompt += `Key feature to highlight: ${sellingPoint}. `;
  }

  // Add style instructions
  switch (style) {
    case "minimalist":
      enhancedPrompt += "Set in a minimalist indoor studio, clean white or soft gray background, soft diffused lighting, elegant shadows.";
      break;
    case "nature":
      enhancedPrompt += "Set outdoors in nature, natural sunlight, blurred natural background, organic elements like leaves or rocks.";
      break;
    case "marble":
      enhancedPrompt += "Placed on a premium marble countertop, luxurious feel, soft reflections, high-end lifestyle setting.";
      break;
    case "neon":
      enhancedPrompt += "Set in a vibrant neon cyberpunk city environment, colorful rim lighting, dark background with glowing accents.";
      break;
    default:
      enhancedPrompt += "Professional studio lighting, clean background.";
  }

  enhancedPrompt += " Ensure the generated background lighting and shadows perfectly match the original product's lighting direction and intensity. The product should be seamlessly integrated into the new scene without any harsh edges.";

  // Initialize the SDK with the user-selected API key
  // The API key is automatically injected into process.env.API_KEY by the AI Studio platform
  // after the user selects it via window.aistudio.openSelectKey()
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API key is missing. Please select an API key first.");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBytes,
              mimeType: mimeType,
            },
          },
          {
            text: enhancedPrompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K",
          // Note: The model might only return 1 image per request depending on config,
          // but we can try to generate multiple by making parallel requests or if the model supports it.
          // For gemini-3-pro-image-preview, numberOfImages is not directly exposed in imageConfig for generateContent.
          // We will make 4 parallel requests to get 4 candidates.
        }
      }
    });

    const images: string[] = [];
    
    // Extract image from response
    if (response.candidates && response.candidates.length > 0) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          images.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
        }
      }
    }

    return images;
  } catch (error) {
    console.error("Error generating images:", error);
    throw error;
  }
}

export async function generateMultipleCandidates(params: GenerateImageParams, count: number = 4): Promise<string[]> {
  // Since generateContent with imageConfig might only return 1 image,
  // we run multiple requests in parallel to get candidates.
  const promises = Array.from({ length: count }).map(() => generateCommerceImages(params));
  const results = await Promise.allSettled(promises);
  
  const successfulImages: string[] = [];
  results.forEach(result => {
    if (result.status === 'fulfilled' && result.value.length > 0) {
      successfulImages.push(...result.value);
    }
  });

  if (successfulImages.length === 0) {
    throw new Error("Failed to generate any images. Please try again.");
  }

  return successfulImages;
}
