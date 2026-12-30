import { getGeminiClient, geminiModel, isGeminiConfigured } from "../../config/gemini.js";
import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { WasteCategoryModel } from "../categories/categories.model.js";

const SYSTEM_INSTRUCTION = `You are CleanLoop Assistant, a helpful assistant for a smart waste collection and recycling platform in Bangladesh.
You help users sort waste, understand recyclable categories, estimate weights, and use the platform.
Rules:
- Only answer questions about waste, recycling, pickup requests, payments, and CleanLoop services.
- Refuse unrelated topics politely and steer back to recycling.
- Never invent prices or policies. If unsure, ask the user to check the app or contact support.
- Keep answers short, clear, and practical.`;

export async function chat(input: { message: string; history?: Array<{ role: "user" | "model"; text: string }> }) {
  if (!isGeminiConfigured()) {
    throw new AppError(503, "AI assistant is not configured", ERROR_CODES.INTERNAL_ERROR);
  }

  const categories = await WasteCategoryModel.find({ status: "ACTIVE" })
    .select("name pricePerKg acceptedExamples description")
    .lean();

  const catalog = categories
    .map(
      (category) =>
        `- ${category.name}: ${category.pricePerKg} BDT/kg. ${category.description}. Examples: ${category.acceptedExamples.join(", ")}`
    )
    .join("\n");

  const client = getGeminiClient();
  const contents = [
    ...(input.history ?? []).map((entry) => ({
      role: entry.role === "model" ? "model" : "user",
      parts: [{ text: entry.text }],
    })),
    {
      role: "user",
      parts: [{ text: `Active waste categories:\n${catalog}\n\nUser question: ${input.message}` }],
    },
  ];

  const response = await client.models.generateContent({
    model: geminiModel,
    contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      maxOutputTokens: 512,
      temperature: 0.4,
    },
  });

  const reply = response.text?.trim();
  if (!reply) throw new AppError(502, "AI assistant returned no answer", ERROR_CODES.INTERNAL_ERROR);
  return { reply };
}
