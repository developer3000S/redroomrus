import { GoogleGenAI } from "@google/genai";

interface Message {
  role: string;
  content: string;
}

interface InvokeLLMOptions {
  messages: Message[];
  response_format?: {
    type: string;
    json_schema?: any;
  };
  model?: string;
}

interface InvokeLLMResult {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export async function invokeLLM(options: InvokeLLMOptions): Promise<InvokeLLMResult> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.BUILT_IN_FORGE_API_KEY || process.env.AIS_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const systemMessage = options.messages.find(m => m.role === "system")?.content;
      const userMessages = options.messages
        .filter(m => m.role !== "system")
        .map(m => `${m.role.toUpperCase()}: ${m.content}`)
        .join("\n\n");

      const prompt = systemMessage
        ? `SYSTEM INSTRUCTION:\n${systemMessage}\n\nUSER PROMPT:\n${userMessages}`
        : userMessages;

      const isJson = options.response_format?.type === "json_object" || options.response_format?.type === "json_schema";

      const response = await ai.models.generateContent({
        model: options.model || "gemini-2.5-flash",
        contents: prompt,
        config: isJson ? { responseMimeType: "application/json" } : undefined,
      });

      const text = response.text || "";
      return {
        choices: [
          {
            message: {
              content: text,
            },
          },
        ],
      };
    } catch (err) {
      console.warn("[invokeLLM] Gemini API call error:", err);
    }
  }

  // Fallback mock response if API key missing or call fails
  const isJson = options.response_format?.type === "json_object" || options.response_format?.type === "json_schema";
  const defaultContent = isJson ? "{}" : "Analysis unavailable without active API key.";

  return {
    choices: [
      {
        message: {
          content: defaultContent,
        },
      },
    ],
  };
}
