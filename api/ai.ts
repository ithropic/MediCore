import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, medications } = req.body;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
    });

    const prompt = `
You are a helpful health assistant.

User medications:
${JSON.stringify(medications)}

User question:
${message}

Rules:
- Be clear and concise
- Do NOT give medical diagnosis
- Suggest consulting a doctor when needed
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;

    res.status(200).json({ reply: response.text() });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI request failed" });
  }
}